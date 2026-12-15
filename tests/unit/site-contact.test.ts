import { beforeEach, describe, expect, it, vi } from "vitest";
import fr from "@/messages/fr.json";

// Formulaire du site lexcanadalaw.com relayé par le portail (ADR 0047).
type Dict = Record<string, unknown>;
vi.mock("next-intl/server", () => ({
  getTranslations: async ({ namespace }: { namespace: string }) => {
    const root = namespace.split(".").reduce<Dict>((o, k) => o[k] as Dict, fr as Dict);
    return (key: string, values: Record<string, string> = {}) => {
      const text = key.split(".").reduce<unknown>((o, k) => (o as Dict)[k], root) as string;
      return text.replace(/\{(\w+)\}/g, (_, k: string) => values[k] ?? `{${k}}`);
    };
  },
}));
type Sent = { to: string; subject: string; text: string; html: string; replyTo?: string };
const sent: Sent[] = [];
let failSend = false;
vi.mock("@/server/providers/notifications", () => ({
  getEmailSender: () => ({
    send: async (m: Sent) => {
      if (failSend)
        throw Object.assign(new Error("refused visitor@example.com"), { code: "EAUTH", responseCode: 535 });
      sent.push(m);
    },
  }),
}));
const SECRET = "s".repeat(40);
let env: Dict = {};
vi.mock("@/server/env", () => ({ serverEnv: () => env }));
const limits = vi.fn<(key: string, rule: unknown) => Promise<boolean>>(async () => true);
vi.mock("@/server/security/rate-limit", () => ({
  RATE_LIMITS: {
    invitationAcceptByIp: { max: 10, windowSeconds: 3600 },
    messageSendByUser: { max: 30, windowSeconds: 600 },
  },
  hitRateLimit: (key: string, rule: unknown) => limits(key, rule),
}));

const { POST } = await import("@/app/api/site/contact/route");
const { NextRequest } = await import("next/server");

const good = {
  subject: "Immigration",
  firstName: "Jean",
  lastName: "Test",
  email: "jean@example.com",
  message: "Bonjour\nJ'ai une question.",
  "form-name": "contact",
};
function call(body: unknown, headers: Record<string, string> = {}) {
  const raw = typeof body === "string" ? body : JSON.stringify(body);
  return POST(
    new NextRequest("https://portail.example.com/api/site/contact", {
      method: "POST",
      body: raw,
      headers: {
        authorization: `Bearer ${SECRET}`,
        "content-type": "application/json",
        "x-visitor-ip": "203.0.113.7",
        ...headers,
      },
    }),
  );
}

beforeEach(() => {
  sent.length = 0;
  failSend = false;
  limits.mockClear();
  limits.mockImplementation(async () => true);
  env = { SITE_CONTACT_SECRET: SECRET, SMTP_URL: "smtp://x" };
});

describe("route du formulaire du site", () => {
  it("secret absent, faux ou non configuré : 404, rien envoyé", async () => {
    expect((await call(good, { authorization: "" })).status).toBe(404);
    expect((await call(good, { authorization: `Bearer ${"t".repeat(40)}` })).status).toBe(404);
    // Même longueur en caractères, mais pas en octets : 404, jamais une erreur 500.
    expect((await call(good, { authorization: `Bearer ${"é".repeat(40)}` })).status).toBe(404);
    env = { SMTP_URL: "smtp://x" };
    expect((await call(good)).status).toBe(404);
    expect(sent).toHaveLength(0);
  });

  it("envoi au cabinet, répondre à = visiteur, sujet préfixé, HTML échappé", async () => {
    const res = await call({ ...good, firstName: "<b>Jean</b>" });
    expect(res.status).toBe(200);
    expect(sent).toHaveLength(1);
    expect(sent[0]!.to).toBe("info@lexcanadalaw.com");
    expect(sent[0]!.replyTo).toBe("jean@example.com");
    expect(sent[0]!.subject).toBe("[Site] Immigration");
    expect(sent[0]!.html).not.toContain("<b>Jean");
    expect(sent[0]!.text).toContain("J'ai une question.");
    expect(limits).toHaveBeenCalledWith("sitecontact:ip:203.0.113.7", expect.anything());
    expect(limits).toHaveBeenCalledWith("sitecontact:all", expect.anything());
  });

  it("destinataire configurable", async () => {
    env.SITE_CONTACT_TO = "accueil@lexcanadalaw.com";
    await call(good);
    expect(sent[0]!.to).toBe("accueil@lexcanadalaw.com");
  });

  it("sujet sans saut de ligne (pas d'injection d'en-tête)", async () => {
    await call({ ...good, subject: "Hi\r\nBcc: evil@example.com" });
    expect(sent[0]!.subject).not.toMatch(/[\r\n]/);
  });

  it("validation : courriel, nom, longueurs, JSON, type, taille", async () => {
    expect(await (await call({ ...good, email: "pas-un-courriel" })).json()).toMatchObject({
      fields: ["email"],
    });
    expect((await call({ email: "a@b.ca" })).status).toBe(400);
    expect((await call({ ...good, message: "x".repeat(5001) })).status).toBe(400);
    expect((await call({ ...good, phone: "x".repeat(201) })).status).toBe(400);
    expect((await call("{")).status).toBe(400);
    expect((await call(good, { "content-type": "text/plain" })).status).toBe(415);
    expect((await call({ ...good, message: "x".repeat(25_000) })).status).toBe(413);
    expect(sent).toHaveLength(0);
  });

  it("limite de débit atteinte : 429", async () => {
    limits.mockImplementation(async () => false);
    expect((await call(good)).status).toBe(429);
    expect(sent).toHaveLength(0);
  });

  it("IP invalide ignorée : seule la limite globale s'applique", async () => {
    await call(good, { "x-visitor-ip": "pas une ip" });
    expect(limits).toHaveBeenCalledTimes(1);
    expect(limits).toHaveBeenCalledWith("sitecontact:all", expect.anything());
  });

  it("sans SMTP : 503 plutôt qu'un envoi simulé", async () => {
    env = { SITE_CONTACT_SECRET: SECRET };
    expect((await call(good)).status).toBe(503);
  });

  it("échec SMTP : 502 et journal sans adresse", async () => {
    failSend = true;
    const logs: string[] = [];
    const spy = vi
      .spyOn(console, "error")
      .mockImplementation((...a: unknown[]) => void logs.push(a.join(" ")));
    const res = await call(good);
    spy.mockRestore();
    expect(res.status).toBe(502);
    expect(logs.join(" ")).not.toContain("@");
    expect(logs.join(" ")).toContain("EAUTH");
  });
});
