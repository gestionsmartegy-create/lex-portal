import "server-only";
import { createHash } from "node:crypto";
import { after } from "next/server";
import { z } from "zod";
import { detectUploadType, safeUploadName, UPLOAD_CHUNK_BYTES, type UploadType } from "@/lib/file-signature";
import { getUser } from "@/server/auth/session";
import { createSupabaseServerClient } from "@/server/db/server-client";
import { createSupabaseServiceClient } from "@/server/db/service-client";
import { getClioDocumentsGateway, getMalwareScanner } from "@/server/providers";
import { ClioError } from "@/server/providers/clio/gateway";
import { assertMatterAccess, canWriteMatter } from "@/server/services/access-control";
import { listMatters } from "@/server/services/matter";
import { assertStaffMatterAccess } from "@/server/services/matter-tracking";
import {
  notifyUploadFailed,
  notifyUploadReceived,
  notifyUploadRejected,
} from "@/server/services/upload-notifier";
import type { ClientUploadView, StaffClientUpload } from "@/types/portal";

/**
 * Dépôt de documents par le client, transmis à Clio Documents (ADR 0046).
 *  1. préparation (accès read_write revérifié ici, puis par la base) ;
 *  2. envoi du fichier en morceaux de 3 Mo, gardés brièvement dans la base (jamais lisibles par l'API) ;
 *  3. confirmation, puis traitement en arrière-plan : type réel, antivirus (aucun pour l'instant),
 *     envoi dans Clio, effacement du fichier. Le planificateur reprend les échecs.
 * service_role : uniquement dans pushPendingClientUploads et expireClientUploads (synchronisation,
 * usage permis, AGENTS.md §6). Aucune URL de Clio ni d'Amazon n'est transmise au navigateur.
 */
export type UploadErrorCode =
  "NOT_FOUND" | "INVALID" | "RATE_LIMITED" | "IN_TRANSIT" | "INCOMPLETE" | "FAILED";
type Result<T = object> = ({ ok: true } & T) | { ok: false; code: UploadErrorCode };

/** Préfixe du nom dans Clio tant qu'aucun antivirus n'analyse les fichiers (ADR 0046). */
export const NOT_SCANNED_PREFIX = "NON ANALYSÉ – ";

function mapError(code: string | undefined): UploadErrorCode {
  if (code === "P0002") return "NOT_FOUND";
  if (code === "22023") return "INVALID";
  if (code === "54000") return "RATE_LIMITED";
  return "FAILED";
}

/**
 * La base refuse avec le même code (54000) deux limites différentes : 20 dépôts par heure, ou trop de
 * documents encore en transmission (60 Mo par client, 300 Mo en tout). Pour un message juste, on
 * compte les dépôts de l'heure du client lui-même (session, RLS) : sous 20, c'est la transmission.
 */
async function whichLimit(supabase: Awaited<ReturnType<typeof createSupabaseServerClient>>) {
  const user = await getUser();
  if (!user) return "RATE_LIMITED" as const;
  const { count, error } = await supabase
    .from("client_uploads")
    .select("id", { count: "exact", head: true })
    .eq("uploaded_by", user.id)
    .gt("created_at", new Date(Date.now() - 3_600_000).toISOString());
  return !error && (count ?? 0) < 20 ? ("IN_TRANSIT" as const) : ("RATE_LIMITED" as const);
}

export async function prepareClientUpload(input: {
  matterId: string;
  requestId: string | null;
  fileName: string;
  type: UploadType;
  size: number;
}): Promise<Result<{ id: string }>> {
  await assertMatterAccess(input.matterId, "read_write");
  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase.rpc("client_upload_create", {
    p_matter: input.matterId,
    p_request: input.requestId as unknown as string,
    // Nom sûr dès la préparation : extension du type, sans caractère de mise en forme Unicode.
    p_file_name: safeUploadName(input.fileName, input.type),
    p_type: input.type,
    p_size: input.size,
  });
  if (error?.code === "54000") return { ok: false, code: await whichLimit(supabase) };
  if (error || !data) return { ok: false, code: mapError(error?.code) };
  return { ok: true, id: data };
}

const uploadId = z.uuid();

/** Un morceau du fichier : la base revérifie le déposant, l'état du dépôt et la taille annoncée. */
export async function putClientUploadChunk(id: string, index: number, bytes: Uint8Array): Promise<Result> {
  if (!uploadId.safeParse(id).success || !Number.isInteger(index) || index < 0 || index > 15)
    return { ok: false, code: "NOT_FOUND" };
  if (bytes.byteLength === 0 || bytes.byteLength > UPLOAD_CHUNK_BYTES) return { ok: false, code: "INVALID" };
  const supabase = await createSupabaseServerClient();
  const { error } = await supabase.rpc("client_upload_put_chunk", {
    p_id: id,
    p_index: index,
    p_base64: Buffer.from(bytes).toString("base64"),
  });
  return error ? { ok: false, code: mapError(error.code) } : { ok: true };
}

/** Fin de l'envoi : la base exige le fichier complet ; le traitement part aussitôt, en arrière-plan. */
export async function confirmClientUpload(id: string): Promise<Result<{ number: string | null }>> {
  if (!uploadId.safeParse(id).success) return { ok: false, code: "NOT_FOUND" };
  const supabase = await createSupabaseServerClient();
  const { error } = await supabase.rpc("client_upload_confirm", { p_id: id });
  if (error) return { ok: false, code: error.code === "22023" ? "INCOMPLETE" : mapError(error.code) };
  processClientUploadsInBackground();
  // Numéro de confirmation, lu avec la session du client (RLS : son dépôt).
  const { data } = await supabase
    .from("client_uploads")
    .select("confirmation_number")
    .eq("id", id)
    .maybeSingle();
  return { ok: true, number: data?.confirmation_number ?? null };
}

export type ClientUpload = ClientUploadView;

/**
 * Historique des dépôts du client connecté (RLS : les siens, sur un dossier encore autorisé), y compris
 * les envois interrompus : rien ne disparaît de la liste.
 */
export async function listClientUploads(): Promise<ClientUpload[]> {
  const user = await getUser();
  if (!user) return [];
  const supabase = await createSupabaseServerClient();
  const { data } = await supabase
    .from("client_uploads")
    .select(
      "id, matter_id, request_id, confirmation_number, file_name, size_bytes, status, last_error, created_at, deposited_at, matters(display_number)",
    )
    .order("created_at", { ascending: false })
    .limit(50);
  return (data ?? []).map((u) => ({
    id: u.id,
    matterId: u.matter_id,
    requestId: u.request_id,
    confirmationNumber: u.confirmation_number,
    fileName: u.file_name,
    sizeBytes: Number(u.size_bytes),
    status: u.status as ClientUpload["status"],
    lastError: u.last_error,
    createdAt: u.created_at,
    depositedAt: u.deposited_at,
    matterNumber: (u.matters as unknown as { display_number: string | null } | null)?.display_number ?? null,
  }));
}

/** Dossiers ouverts où le client peut déposer (accès read_write), pour le formulaire. */
export async function listUploadableMatters(): Promise<{ id: string; label: string }[]> {
  const matters = await listMatters("active");
  const writable = await Promise.all(matters.map((m) => canWriteMatter(m.id)));
  return matters
    .filter((_, i) => writable[i])
    .map((m) => ({ id: m.id, label: [m.display_number, m.title].filter(Boolean).join(" — ") }));
}

export type { StaffClientUpload };

/**
 * Historique des dépôts d'un dossier pour le cabinet, avec l'emplacement dans Clio. La fonction de base
 * revérifie l'équipe du dossier ou firm_admin (même « introuvable » sinon).
 */
export async function listStaffClientUploads(matterId: string): Promise<StaffClientUpload[]> {
  if (!uploadId.safeParse(matterId).success) return [];
  // Accès au dossier vérifié ici aussi (AGENTS.md §2.4) ; la fonction de base revérifie.
  if (!(await assertStaffMatterAccess(matterId))) return [];
  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase.rpc("staff_client_uploads", { p_matter: matterId });
  if (error) return [];
  return (data ?? []).map((u) => ({
    id: u.id,
    confirmationNumber: u.confirmation_number,
    fileName: u.file_name,
    sizeBytes: Number(u.size_bytes),
    status: u.status as ClientUploadView["status"],
    lastError: u.last_error,
    createdAt: u.created_at,
    depositedAt: u.deposited_at,
    clioDocumentId: u.clio_document_id,
    clioFileName: u.clio_file_name,
    uploaderName: u.uploader_name,
    requestTitle: u.request_title,
  }));
}

/** Traitement immédiat, après la réponse (comme le dépôt des contrats, ADR 0045). */
export function processClientUploadsInBackground() {
  after(async () => {
    try {
      await pushPendingClientUploads(2);
    } catch {
      console.error(JSON.stringify({ event: "client_uploads_failed", code: "UNEXPECTED" }));
    }
  });
}

/**
 * Transmission à Clio. Simulateur (accord du cabinet absent, poste local, serveur de test) : rien
 * n'est réservé ni marqué « transmis » (AGENTS.md §2.7) ; les dépôts restent « en attente ».
 *
 * Un dépôt à la fois, fichier lu morceau par morceau (3 Mo au plus par requête) : un gros fichier
 * ne dépasse plus la limite de 8 s de la base et ne bloque plus la file (incident du 2026-12-22).
 * Chaque échec consomme un essai du dépôt concerné ; au cinquième, il passe « non transmis » et la
 * cliente comme l'avocat sont prévenus.
 */
export async function pushPendingClientUploads(limit = 2) {
  const gateway = getClioDocumentsGateway();
  if (gateway.isMock) return { done: 0, rejected: 0, failed: 0, mock: true };
  const admin = createSupabaseServiceClient();
  const scanner = getMalwareScanner();
  let done = 0;
  let rejected = 0;
  let failed = 0;
  const report = (
    id: string,
    outcome: "done" | "rejected" | "retry",
    extra: { clioId?: string; error?: string; sha256?: string },
  ) =>
    admin.rpc("client_upload_result", {
      p_id: id,
      p_outcome: outcome,
      p_clio_id: (extra.clioId ?? null) as unknown as string,
      p_error: (extra.error ?? null) as unknown as string,
      p_sha256: (extra.sha256 ?? null) as unknown as string,
    });
  // Essai manqué : un essai de moins ; au dernier, le dépôt est « non transmis » et chacun est prévenu.
  const retry = async (id: string, code: string) => {
    console.error(JSON.stringify({ event: "client_upload_failed", upload_id: id, code }));
    const { error: retryError } = await report(id, "retry", { error: code });
    failed += 1;
    if (retryError) return;
    const { data: row } = await admin.from("client_uploads").select("status").eq("id", id).maybeSingle();
    if (row?.status === "failed") await notifyUploadFailed(id);
  };

  for (let n = 0; n < Math.min(Math.max(limit, 1), 5); n += 1) {
    const { data, error } = await admin.rpc("client_upload_claim", { p_limit: 1 });
    if (error) {
      console.error(JSON.stringify({ event: "client_upload_claim_failed", code: error.code }));
      break;
    }
    const u = data?.[0];
    if (!u) break;
    const { data: meta } = await admin
      .from("client_uploads")
      .select("confirmation_number")
      .eq("id", u.id)
      .maybeSingle();
    const number = meta?.confirmation_number ?? null;

    // Fichier reconstitué morceau par morceau ; une lecture manquée compte comme un essai.
    let bytes: Uint8Array;
    try {
      bytes = await readUploadFile(admin, u.id, u.chunk_indexes ?? []);
    } catch {
      await retry(u.id, "LOAD_FAILED");
      continue;
    }

    // Contrôles du fichier : un refus est définitif (le client est prévenu dans « Mes dépôts »).
    const check = detectUploadType(bytes);
    const verdict = check.ok && bytes.byteLength === Number(u.size_bytes) ? await scanner.scan(bytes) : null;
    const refusal =
      bytes.byteLength !== Number(u.size_bytes)
        ? "SIZE_MISMATCH"
        : !check.ok
          ? check.code
          : verdict === "infected"
            ? "INFECTED"
            : null;
    if (refusal || !check.ok) {
      console.error(JSON.stringify({ event: "client_upload_rejected", upload_id: u.id, code: refusal }));
      const code = refusal ?? "TYPE_NOT_ALLOWED";
      const { error: rejectError } = await report(u.id, "rejected", { error: code });
      // La cliente apprend la raison du refus (portail et e-mail) ; un échec d'avis n'annule rien.
      if (!rejectError) await notifyUploadRejected(u.id, code);
      rejected += 1;
      continue;
    }
    try {
      const matterId = /^\d{1,15}$/.test(u.clio_matter_id ?? "") ? Number(u.clio_matter_id) : null;
      if (!matterId) throw new NoClioMatter();
      // Extension du type RÉEL détecté : jamais celle choisie par le client (.exe, .html…).
      // Numéro de confirmation dans le nom : l'avocat retrouve le dépôt dont le client lui parle.
      const clioName =
        (verdict === "clean" ? "" : NOT_SCANNED_PREFIX) +
        (number ? `${number} – ` : "") +
        safeUploadName(u.file_name, check.type);
      const clioId = await gateway.uploadDocument({
        matterId,
        previousDocumentId: null,
        name: clioName,
        contentType: check.type,
        bytes,
      });
      const { error: doneError } = await report(u.id, "done", {
        clioId: String(clioId),
        sha256: createHash("sha256").update(bytes).digest("hex"),
      });
      done += 1;
      // Emplacement dans Clio, pour l'historique du cabinet (jamais lisible par le client).
      if (!doneError) {
        const { error: nameError } = await admin
          .from("client_uploads")
          .update({ clio_file_name: clioName.slice(0, 300) })
          .eq("id", u.id);
        // Identifiants seulement (AGENTS.md §5).
        if (nameError)
          console.error(
            JSON.stringify({
              event: "client_upload_clio_name_failed",
              upload_id: u.id,
              code: nameError.code,
            }),
          );
      }
      // Confirmation à la cliente et à l'avocat responsable, une fois le fichier dans Clio.
      if (!doneError) await notifyUploadReceived(u.id);
    } catch (e) {
      // Identifiants seulement (AGENTS.md §5) : jamais le nom du fichier.
      await retry(
        u.id,
        e instanceof NoClioMatter ? "NO_CLIO_MATTER" : e instanceof ClioError ? e.code : "UPSTREAM",
      );
    }
  }
  return { done, rejected, failed, mock: false };
}

/** Fichier d'un dépôt réservé, lu morceau par morceau (3 Mo au plus chacun), dans l'ordre. */
async function readUploadFile(
  admin: ReturnType<typeof createSupabaseServiceClient>,
  id: string,
  indexes: number[],
): Promise<Uint8Array> {
  // Aucun morceau : jamais normal (la confirmation exige un fichier complet). Base pas encore à jour
  // pendant une mise en ligne : nouvel essai plus tard, jamais un refus « fichier incomplet ».
  if (!Array.isArray(indexes) || indexes.length === 0) throw new Error("no chunks");
  const parts: Buffer[] = [];
  for (const idx of indexes) {
    const { data, error } = await admin.rpc("client_upload_chunk", { p_id: id, p_idx: idx });
    if (error || typeof data !== "string") throw new Error("chunk");
    parts.push(Buffer.from(data, "base64"));
  }
  return new Uint8Array(Buffer.concat(parts));
}

class NoClioMatter extends Error {}

/**
 * Planificateur : préparations jamais terminées (plus d'une heure), et dépôts restés en attente plus
 * de 2 jours (« non transmis », la cliente et l'avocat sont prévenus). Fichiers effacés.
 */
export async function expireClientUploads() {
  const { data, error } = await createSupabaseServiceClient().rpc("client_upload_expire");
  if (error) {
    console.error(JSON.stringify({ event: "client_upload_expire_failed", code: error.code }));
    return { expired: 0 };
  }
  for (const row of data ?? []) if (row.outcome === "failed") await notifyUploadFailed(row.id);
  return { expired: (data ?? []).length };
}
