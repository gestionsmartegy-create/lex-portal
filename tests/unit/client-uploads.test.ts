import { beforeEach, describe, expect, it, vi } from "vitest";

// Dépôts des clients transmis à Clio (ADR 0046) : contrôle du type réel, aucun antivirus (nom marqué),
// fichier refusé jamais envoyé, Clio indisponible = nouvel essai, simulateur = rien n'est réservé.
const scheduled: (() => Promise<void>)[] = [];
vi.mock("next/server", () => ({ after: (fn: () => Promise<void>) => void scheduled.push(fn) }));
const rpc = vi.fn();
const serverRpc = vi.fn();
const upload = vi.fn();
let isMock = false;
vi.mock("@/server/auth/session", () => ({ getUser: vi.fn(async () => ({ id: "u-1" })) }));
/** Lecture du numéro de confirmation : `.select().in()` (service) ou `.select().eq().maybeSingle()` (session). */
const clioNames: unknown[] = [];
const numbers = () => ({
  update: (row: unknown) => ({ eq: async () => (clioNames.push(row), { error: null }) }),
  select: () => ({
    in: async () => ({ data: [{ id: ID, confirmation_number: "DEP-2026-000042" }], error: null }),
    eq: () => ({
      maybeSingle: async () => ({ data: { confirmation_number: "DEP-2026-000042" }, error: null }),
    }),
  }),
});
vi.mock("@/server/db/server-client", () => ({
  createSupabaseServerClient: vi.fn(async () => ({ rpc: serverRpc, from: numbers })),
}));
vi.mock("@/server/db/service-client", () => ({
  createSupabaseServiceClient: vi.fn(() => ({ rpc, from: numbers })),
}));
const notifyUploadReceived = vi.fn(async () => undefined);
const notifyUploadRejected = vi.fn(async () => undefined);
vi.mock("@/server/services/upload-notifier", () => ({ notifyUploadReceived, notifyUploadRejected }));
vi.mock("@/server/providers", async () => {
  const { NoMalwareScanner } = await import("@/server/providers/malware/none");
  return {
    getClioDocumentsGateway: () => ({ isMock, uploadDocument: upload }),
    getMalwareScanner: () => new NoMalwareScanner(),
  };
});
vi.mock("@/server/services/access-control", () => ({
  assertMatterAccess: vi.fn(async () => ({})),
  canWriteMatter: vi.fn(async () => true),
}));
vi.mock("@/server/services/matter", () => ({ listMatters: vi.fn(async () => []) }));
vi.mock("@/server/services/matter-tracking", () => ({ assertStaffMatterAccess: vi.fn(async () => true) }));

const {
  confirmClientUpload,
  listStaffClientUploads,
  prepareClientUpload,
  pushPendingClientUploads,
  NOT_SCANNED_PREFIX,
} = await import("@/server/services/client-uploads");
const ID = "5b0c1d2e-3f40-4a5b-8c6d-7e8f9a0b1c2d";
const b64 = (s: string) => Buffer.from(s).toString("base64");
const claimed = (over: Record<string, unknown> = {}) => ({
  id: ID,
  matter_id: "m-1",
  file_name: "passeport.pdf",
  declared_type: "application/pdf",
  size_bytes: 12,
  clio_matter_id: "123",
  file_base64: b64("%PDF-1.4 abc"),
  ...over,
});
const outcome = () => rpc.mock.calls.find((c) => c[0] === "client_upload_result")?.[1];

beforeEach(() => {
  scheduled.length = 0;
  rpc.mockReset();
  serverRpc.mockReset();
  upload.mockReset();
  notifyUploadReceived.mockClear();
  notifyUploadRejected.mockClear();
  isMock = false;
});

describe("transmission des dépôts à Clio", () => {
  it("PDF valide : envoyé dans Clio, nommé « NON ANALYSÉ – », empreinte enregistrée", async () => {
    rpc.mockImplementation(async (name: string) =>
      name === "client_upload_claim" ? { data: [claimed()], error: null } : { data: null, error: null },
    );
    upload.mockResolvedValue(987);
    expect(await pushPendingClientUploads()).toMatchObject({ done: 1, rejected: 0, failed: 0 });
    expect(upload).toHaveBeenCalledWith(
      expect.objectContaining({
        matterId: 123,
        previousDocumentId: null,
        name: `${NOT_SCANNED_PREFIX}DEP-2026-000042 – passeport.pdf`,
        contentType: "application/pdf",
      }),
    );
    expect(outcome()).toMatchObject({ p_id: ID, p_outcome: "done", p_clio_id: "987" });
    expect(outcome().p_sha256).toMatch(/^[0-9a-f]{64}$/);
    expect(notifyUploadReceived).toHaveBeenCalledWith(ID);
    expect(clioNames.at(-1)).toEqual({
      clio_file_name: `${NOT_SCANNED_PREFIX}DEP-2026-000042 – passeport.pdf`,
    });
    expect(notifyUploadRejected).not.toHaveBeenCalled();
  });

  it("exécutable renommé en .pdf : refusé, jamais envoyé à Clio", async () => {
    rpc.mockImplementation(async (name: string) =>
      name === "client_upload_claim"
        ? { data: [claimed({ file_base64: b64("MZ this is exe"), size_bytes: 14 })], error: null }
        : { data: null, error: null },
    );
    const log = vi.spyOn(console, "error").mockImplementation(() => undefined);
    expect(await pushPendingClientUploads()).toMatchObject({ done: 0, rejected: 1 });
    expect(upload).not.toHaveBeenCalled();
    expect(notifyUploadRejected).toHaveBeenCalledWith(ID, "TYPE_NOT_ALLOWED");
    expect(notifyUploadReceived).not.toHaveBeenCalled();
    expect(outcome()).toMatchObject({ p_outcome: "rejected", p_error: "TYPE_NOT_ALLOWED" });
    expect(log.mock.calls.flat().join(" ")).not.toContain("passeport");
    log.mockRestore();
  });

  it("taille différente de l'annonce : refusé", async () => {
    rpc.mockImplementation(async (name: string) =>
      name === "client_upload_claim"
        ? { data: [claimed({ size_bytes: 999 })], error: null }
        : { data: null, error: null },
    );
    vi.spyOn(console, "error").mockImplementation(() => undefined);
    await pushPendingClientUploads();
    expect(upload).not.toHaveBeenCalled();
    expect(outcome()).toMatchObject({ p_outcome: "rejected", p_error: "SIZE_MISMATCH" });
  });

  it("dossier pas encore lié à Clio : nouvel essai plus tard", async () => {
    rpc.mockImplementation(async (name: string) =>
      name === "client_upload_claim"
        ? { data: [claimed({ clio_matter_id: null })], error: null }
        : { data: null, error: null },
    );
    vi.spyOn(console, "error").mockImplementation(() => undefined);
    expect(await pushPendingClientUploads()).toMatchObject({ failed: 1 });
    expect(outcome()).toMatchObject({ p_outcome: "retry", p_error: "NO_CLIO_MATTER" });
  });

  it("simulateur (accord du cabinet absent) : rien n'est réservé", async () => {
    isMock = true;
    expect(await pushPendingClientUploads()).toMatchObject({ mock: true });
    expect(rpc).not.toHaveBeenCalled();
  });
});

describe("préparation et confirmation", () => {
  it("erreurs de la base traduites en codes internes", async () => {
    const input = {
      matterId: "m-1",
      requestId: null,
      fileName: "a.pdf",
      type: "application/pdf" as const,
      size: 10,
    };
    serverRpc.mockResolvedValueOnce({ data: null, error: { code: "54000" } });
    expect(await prepareClientUpload(input)).toEqual({ ok: false, code: "RATE_LIMITED" });
    serverRpc.mockResolvedValueOnce({ data: null, error: { code: "P0002" } });
    expect(await prepareClientUpload(input)).toEqual({ ok: false, code: "NOT_FOUND" });
    serverRpc.mockResolvedValueOnce({ data: ID, error: null });
    expect(await prepareClientUpload(input)).toEqual({ ok: true, id: ID });
  });

  it("confirmation réussie : transmission planifiée aussitôt ; fichier incomplet : rien", async () => {
    serverRpc.mockResolvedValueOnce({ error: { code: "22023" } });
    expect(await confirmClientUpload(ID)).toEqual({ ok: false, code: "INCOMPLETE" });
    expect(scheduled).toHaveLength(0);
    serverRpc.mockResolvedValueOnce({ error: null });
    expect(await confirmClientUpload(ID)).toEqual({ ok: true, number: "DEP-2026-000042" });
    expect(scheduled).toHaveLength(1);
  });
});

describe("nom envoyé à Clio", () => {
  it("extension du type réel : « facture.exe » qui est un PDF arrive « facture.pdf »", async () => {
    rpc.mockImplementation(async (name: string) =>
      name === "client_upload_claim"
        ? { data: [claimed({ file_name: "facture.exe" })], error: null }
        : { data: null, error: null },
    );
    upload.mockResolvedValue(988);
    await pushPendingClientUploads();
    expect(upload).toHaveBeenCalledWith(
      expect.objectContaining({ name: `${NOT_SCANNED_PREFIX}DEP-2026-000042 – facture.pdf` }),
    );
  });
});

describe("historique côté cabinet", () => {
  it("emplacement Clio et déposant ; dossier refusé par la base : liste vide", async () => {
    serverRpc.mockResolvedValueOnce({
      data: [
        {
          id: ID,
          confirmation_number: "DEP-2026-000042",
          file_name: "passeport.pdf",
          declared_type: "application/pdf",
          size_bytes: 12,
          status: "done",
          last_error: null,
          created_at: "2026-12-07T15:00:00Z",
          deposited_at: "2026-12-07T15:00:05Z",
          clio_document_id: "987",
          clio_file_name: "NON ANALYSÉ – DEP-2026-000042 – passeport.pdf",
          uploader_name: "Ann Client",
          request_title: "Passeport",
        },
      ],
      error: null,
    });
    const rows = await listStaffClientUploads(ID);
    expect(serverRpc).toHaveBeenCalledWith("staff_client_uploads", { p_matter: ID });
    expect(rows[0]).toMatchObject({ clioDocumentId: "987", uploaderName: "Ann Client", status: "done" });
    serverRpc.mockResolvedValueOnce({ data: null, error: { code: "P0002" } });
    expect(await listStaffClientUploads(ID)).toEqual([]);
    expect(await listStaffClientUploads("pas-un-uuid")).toEqual([]);
  });
});
