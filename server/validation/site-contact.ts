import "server-only";
import { z } from "zod";

// Caractères de contrôle (dont CR et LF) remplacés : aucune injection d'en-tête possible.
const clean = (max: number) =>
  z
    .string()
    .max(max * 4)
    .transform((s) => s.replace(/\p{Cc}/gu, " ").trim())
    .pipe(z.string().max(max));
const field = clean(200).optional().default("");

/** Message du formulaire de contact du site lexcanadalaw.com (ADR 0047), mêmes limites que le site. */
export const siteContactSchema = z
  .object({
    subject: field,
    firstName: field,
    lastName: field,
    email: clean(254).pipe(z.email()),
    phone: field,
    company: field,
    profile: field,
    practice: field,
    urgency: field,
    language: field,
    message: z
      .string()
      .max(20_000)
      // Le message garde ses sauts de ligne ; les autres caractères de contrôle sont retirés.
      .transform((s) => s.replace(/[^\P{Cc}\n]/gu, " ").trim())
      .pipe(z.string().max(5000))
      .optional()
      .default(""),
  })
  .strip()
  .refine((d) => d.firstName || d.lastName, { path: ["firstName"], message: "name_required" });

export type SiteContact = z.infer<typeof siteContactSchema>;
