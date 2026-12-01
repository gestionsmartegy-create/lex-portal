import { describe, expect, it } from "vitest";
import { declaredUploadType, detectUploadType, safeUploadName } from "@/lib/file-signature";

// Type réel des fichiers déposés par les clients (ADR 0046) : la signature fait foi, jamais le nom.
const bytes = (...parts: (number[] | string)[]) =>
  new Uint8Array(parts.flatMap((p) => (typeof p === "string" ? Array.from(p, (c) => c.charCodeAt(0)) : p)));
const ZIP = [0x50, 0x4b, 0x03, 0x04];
const DOCX = "application/vnd.openxmlformats-officedocument.wordprocessingml.document";

describe("type réel d'un fichier déposé", () => {
  it("reconnaît PDF, JPEG, PNG et HEIC", () => {
    expect(detectUploadType(bytes("%PDF-1.7\n..."))).toEqual({ ok: true, type: "application/pdf" });
    expect(detectUploadType(bytes([0xef, 0xbb, 0xbf], "%PDF-1.4"))).toEqual({
      ok: true,
      type: "application/pdf",
    });
    expect(detectUploadType(bytes([0xff, 0xd8, 0xff, 0xe0, 0, 0x10]))).toEqual({
      ok: true,
      type: "image/jpeg",
    });
    expect(detectUploadType(bytes([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0]))).toEqual({
      ok: true,
      type: "image/png",
    });
    expect(detectUploadType(bytes([0, 0, 0, 0x18], "ftypheic", [0, 0, 0, 0]))).toEqual({
      ok: true,
      type: "image/heic",
    });
  });

  it("reconnaît un document Word, refuse les macros", () => {
    const docx = bytes(ZIP, "....[Content_Types].xml....word/document.xml....");
    expect(detectUploadType(docx)).toEqual({ ok: true, type: DOCX });
    expect(detectUploadType(bytes(ZIP, "[Content_Types].xml word/document.xml word/vbaProject.bin"))).toEqual(
      {
        ok: false,
        code: "WORD_MACROS",
      },
    );
    expect(
      detectUploadType(bytes(ZIP, "[Content_Types].xml application/vnd.ms-word.document.macroEnabled")),
    ).toEqual({
      ok: false,
      code: "WORD_MACROS",
    });
  });

  it("refuse un exécutable renommé, une archive quelconque et un fichier vide", () => {
    expect(detectUploadType(bytes("MZ", [0x90, 0, 3, 0], "This program cannot be run in DOS mode"))).toEqual({
      ok: false,
      code: "TYPE_NOT_ALLOWED",
    });
    expect(detectUploadType(bytes(ZIP, "evil/payload.js"))).toEqual({ ok: false, code: "TYPE_NOT_ALLOWED" });
    expect(detectUploadType(new Uint8Array())).toEqual({ ok: false, code: "TYPE_NOT_ALLOWED" });
    expect(detectUploadType(bytes("<html><script>"))).toEqual({ ok: false, code: "TYPE_NOT_ALLOWED" });
  });

  it("début de fichier seulement (navigateur) : une archive ZIP passe, le serveur tranche ensuite", () => {
    expect(detectUploadType(bytes(ZIP, "..."), { partial: true })).toEqual({ ok: true, type: DOCX });
  });

  it("type annoncé ramené à la liste permise", () => {
    expect(declaredUploadType("application/pdf", "a.pdf")).toBe("application/pdf");
    expect(declaredUploadType("", "IMG_1234.HEIC")).toBe("image/heic");
    expect(declaredUploadType("application/x-msdownload", "a.pdf")).toBeNull();
  });
});

describe("revue de sécurité : fichiers piégés et noms trompeurs", () => {
  it("« %PDF- » ailleurs qu'au début ne fait pas un PDF (exécutable, page HTML)", () => {
    const exe = new Uint8Array(1024);
    exe.set(bytes("MZ"), 0);
    exe.set(bytes("%PDF-1.7"), 600);
    expect(detectUploadType(exe)).toEqual({ ok: false, code: "TYPE_NOT_ALLOWED" });
    expect(detectUploadType(bytes("<html><script>alert(1)</script><!-- %PDF-1.4 -->"))).toEqual({
      ok: false,
      code: "TYPE_NOT_ALLOWED",
    });
    expect(detectUploadType(bytes("\r\n%PDF-1.4"))).toEqual({ ok: true, type: "application/pdf" });
  });

  it("le nom prend l'extension du type réel, sans inversion d'affichage ni chemin", () => {
    expect(safeUploadName("facture.exe", "application/pdf")).toBe("facture.pdf");
    expect(safeUploadName("facture.exe.pdf", "application/pdf")).toBe("facture_exe.pdf");
    expect(safeUploadName("facture‮fdp.exe", "application/pdf")).toBe("facturefdp.pdf");
    expect(safeUploadName("../../rapport.docm", DOCX)).toBe("____rapport.docx");
    expect(safeUploadName("photo", "image/heic")).toBe("photo.heic");
    expect(safeUploadName("​.", "image/png")).toBe("document.png");
  });
});
