import "server-only";
import { getTranslations } from "next-intl/server";
import type { OutgoingEmail } from "./email-sender";

const escapeHtml = (s: string) =>
  s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);

/**
 * E-mail d'invitation : AUCUNE donnée de dossier, seulement le lien d'activation
 * (usage unique, 72 h). Textes traduits (messages/*.json → emails.invitation).
 */
export async function invitationEmail(params: {
  to: string;
  locale: "en" | "fr";
  firstName?: string | null;
  link: string;
}): Promise<OutgoingEmail> {
  const t = await getTranslations({ locale: params.locale, namespace: "emails.invitation" });
  const greeting = params.firstName ? t("greetingName", { name: params.firstName }) : t("greeting");
  const lines = [
    greeting,
    "",
    t("body"),
    "",
    params.link,
    "",
    t("expiry"),
    "",
    t("ignore"),
    "",
    t("signature"),
  ];
  const html = `<!doctype html><html lang="${params.locale}"><body style="font-family:Arial,sans-serif;color:#0d1b3e;max-width:560px">
<p>${escapeHtml(greeting)}</p><p>${escapeHtml(t("body"))}</p>
<p><a href="${escapeHtml(params.link)}" style="display:inline-block;background:#0d1b3e;color:#fff;padding:12px 24px;text-decoration:none;letter-spacing:.08em;text-transform:uppercase;font-size:13px">${escapeHtml(t("cta"))}</a></p>
<p style="color:#4a4a5a;font-size:13px">${escapeHtml(t("expiry"))}</p>
<p style="color:#4a4a5a;font-size:13px">${escapeHtml(t("ignore"))}</p>
<p>${escapeHtml(t("signature"))}</p></body></html>`;
  return { to: params.to, subject: t("subject"), text: lines.join("\n"), html };
}

/**
 * Réinitialisation de la MFA par le cabinet (ADR 0012) : information + lien de
 * nouveau mot de passe (usage unique, 1 h). Aucune donnée de dossier.
 */
export async function mfaResetEmail(params: {
  to: string;
  locale: "en" | "fr";
  firstName?: string | null;
  link: string;
}): Promise<OutgoingEmail> {
  const t = await getTranslations({ locale: params.locale, namespace: "emails.mfaReset" });
  const greeting = params.firstName ? t("greetingName", { name: params.firstName }) : t("greeting");
  const lines = [
    greeting,
    "",
    t("body"),
    "",
    t("action"),
    "",
    params.link,
    "",
    t("expiry"),
    "",
    t("warning"),
    "",
    t("signature"),
  ];
  const html = `<!doctype html><html lang="${params.locale}"><body style="font-family:Arial,sans-serif;color:#0d1b3e;max-width:560px">
<p>${escapeHtml(greeting)}</p><p>${escapeHtml(t("body"))}</p><p>${escapeHtml(t("action"))}</p>
<p><a href="${escapeHtml(params.link)}" style="display:inline-block;background:#0d1b3e;color:#fff;padding:12px 24px;text-decoration:none;letter-spacing:.08em;text-transform:uppercase;font-size:13px">${escapeHtml(t("cta"))}</a></p>
<p style="color:#4a4a5a;font-size:13px">${escapeHtml(t("expiry"))}</p>
<p style="font-size:13px"><strong>${escapeHtml(t("warning"))}</strong></p>
<p>${escapeHtml(t("signature"))}</p></body></html>`;
  return { to: params.to, subject: t("subject"), text: lines.join("\n"), html };
}

/**
 * Avis de nouveau message (J7, ADR 0017) : AUCUN contenu de message ni donnée de
 * dossier, seulement un lien vers le portail (le contenu reste derrière la connexion
 * et la double vérification).
 */
export async function newMessageEmail(params: {
  to: string;
  locale: "en" | "fr";
  firstName?: string | null;
  link: string;
  audience: "client" | "staff";
}): Promise<OutgoingEmail> {
  const t = await getTranslations({ locale: params.locale, namespace: "emails.newMessage" });
  const greeting = params.firstName ? t("greetingName", { name: params.firstName }) : t("greeting");
  const body = params.audience === "staff" ? t("bodyStaff") : t("body");
  const lines = [greeting, "", body, "", params.link, "", t("settings"), "", t("signature")];
  const html = `<!doctype html><html lang="${params.locale}"><body style="font-family:Arial,sans-serif;color:#0d1b3e;max-width:560px">
<p>${escapeHtml(greeting)}</p><p>${escapeHtml(body)}</p>
<p><a href="${escapeHtml(params.link)}" style="display:inline-block;background:#0d1b3e;color:#fff;padding:12px 24px;text-decoration:none;letter-spacing:.08em;text-transform:uppercase;font-size:13px">${escapeHtml(t("cta"))}</a></p>
<p style="color:#4a4a5a;font-size:13px">${escapeHtml(t("settings"))}</p>
<p>${escapeHtml(t("signature"))}</p></body></html>`;
  return { to: params.to, subject: t("subject"), text: lines.join("\n"), html };
}

/**
 * Rappel de date de cour (ADR 0028) : AUCUN détail (ni dossier, ni tribunal, ni date, ni heure),
 * seulement l'invitation à se connecter au portail sécurisé.
 */
export async function courtDateReminderEmail(params: {
  to: string;
  locale: "en" | "fr";
  firstName?: string | null;
  link: string;
}): Promise<OutgoingEmail> {
  const t = await getTranslations({ locale: params.locale, namespace: "emails.courtReminder" });
  const greeting = params.firstName ? t("greetingName", { name: params.firstName }) : t("greeting");
  const lines = [greeting, "", t("body"), "", params.link, "", t("settings"), "", t("signature")];
  const html = `<!doctype html><html lang="${params.locale}"><body style="font-family:Arial,sans-serif;color:#0d1b3e;max-width:560px">
<p>${escapeHtml(greeting)}</p><p>${escapeHtml(t("body"))}</p>
<p><a href="${escapeHtml(params.link)}" style="display:inline-block;background:#0d1b3e;color:#fff;padding:12px 24px;text-decoration:none;letter-spacing:.08em;text-transform:uppercase;font-size:13px">${escapeHtml(t("cta"))}</a></p>
<p style="color:#4a4a5a;font-size:13px">${escapeHtml(t("settings"))}</p>
<p>${escapeHtml(t("signature"))}</p></body></html>`;
  return { to: params.to, subject: t("subject"), text: lines.join("\n"), html };
}

/**
 * Avis générique « quelque chose vous attend dans le portail » (ADR 0035) : contrat envoyé, date de
 * cour ajoutée, déplacée ou annulée. AUCUN détail (ni titre, ni dossier, ni date) : le lien seulement.
 */
export async function portalNoticeEmail(params: {
  to: string;
  locale: "en" | "fr";
  firstName?: string | null;
  link: string;
  kind: "contractSent" | "courtChanged" | "documentRequested";
}): Promise<OutgoingEmail> {
  const t = await getTranslations({ locale: params.locale, namespace: `emails.${params.kind}` });
  const greeting = params.firstName ? t("greetingName", { name: params.firstName }) : t("greeting");
  const lines = [greeting, "", t("body"), "", params.link, "", t("settings"), "", t("signature")];
  const html = `<!doctype html><html lang="${params.locale}"><body style="font-family:Arial,sans-serif;color:#0d1b3e;max-width:560px">
<p>${escapeHtml(greeting)}</p><p>${escapeHtml(t("body"))}</p>
<p><a href="${escapeHtml(params.link)}" style="display:inline-block;background:#0d1b3e;color:#fff;padding:12px 24px;text-decoration:none;letter-spacing:.08em;text-transform:uppercase;font-size:13px">${escapeHtml(t("cta"))}</a></p>
<p style="color:#4a4a5a;font-size:13px">${escapeHtml(t("settings"))}</p>
<p>${escapeHtml(t("signature"))}</p></body></html>`;
  return { to: params.to, subject: t("subject"), text: lines.join("\n"), html };
}

/**
 * Dépôt d'un document par un client (ADR 0046) : confirmation de réception (cliente, avocat) ou refus
 * avec sa raison (cliente). Le numéro de confirmation seulement : ni nom de fichier, ni dossier, ni
 * nom du client (un e-mail peut être lu ou transféré hors du portail sécurisé).
 */
export type UploadEmailKind = "received" | "receivedStaff" | "rejected" | "failed" | "failedStaff";
export type UploadRejectReason = "TYPE_NOT_ALLOWED" | "WORD_MACROS" | "SIZE_MISMATCH" | "INFECTED";

export async function uploadEmail(params: {
  to: string;
  locale: "en" | "fr";
  firstName?: string | null;
  link: string;
  number: string;
  kind: UploadEmailKind;
  reason?: UploadRejectReason;
  /** Cabinet seulement : nom de la personne qui a déposé. */
  uploaderName?: string | null;
}): Promise<OutgoingEmail> {
  const t = await getTranslations({ locale: params.locale, namespace: `emails.upload.${params.kind}` });
  const tr = await getTranslations({ locale: params.locale, namespace: "emails.upload" });
  const greeting = params.firstName ? tr("greetingName", { name: params.firstName }) : tr("greeting");
  const body =
    (params.kind === "receivedStaff" || params.kind === "failedStaff") && params.uploaderName
      ? t("bodyNamed", { number: params.number, name: params.uploaderName })
      : t("body", { number: params.number });
  const extra =
    params.kind === "rejected" ? [tr(`reasons.${params.reason ?? "TYPE_NOT_ALLOWED"}`), tr("accepted")] : [];
  const lines = [
    greeting,
    "",
    body,
    ...extra.flatMap((x) => ["", x]),
    "",
    params.link,
    "",
    tr("settings"),
    "",
    tr("signature"),
  ];
  const html = `<!doctype html><html lang="${params.locale}"><body style="font-family:Arial,sans-serif;color:#0d1b3e;max-width:560px">
<p>${escapeHtml(greeting)}</p><p>${escapeHtml(body)}</p>
${extra.map((x) => `<p>${escapeHtml(x)}</p>`).join("\n")}
<p><a href="${escapeHtml(params.link)}" style="display:inline-block;background:#0d1b3e;color:#fff;padding:12px 24px;text-decoration:none;letter-spacing:.08em;text-transform:uppercase;font-size:13px">${escapeHtml(t("cta"))}</a></p>
<p style="color:#4a4a5a;font-size:13px">${escapeHtml(tr("settings"))}</p>
<p>${escapeHtml(tr("signature"))}</p></body></html>`;
  return { to: params.to, subject: t("subject", { number: params.number }), text: lines.join("\n"), html };
}
