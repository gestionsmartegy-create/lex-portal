import "server-only";
import { getTranslations } from "next-intl/server";
import { serverEnv } from "@/server/env";
import { getEmailSender } from "@/server/providers/notifications";
import { hitRateLimit, RATE_LIMITS } from "@/server/security/rate-limit";
import type { SiteContact } from "@/server/validation/site-contact";

const escapeHtml = (s: string) =>
  s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);

const FIELDS = [
  "subject",
  "firstName",
  "lastName",
  "email",
  "phone",
  "company",
  "profile",
  "practice",
  "urgency",
  "language",
  "message",
] as const;

export type SiteContactResult = "sent" | "rate_limited" | "not_configured" | "send_failed";

/**
 * Formulaire de contact du site lexcanadalaw.com, relayé par le portail (ADR 0047) : le message part
 * vers la boîte du cabinet par le SMTP Microsoft 365 déjà configuré, « Répondre à » = le visiteur.
 * Seule exception à la règle « le lien seulement » des e-mails : c'est le message lui-même qui est
 * transmis, au cabinet uniquement. Rien n'est enregistré en base ; les journaux ne portent que des codes.
 */
export async function relaySiteContact(
  input: SiteContact,
  visitorIp: string | null,
): Promise<SiteContactResult> {
  const env = serverEnv();
  // Sans SMTP, l'envoi serait simulé et le message perdu : on le dit au site plutôt.
  if (!env.SMTP_URL) return "not_configured";
  // Règles existantes réutilisées (server/security/ réservé) : 10 messages par heure et par visiteur,
  // 30 par 10 minutes pour tout le site (protège la boîte d'envoi des limites de Microsoft 365).
  if (visitorIp && !(await hitRateLimit(`sitecontact:ip:${visitorIp}`, RATE_LIMITS.invitationAcceptByIp)))
    return "rate_limited";
  if (!(await hitRateLimit("sitecontact:all", RATE_LIMITS.messageSendByUser))) return "rate_limited";

  const t = await getTranslations({ locale: "fr", namespace: "emails.siteContact" });
  const lines = FIELDS.map((f) => `${t(`fields.${f}`)} : ${input[f]}`);
  const text = [t("intro"), "", ...lines, "", t("reply")].join("\n");
  const rows = FIELDS.map(
    (f) =>
      `<tr><th style="text-align:left;vertical-align:top;padding:4px 12px 4px 0">${escapeHtml(t(`fields.${f}`))}</th><td style="white-space:pre-wrap;padding:4px 0">${escapeHtml(input[f])}</td></tr>`,
  ).join("");
  const html = `<!doctype html><html lang="fr"><body style="font-family:Arial,sans-serif;color:#0d1b3e;max-width:640px">
<p>${escapeHtml(t("intro"))}</p><table>${rows}</table><p style="color:#4a4a5a;font-size:13px">${escapeHtml(t("reply"))}</p></body></html>`;
  try {
    await getEmailSender().send({
      to: env.SITE_CONTACT_TO ?? "info@lexcanadalaw.com",
      subject: t("subject", { subject: input.subject || t("defaultSubject") }),
      text,
      html,
      replyTo: input.email,
    });
    return "sent";
  } catch (error) {
    const code = (error as { code?: unknown; responseCode?: unknown }) ?? {};
    // Codes seulement : jamais d'adresse, de nom ni de contenu (AGENTS.md §5).
    console.error(
      JSON.stringify({
        event: "site_contact_send_failed",
        code: typeof code.code === "string" ? code.code : "UNEXPECTED",
        smtp: typeof code.responseCode === "number" ? code.responseCode : null,
      }),
    );
    return "send_failed";
  }
}
