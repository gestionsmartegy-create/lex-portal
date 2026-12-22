import "server-only";
import { getTranslations } from "next-intl/server";
import { createSupabaseServiceClient } from "@/server/db/service-client";
import { isPersonName } from "@/lib/person-name";
import { serverEnv } from "@/server/env";
import { getEmailSender } from "@/server/providers/notifications";
import {
  uploadEmail,
  type UploadEmailKind,
  type UploadRejectReason,
} from "@/server/providers/notifications/templates";
import { hitRateLimit, RATE_LIMITS } from "@/server/security/rate-limit";

/**
 * Avis de dépôt (ADR 0046) : la cliente apprend que son document est arrivé dans Clio, ou pourquoi il a
 * été refusé ; l'avocat responsable du dossier est prévenu d'un nouveau document. service_role :
 * lecture des destinataires et création des notifications (usage permis : notifications, AGENTS.md §6),
 * appelé seulement après un résultat enregistré par le traitement. Les e-mails ne donnent que le numéro
 * de confirmation et un lien ; celui du cabinet donne aussi le nom de la personne qui a déposé. Un échec d'avis n'annule jamais le dépôt : il est journalisé, identifiants
 * seulement.
 */
type Person = {
  id: string;
  email: string;
  role: string;
  status: string;
  first_name: string | null;
  preferred_language: string;
};

const REASONS = new Set<UploadRejectReason>(["TYPE_NOT_ALLOWED", "WORD_MACROS", "SIZE_MISMATCH", "INFECTED"]);

async function loadUpload(uploadId: string) {
  const admin = createSupabaseServiceClient();
  const { data } = await admin
    .from("client_uploads")
    .select("id, matter_id, uploaded_by, confirmation_number")
    .eq("id", uploadId)
    .maybeSingle();
  return { admin, upload: data };
}

async function people(admin: ReturnType<typeof createSupabaseServiceClient>, ids: string[]) {
  if (!ids.length) return { list: [] as Person[], emailOn: new Map<string, boolean>() };
  const [{ data: list }, { data: prefs }] = await Promise.all([
    admin.from("profiles").select("id, email, role, status, first_name, preferred_language").in("id", ids),
    admin.from("notification_preferences").select("user_id, email_enabled").in("user_id", ids),
  ]);
  return {
    list: ((list ?? []) as Person[]).filter((p) => p.status === "active"),
    emailOn: new Map((prefs ?? []).map((p) => [p.user_id, p.email_enabled])),
  };
}

async function sendUploadEmail(
  person: Person,
  input: {
    uploadId: string;
    number: string;
    kind: UploadEmailKind;
    path: string;
    reason?: UploadRejectReason;
    uploaderName?: string | null;
  },
) {
  // Une seule fois par dépôt et par destinataire (règle existante : 1 e-mail par clé / 15 min).
  if (
    !(await hitRateLimit(
      `uploadmail:${input.uploadId}:${person.id}`,
      RATE_LIMITS.messageEmailPerConversation,
    ))
  )
    return;
  const locale = person.preferred_language === "fr" ? "fr" : "en";
  await getEmailSender().send(
    await uploadEmail({
      to: person.email,
      locale,
      firstName: person.first_name,
      link: new URL(`/${locale}${input.path}`, serverEnv().APP_BASE_URL).toString(),
      number: input.number,
      kind: input.kind,
      reason: input.reason,
      uploaderName: input.uploaderName,
    }),
  );
}

/** La cliente, si son compte est actif et qu'elle a encore accès au dossier. */
async function clientRecipient(
  admin: ReturnType<typeof createSupabaseServiceClient>,
  upload: { matter_id: string; uploaded_by: string },
) {
  const { data: access } = await admin
    .from("matter_access")
    .select("user_id")
    .eq("matter_id", upload.matter_id)
    .eq("user_id", upload.uploaded_by)
    .is("revoked_at", null)
    .maybeSingle();
  if (!access) return null;
  const { list, emailOn } = await people(admin, [upload.uploaded_by]);
  const person = list.find((p) => p.role === "client");
  return person ? { person, emailOn: emailOn.get(person.id) !== false } : null;
}

async function notifyClient(
  admin: ReturnType<typeof createSupabaseServiceClient>,
  upload: { id: string; matter_id: string; uploaded_by: string; confirmation_number: string },
  kind: "received" | "rejected" | "failed",
  reason?: UploadRejectReason,
) {
  const recipient = await clientRecipient(admin, upload);
  if (!recipient) return;
  // Un seul avis par dépôt, même si deux passages enregistrent le même résultat (revue de sécurité).
  if (!(await hitRateLimit(`uploadnote:${upload.id}`, RATE_LIMITS.messageEmailPerConversation))) return;
  const { person, emailOn } = recipient;
  const locale = person.preferred_language === "fr" ? "fr" : "en";
  const t = await getTranslations({ locale, namespace: "portal.notificationsText" });
  const tReason = await getTranslations({ locale, namespace: "portal.documents.upload.reason" });
  const path = "/portal/documents?tab=uploads";
  const { error } = await admin.from("notifications").insert({
    user_id: person.id,
    type: "document_received",
    priority: kind === "received" ? "info" : "urgent",
    title:
      kind === "rejected"
        ? t("uploadRejectedTitle", { number: upload.confirmation_number })
        : kind === "failed"
          ? t("uploadFailedTitle", { number: upload.confirmation_number })
          : t("uploadReceivedTitle", { number: upload.confirmation_number }),
    body:
      kind === "rejected"
        ? tReason(reason ?? "TYPE_NOT_ALLOWED")
        : kind === "failed"
          ? tReason("failed")
          : t("uploadReceivedBody"),
    matter_id: upload.matter_id,
    reference_type: "matter",
    reference_id: upload.matter_id,
    action_url: path,
  });
  if (error) console.error(JSON.stringify({ event: "upload_notification_failed", upload_id: upload.id }));
  if (emailOn)
    await sendUploadEmail(person, {
      uploadId: upload.id,
      number: upload.confirmation_number,
      kind,
      path,
      reason,
    });
}

/**
 * Nom de la personne qui a déposé, pour l'e-mail au cabinet seulement (décision du responsable du
 * 2026-12-17, ADR 0046). Prénom et nom du profil, lettres seulement (lib/person-name.ts), 120 caractères
 * au plus ; null si le profil n'a pas de nom ou un nom hors format (l'e-mail dit alors « Un client »).
 */
export async function uploaderDisplayName(
  admin: ReturnType<typeof createSupabaseServiceClient>,
  userId: string,
) {
  const { data } = await admin
    .from("profiles")
    .select("first_name, last_name")
    .eq("id", userId)
    .maybeSingle();
  const name = [data?.first_name, data?.last_name]
    .filter(Boolean)
    .join(" ")
    .replace(/[\p{Cc}\p{Cf}]/gu, " ")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 120);
  // Nom hors du format permis (modifié directement par l'API, ou antérieur à la règle) : « Un client ».
  return name && [data?.first_name, data?.last_name].every((part) => !part || isPersonName(part.trim()))
    ? name
    : null;
}

/**
 * Avocat(s) à prévenir : le responsable du dossier ; sans responsable, l'équipe ; sans équipe,
 * les administrateurs du cabinet. Personnel actif seulement.
 */
export async function staffRecipients(
  admin: ReturnType<typeof createSupabaseServiceClient>,
  matterId: string,
) {
  const { data: team } = await admin.from("matter_team").select("user_id, role").eq("matter_id", matterId);
  const responsible = (team ?? []).filter((m) => m.role === "responsible").map((m) => m.user_id);
  let ids = responsible.length ? responsible : (team ?? []).map((m) => m.user_id);
  if (!ids.length) {
    const { data: admins } = await admin
      .from("profiles")
      .select("id")
      .eq("role", "firm_admin")
      .eq("status", "active");
    ids = (admins ?? []).map((a) => a.id);
  }
  const { list, emailOn } = await people(admin, [...new Set(ids)]);
  return list
    .filter((p) => p.role === "staff" || p.role === "firm_admin")
    .map((p) => ({ person: p, emailOn: emailOn.get(p.id) !== false }));
}

/** Fichier arrivé dans Clio : confirmation à la cliente et à l'avocat responsable. */
export async function notifyUploadReceived(uploadId: string) {
  try {
    const { admin, upload } = await loadUpload(uploadId);
    if (!upload) return;
    await notifyClient(admin, upload, "received");
    const uploaderName = await uploaderDisplayName(admin, upload.uploaded_by);
    for (const { person, emailOn } of await staffRecipients(admin, upload.matter_id)) {
      if (!emailOn) continue;
      // Au plus un e-mail de dépôt par avocat toutes les 15 min, quel que soit le nombre de dépôts :
      // l'avocat est prévenu, les suivants sont visibles dans Clio (revue de sécurité).
      if (!(await hitRateLimit(`uploadmail-staff:${person.id}`, RATE_LIMITS.messageEmailPerConversation)))
        continue;
      await sendUploadEmail(person, {
        uploadId: upload.id,
        number: upload.confirmation_number,
        kind: "receivedStaff",
        path: `/admin/matters/${upload.matter_id}`,
        uploaderName,
      });
    }
  } catch {
    console.error(JSON.stringify({ event: "upload_notify_failed", upload_id: uploadId }));
  }
}

/** Fichier refusé : la cliente apprend la raison (l'avocat n'est pas prévenu, rien n'arrive dans Clio). */
export async function notifyUploadRejected(uploadId: string, code: string) {
  try {
    const { admin, upload } = await loadUpload(uploadId);
    if (!upload) return;
    const reason = REASONS.has(code as UploadRejectReason)
      ? (code as UploadRejectReason)
      : "TYPE_NOT_ALLOWED";
    await notifyClient(admin, upload, "rejected", reason);
  } catch {
    console.error(JSON.stringify({ event: "upload_notify_failed", upload_id: uploadId }));
  }
}

/**
 * Dépôt « non transmis » (essais épuisés ou attente trop longue, incident du 2026-12-22) : le fichier
 * n'est plus dans le portail. La cliente est invitée à le déposer de nouveau ; l'avocat responsable
 * (sinon l'équipe, sinon les administrateurs) est prévenu, pour que personne ne l'ignore.
 */
export async function notifyUploadFailed(uploadId: string) {
  try {
    const { admin, upload } = await loadUpload(uploadId);
    if (!upload) return;
    await notifyClient(admin, upload, "failed");
    const uploaderName = await uploaderDisplayName(admin, upload.uploaded_by);
    for (const { person, emailOn } of await staffRecipients(admin, upload.matter_id)) {
      if (!emailOn) continue;
      await sendUploadEmail(person, {
        uploadId: upload.id,
        number: upload.confirmation_number,
        kind: "failedStaff",
        path: `/admin/matters/${upload.matter_id}?tab=documents`,
        uploaderName,
      });
    }
  } catch {
    console.error(JSON.stringify({ event: "upload_notify_failed", upload_id: uploadId }));
  }
}
