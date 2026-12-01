import { NextResponse, type NextRequest } from "next/server";
import { UPLOAD_CHUNK_BYTES } from "@/lib/file-signature";
import { getSessionRole } from "@/server/auth/session";
import { putClientUploadChunk } from "@/server/services/client-uploads";

const reply = (status: number) =>
  new NextResponse(null, { status, headers: { "Cache-Control": "no-store" } });

/**
 * Réception d'un morceau (3 Mo au plus) d'un fichier déposé par un client (ADR 0046).
 * Session CLIENT exigée (compte actif + MFA) ; même origine seulement (pas d'envoi depuis un autre site) ;
 * la base revérifie le déposant, l'accès read_write au dossier, l'état du dépôt et la taille.
 * Même 404 pour « inexistant » et « interdit » (AGENTS.md §2.9).
 */
/**
 * Même origine : l'hôte de l'en-tête Origin doit être celui de la requête. Derrière un proxy
 * (hébergeur), l'hôte public est dans x-forwarded-host ; nextUrl peut être l'adresse interne.
 */
function sameOrigin(request: NextRequest): boolean {
  const origin = request.headers.get("origin");
  if (!origin) return false;
  let host: string;
  try {
    host = new URL(origin).host;
  } catch {
    return false;
  }
  const expected =
    request.headers.get("x-forwarded-host") ?? request.headers.get("host") ?? request.nextUrl.host;
  return host === expected.split(",")[0]!.trim();
}

/** Lit le corps en s'arrêtant au-delà de `max` octets (null si trop gros). */
async function readAtMost(request: NextRequest, max: number): Promise<Uint8Array | null> {
  if (!request.body) return null;
  const reader = request.body.getReader();
  const parts: Uint8Array[] = [];
  let total = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    total += value.byteLength;
    if (total > max) {
      await reader.cancel();
      return null;
    }
    parts.push(value);
  }
  const out = new Uint8Array(total);
  let offset = 0;
  for (const p of parts) {
    out.set(p, offset);
    offset += p.byteLength;
  }
  return out;
}

export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ uploadId: string; index: string }> },
) {
  if (!sameOrigin(request)) return reply(404);
  if ((await getSessionRole()) !== "client") return reply(404);
  // Taille annoncée OBLIGATOIRE et vérifiée avant toute lecture du corps (pas d'envoi « chunked »).
  const length = request.headers.get("content-length");
  if (length === null || !/^\d{1,8}$/.test(length)) return reply(411);
  if (Number(length) === 0 || Number(length) > UPLOAD_CHUNK_BYTES) return reply(413);
  const { uploadId, index } = await params;
  if (!/^\d{1,2}$/.test(index)) return reply(404);
  const bytes = await readAtMost(request, UPLOAD_CHUNK_BYTES);
  if (!bytes) return reply(413);
  const result = await putClientUploadChunk(uploadId, Number(index), bytes);
  if (result.ok) return reply(204);
  return reply(result.code === "INVALID" ? 400 : result.code === "NOT_FOUND" ? 404 : 500);
}
