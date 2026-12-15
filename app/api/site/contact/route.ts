import { timingSafeEqual } from "node:crypto";
import { NextResponse, type NextRequest } from "next/server";
import { serverEnv } from "@/server/env";
import { relaySiteContact } from "@/server/services/site-contact";
import { siteContactSchema } from "@/server/validation/site-contact";

const MAX_BYTES = 20 * 1024;
const IP_PATTERN = /^[0-9a-fA-F:.]{3,45}$/;
const json = (body: unknown, status: number) =>
  NextResponse.json(body, { status, headers: { "Cache-Control": "no-store" } });

/**
 * Formulaire de contact du site lexcanadalaw.com (ADR 0047), appelé de serveur à serveur par la
 * fonction du site. Secret d'en-tête OBLIGATOIRE (`Authorization: Bearer <SITE_CONTACT_SECRET>`),
 * comparé en temps constant ; sinon 404, comme si la route n'existait pas (AGENTS.md §2.9).
 * Aucune session, aucune base de données ; l'IP du visiteur est transmise par le site (de confiance
 * une fois le secret vérifié) et sert seulement à la limite de débit.
 */
export async function POST(request: NextRequest) {
  const secret = serverEnv().SITE_CONTACT_SECRET;
  // Longueurs comparées en octets : timingSafeEqual échoue sur deux tampons de tailles différentes.
  const header = Buffer.from(request.headers.get("authorization") ?? "");
  const expected = Buffer.from(`Bearer ${secret ?? ""}`);
  const valid = Boolean(secret) && header.length === expected.length && timingSafeEqual(header, expected);
  if (!valid) return new NextResponse("Not found", { status: 404 });

  if (Number(request.headers.get("content-length") ?? 0) > MAX_BYTES)
    return json({ error: "too_large" }, 413);
  if (request.headers.get("content-type")?.split(";")[0]?.trim().toLowerCase() !== "application/json")
    return json({ error: "unsupported_media_type" }, 415);
  const raw = await request.text();
  if (Buffer.byteLength(raw) > MAX_BYTES) return json({ error: "too_large" }, 413);
  let body: unknown;
  try {
    body = JSON.parse(raw);
  } catch {
    return json({ error: "validation", fields: ["body"] }, 400);
  }
  const parsed = siteContactSchema.safeParse(body);
  if (!parsed.success) {
    const fields = [...new Set(parsed.error.issues.map((i) => String(i.path[0] ?? "body")))];
    return json({ error: "validation", fields }, 400);
  }
  const ipHeader = request.headers.get("x-visitor-ip")?.trim() ?? "";
  const ip = IP_PATTERN.test(ipHeader) ? ipHeader : null;

  const result = await relaySiteContact(parsed.data, ip);
  if (result === "sent") return json({ ok: true }, 200);
  if (result === "rate_limited") return json({ error: "rate_limited" }, 429);
  if (result === "not_configured") return json({ error: "email_not_configured" }, 503);
  return json({ error: "send_failed" }, 502);
}
