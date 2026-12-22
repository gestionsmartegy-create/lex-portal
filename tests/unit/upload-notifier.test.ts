import { beforeEach, describe, expect, it, vi } from "vitest";
import fr from "@/messages/fr.json";
import en from "@/messages/en.json";

// Avis de dépôt (ADR 0046) : confirmation à la cliente et à l'avocat responsable, refus avec la raison.
// Les e-mails ne donnent que le numéro de confirmation : jamais le nom du fichier ni le dossier.
// Celui du cabinet donne aussi le nom de la personne qui a déposé (décision du 2026-12-17).
type Dict = Record<string, unknown>;
vi.mock("next-intl/server", () => ({
  getTranslations: async ({ locale, namespace }: { locale: "fr" | "en"; namespace: string }) => {
    const root = namespace
      .split(".")
      .reduce<Dict>((o, k) => o[k] as Dict, (locale === "fr" ? fr : en) as Dict);
    return (key: string, values: Record<string, string> = {}) => {
      const text = key.split(".").reduce<unknown>((o, k) => (o as Dict)[k], root) as string;
      return text.replace(/\{(\w+)\}/g, (_, k: string) => values[k] ?? `{${k}}`);
    };
  },
}));

const sent: { to: string; subject: string; text: string; html: string }[] = [];
vi.mock("@/server/providers/notifications", () => ({
  getEmailSender: () => ({ send: async (m: (typeof sent)[number]) => void sent.push(m) }),
}));
vi.mock("@/server/env", () => ({ serverEnv: () => ({ APP_BASE_URL: "https://portail.example.com" }) }));
vi.mock("@/server/security/rate-limit", () => ({
  RATE_LIMITS: { messageEmailPerConversation: { max: 1, windowSeconds: 900 } },
  hitRateLimit: vi.fn(async () => true),
}));

// Faux service_role : tables lues par le service, insertion des notifications enregistrée.
let tables: Record<string, Dict[]> = {};
const inserted: Dict[] = [];
function from(table: string) {
  const filters: [string, unknown, "eq" | "in" | "is"][] = [];
  const rows = () =>
    (tables[table] ?? []).filter((r) =>
      filters.every(([c, v, op]) =>
        op === "in" ? (v as unknown[]).includes(r[c]) : op === "is" ? r[c] == v : r[c] === v,
      ),
    );
  const chain: Dict = {
    select: () => chain,
    eq: (c: string, v: unknown) => (filters.push([c, v, "eq"]), chain),
    in: (c: string, v: unknown[]) => (filters.push([c, v, "in"]), chain),
    is: (c: string, v: unknown) => (filters.push([c, v, "is"]), chain),
    maybeSingle: async () => ({ data: rows()[0] ?? null, error: null }),
    insert: async (row: Dict) => (inserted.push({ table, ...row }), { error: null }),
    then: (resolve: (v: unknown) => void) => resolve({ data: rows(), error: null }),
  };
  return chain;
}
vi.mock("@/server/db/service-client", () => ({ createSupabaseServiceClient: () => ({ from }) }));

const { notifyUploadFailed, notifyUploadReceived, notifyUploadRejected } =
  await import("@/server/services/upload-notifier");

const person = (id: string, role: string, extra: Dict = {}) => ({
  id,
  email: `${id}@example.com`,
  role,
  status: "active",
  first_name: "Avery",
  preferred_language: "fr",
  ...extra,
});

beforeEach(() => {
  sent.length = 0;
  inserted.length = 0;
  tables = {
    client_uploads: [
      { id: "up-1", matter_id: "m-1", uploaded_by: "client-1", confirmation_number: "DEP-2026-000042" },
    ],
    matter_access: [{ matter_id: "m-1", user_id: "client-1", revoked_at: null }],
    matter_team: [
      { matter_id: "m-1", user_id: "lawyer-1", role: "responsible" },
      { matter_id: "m-1", user_id: "assistant-1", role: "assistant" },
    ],
    profiles: [
      person("client-1", "client", { first_name: "Camille", last_name: "Tremblay" }),
      person("lawyer-1", "staff", { preferred_language: "en" }),
      person("assistant-1", "staff"),
      person("admin-1", "firm_admin"),
    ],
    notification_preferences: [],
  };
});

describe("confirmation de réception", () => {
  it("cliente et avocat responsable reçoivent le numéro, jamais le nom du fichier", async () => {
    await notifyUploadReceived("up-1");
    expect(sent.map((m) => m.to).sort()).toEqual(["client-1@example.com", "lawyer-1@example.com"]);
    const client = sent.find((m) => m.to === "client-1@example.com")!;
    expect(client.subject).toContain("DEP-2026-000042");
    expect(client.text).toContain("Votre document a bien été reçu");
    expect(client.text).toContain("/fr/portal/documents?tab=uploads");
    const lawyer = sent.find((m) => m.to === "lawyer-1@example.com")!;
    expect(lawyer.subject).toBe("New document uploaded by a client — No. DEP-2026-000042");
    expect(lawyer.text).toContain("/en/admin/matters/m-1");
    expect(lawyer.text).toContain("Camille Tremblay uploaded a document in the portal.");
    expect(lawyer.html).toContain("Camille Tremblay uploaded");
    expect(lawyer.subject).not.toContain("Tremblay");
    expect(`${client.subject} ${client.text}`).not.toContain("Tremblay");
    for (const m of sent) expect(`${m.subject} ${m.text} ${m.html}`).not.toMatch(/passeport|\.pdf/i);
    expect(inserted).toEqual([
      expect.objectContaining({ table: "notifications", user_id: "client-1", type: "document_received" }),
    ]);
  });

  it("sans responsable : l'équipe ; sans équipe : les administrateurs", async () => {
    tables.matter_team = [{ matter_id: "m-1", user_id: "assistant-1", role: "assistant" }];
    await notifyUploadReceived("up-1");
    expect(sent.map((m) => m.to)).toContain("assistant-1@example.com");
    sent.length = 0;
    tables.matter_team = [];
    await notifyUploadReceived("up-1");
    expect(sent.map((m) => m.to)).toContain("admin-1@example.com");
  });

  it("e-mails désactivés ou accès révoqué : pas d'e-mail à la cliente", async () => {
    tables.notification_preferences = [{ user_id: "client-1", email_enabled: false }];
    await notifyUploadReceived("up-1");
    expect(sent.map((m) => m.to)).toEqual(["lawyer-1@example.com"]);
    expect(inserted).toHaveLength(1); // la notification du portail reste
    sent.length = 0;
    inserted.length = 0;
    tables.matter_access = [];
    await notifyUploadReceived("up-1");
    expect(inserted).toHaveLength(0);
    expect(sent.map((m) => m.to)).toEqual(["lawyer-1@example.com"]);
  });
});

describe("nom de la personne qui a déposé (e-mail au cabinet)", () => {
  it("sans nom au profil : « A client »", async () => {
    tables.profiles![0] = person("client-1", "client", { first_name: null, last_name: null });
    await notifyUploadReceived("up-1");
    expect(sent.find((m) => m.to === "lawyer-1@example.com")!.text).toContain("A client uploaded a document");
  });

  it("accents, apostrophes et traits d'union gardés ; échappés dans le HTML", async () => {
    tables.profiles![0] = person("client-1", "client", { first_name: "Zoë", last_name: "O'Brien-Lévesque" });
    await notifyUploadReceived("up-1");
    const lawyer = sent.find((m) => m.to === "lawyer-1@example.com")!;
    expect(lawyer.text).toContain("Zoë O'Brien-Lévesque uploaded");
    expect(lawyer.html).toContain("O&#39;Brien-Lévesque");
  });

  it.each([
    ["adresse web", "Visitez", "https://evil.test"],
    ["retour à la ligne", "Eve\r\nBcc: x@evil.test", "Roy"],
    ["balise HTML", "Eve", "<b>Roy</b>"],
    ["chiffres", "Eve", "Roy 2"],
  ])("nom hors format (%s) : « A client », rien du texte saisi", async (_cas, first, last) => {
    tables.profiles![0] = person("client-1", "client", { first_name: first, last_name: last });
    await notifyUploadReceived("up-1");
    const lawyer = sent.find((m) => m.to === "lawyer-1@example.com")!;
    expect(lawyer.text).toContain("A client uploaded a document");
    expect(`${lawyer.text} ${lawyer.html}`).not.toMatch(/evil|Roy|Visitez/);
  });
});

describe("non transmis (incident du 2026-12-22)", () => {
  it("la cliente est invitée à redéposer, l'avocat responsable est prévenu ; jamais le nom du fichier", async () => {
    await notifyUploadFailed("up-1");
    expect(sent.map((m) => m.to).sort()).toEqual(["client-1@example.com", "lawyer-1@example.com"]);
    const client = sent.find((m) => m.to === "client-1@example.com")!;
    expect(client.subject).toBe("Document non transmis — n° DEP-2026-000042 — Lex Canada Law");
    expect(client.text).toContain("Déposez-le de nouveau");
    const lawyer = sent.find((m) => m.to === "lawyer-1@example.com")!;
    expect(lawyer.subject).toBe("Upload not transmitted to Clio — No. DEP-2026-000042");
    expect(lawyer.text).toContain(
      "Camille Tremblay uploaded a document that could not be transmitted to Clio",
    );
    expect(lawyer.text).toContain("/en/admin/matters/m-1?tab=documents");
    for (const m of sent) expect(`${m.subject} ${m.text} ${m.html}`).not.toMatch(/passeport|\.pdf/i);
    expect(inserted).toEqual([
      expect.objectContaining({ table: "notifications", user_id: "client-1", priority: "urgent" }),
    ]);
  });
});

describe("refus", () => {
  it("la cliente reçoit la raison et les consignes ; l'avocat n'est pas prévenu", async () => {
    await notifyUploadRejected("up-1", "WORD_MACROS");
    expect(sent).toHaveLength(1);
    expect(sent[0]!.to).toBe("client-1@example.com");
    expect(sent[0]!.text).toContain("contient des macros");
    expect(sent[0]!.text).toContain("30 Mo au plus");
    expect(inserted[0]).toMatchObject({ priority: "urgent", type: "document_received" });
  });

  it("code inconnu : raison générique ; une erreur ne remonte jamais", async () => {
    await notifyUploadRejected("up-1", "SOMETHING_ELSE");
    expect(sent[0]!.text).toContain("ce type de fichier n'est pas accepté");
    tables = {};
    const log = vi.spyOn(console, "error").mockImplementation(() => undefined);
    await expect(notifyUploadRejected("up-1", "TYPE_NOT_ALLOWED")).resolves.toBeUndefined();
    log.mockRestore();
  });
});

describe("volume d'avis", () => {
  it("avocat déjà prévenu dans les 15 min : pas de nouvel e-mail ; avis déjà fait : rien", async () => {
    const { hitRateLimit } = await import("@/server/security/rate-limit");
    const limited = vi.mocked(hitRateLimit);
    limited.mockImplementation(async (key: string) => !key.startsWith("uploadmail-staff:"));
    await notifyUploadReceived("up-1");
    expect(sent.map((m) => m.to)).toEqual(["client-1@example.com"]);
    sent.length = 0;
    inserted.length = 0;
    limited.mockImplementation(async (key: string) => !key.startsWith("uploadnote:"));
    await notifyUploadRejected("up-1", "TYPE_NOT_ALLOWED");
    expect(sent).toHaveLength(0);
    expect(inserted).toHaveLength(0);
    limited.mockImplementation(async () => true);
  });
});
