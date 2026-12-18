"use server";

import "server-only";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { PERSON_NAME_PATTERN } from "@/lib/person-name";
import { getUser, requireClientSession } from "@/server/auth/session";
import { createSupabaseServerClient } from "@/server/db/server-client";
import { hitRateLimit, RATE_LIMITS } from "@/server/security/rate-limit";
import { recordAudit } from "@/server/services/audit";
import { MAX_UPLOAD_BYTES, UPLOAD_TYPES } from "@/lib/file-signature";
import {
  confirmClientUpload,
  prepareClientUpload,
  type UploadErrorCode,
} from "@/server/services/client-uploads";
import { messageBodySchema, sendMessage, startConversation } from "@/server/services/messaging";
import {
  markAllNotificationsRead,
  markNotificationRead,
  updateNotificationPreferences,
} from "@/server/services/notification";
import { localeSchema } from "@/server/validation/auth";

/**
 * Server Actions du portail client (AGENTS.md §3) : entrée validée par Zod,
 * utilisateur revérifié, accès au dossier vérifié dans le service, RLS derrière.
 * Toutes ces actions exigent une session CLIENT (le personnel passe par server/actions/admin.ts).
 */
export type PortalActionState = { error?: string; ok?: boolean };

/** Limite d'envoi par utilisateur (revue J4/J5, M2) : 30 messages / 10 min. */
async function withinMessageLimit(): Promise<boolean> {
  const user = await getUser();
  return Boolean(user) && (await hitRateLimit(`message:user:${user!.id}`, RATE_LIMITS.messageSendByUser));
}

const sendSchema = z.object({ conversationId: z.uuid(), body: messageBodySchema, locale: localeSchema });

export async function sendMessageAction(_prev: unknown, formData: FormData): Promise<PortalActionState> {
  const parsed = sendSchema.safeParse(Object.fromEntries(formData.entries()));
  if (!parsed.success) {
    const code = parsed.error.issues.find((i) => i.path[0] === "body")?.message;
    return { error: code === "EMPTY" || code === "TOO_LONG" ? code : "INVALID" };
  }
  await requireClientSession(parsed.data.locale);
  if (!(await withinMessageLimit())) return { error: "RATE_LIMITED" };
  const result = await sendMessage(parsed.data.conversationId, parsed.data.body);
  if (!result.ok) return { error: result.code };
  revalidatePath(`/${parsed.data.locale}/portal/messages/${parsed.data.conversationId}`);
  return { ok: true };
}

const startSchema = z.object({
  matterId: z.uuid(),
  subject: z.string().trim().min(1, "INVALID").max(200, "INVALID"),
  body: messageBodySchema,
  locale: localeSchema,
});

export async function startConversationAction(
  _prev: unknown,
  formData: FormData,
): Promise<PortalActionState> {
  const parsed = startSchema.safeParse(Object.fromEntries(formData.entries()));
  if (!parsed.success) {
    const code = parsed.error.issues[0]?.message;
    return { error: code === "EMPTY" || code === "TOO_LONG" ? code : "INVALID" };
  }
  await requireClientSession(parsed.data.locale);
  if (!(await withinMessageLimit())) return { error: "RATE_LIMITED" };
  const result = await startConversation(parsed.data.matterId, parsed.data.subject, parsed.data.body);
  if (!result.ok) return { error: result.code };
  redirect(`/${parsed.data.locale}/portal/messages/${result.conversationId}`);
}

export async function markNotificationReadAction(formData: FormData): Promise<void> {
  const id = z.uuid().safeParse(formData.get("id"));
  const locale = localeSchema.catch("en").parse(formData.get("locale"));
  await requireClientSession(locale);
  if (id.success) await markNotificationRead(id.data);
  revalidatePath(`/${locale}/portal`, "layout");
}

export async function markAllNotificationsReadAction(formData: FormData): Promise<void> {
  const locale = localeSchema.catch("en").parse(formData.get("locale"));
  await requireClientSession(locale);
  await markAllNotificationsRead();
  revalidatePath(`/${locale}/portal`, "layout");
}

// ---------------------------------------------------------------------------
// Dépôt de documents par le client (ADR 0046)
// ---------------------------------------------------------------------------
const prepareUploadSchema = z.object({
  matterId: z.uuid(),
  requestId: z.uuid().nullable(),
  fileName: z.string().trim().min(1).max(255),
  type: z.enum(UPLOAD_TYPES),
  size: z.number().int().positive().max(MAX_UPLOAD_BYTES),
  locale: localeSchema,
});

export type PrepareUploadState = { ok: true; id: string } | { ok: false; error: UploadErrorCode };

/**
 * Préparation : session client, accès read_write au dossier, limite de 20 dépôts par heure (base).
 * Entrée non fiable (navigateur) : tout est revalidé ici.
 */
export async function prepareUploadAction(input: {
  matterId: string;
  requestId: string | null;
  fileName: string;
  type: string;
  size: number;
  locale: string;
}): Promise<PrepareUploadState> {
  const parsed = prepareUploadSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: "INVALID" };
  await requireClientSession(parsed.data.locale);
  const result = await prepareClientUpload(parsed.data);
  return result.ok ? { ok: true, id: result.id } : { ok: false, error: result.code };
}

const confirmUploadSchema = z.object({ id: z.uuid(), locale: localeSchema });

/** Fin de l'envoi : le fichier part vers Clio en arrière-plan. */
export async function confirmUploadAction(input: {
  id: string;
  locale: string;
}): Promise<{ ok: true; number: string | null } | { ok: false; error: UploadErrorCode }> {
  const parsed = confirmUploadSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: "INVALID" };
  await requireClientSession(parsed.data.locale);
  const result = await confirmClientUpload(parsed.data.id);
  if (!result.ok) return { ok: false, error: result.code };
  revalidatePath(`/${parsed.data.locale}/portal/documents`);
  return { ok: true, number: result.number };
}

const personName = z.string().trim().min(1).max(100).regex(PERSON_NAME_PATTERN, "INVALID_NAME");

const profileSchema = z.object({
  firstName: personName,
  lastName: personName,
  phone: z
    .string()
    .trim()
    .max(30)
    .regex(/^[0-9 +().-]*$/)
    .optional(),
  preferredLanguage: localeSchema,
  emailNotifications: z.literal("on").optional(),
  locale: localeSchema,
});

/** Profil : seules les colonnes ouvertes à l'utilisateur (GRANT + RLS profiles_update_self). */
export async function updateProfileAction(_prev: unknown, formData: FormData): Promise<PortalActionState> {
  const parsed = profileSchema.safeParse(Object.fromEntries(formData.entries()));
  if (!parsed.success)
    return {
      error: parsed.error.issues.some((i) => i.message === "INVALID_NAME") ? "INVALID_NAME" : "INVALID",
    };
  const { user } = await requireClientSession(parsed.data.locale);
  const supabase = await createSupabaseServerClient();
  const { error } = await supabase
    .from("profiles")
    .update({
      first_name: parsed.data.firstName,
      last_name: parsed.data.lastName,
      phone: parsed.data.phone || null,
      preferred_language: parsed.data.preferredLanguage,
    })
    .eq("id", user.id);
  const prefs = await updateNotificationPreferences({
    email_enabled: parsed.data.emailNotifications === "on",
  });
  if (error || !prefs.ok) return { error: "FAILED" };
  await recordAudit({
    action: "profile.updated",
    resourceType: "profile",
    resourceId: user.id,
    actorId: user.id,
  });
  revalidatePath(`/${parsed.data.locale}/portal`, "layout");
  if (parsed.data.preferredLanguage !== parsed.data.locale)
    redirect(`/${parsed.data.preferredLanguage}/portal/profile`);
  return { ok: true };
}
