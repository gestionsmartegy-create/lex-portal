/**
 * Type RÉEL d'un fichier déposé par un client (docs/security.md, ADR 0046) : lu dans ses premiers
 * octets, jamais dans son nom ni dans le type annoncé par le navigateur. Un exécutable renommé
 * « .pdf » n'a pas de signature reconnue et il est refusé. Code pur, partagé : le navigateur
 * l'utilise pour prévenir tout de suite, le serveur le refait avant tout envoi à Clio.
 */
export const UPLOAD_TYPES = [
  "application/pdf",
  "image/jpeg",
  "image/png",
  "image/heic",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
] as const;
export type UploadType = (typeof UPLOAD_TYPES)[number];

/** 25 Mo au plus (aligné sur la base). */
export const MAX_UPLOAD_BYTES = 25 * 1024 * 1024;
/** Morceaux de 3 Mo : sous la limite d'une requête chez l'hébergeur. */
export const UPLOAD_CHUNK_BYTES = 3 * 1024 * 1024;
/** Extensions proposées dans le sélecteur de fichiers (indicatif : le contenu fait foi). */
export const UPLOAD_ACCEPT = ".pdf,.jpg,.jpeg,.png,.heic,.docx";

export type FileCheck =
  { ok: true; type: UploadType } | { ok: false; code: "TYPE_NOT_ALLOWED" | "WORD_MACROS" };

const HEIC_BRANDS = new Set(["heic", "heix", "hevc", "hevx", "heim", "heis", "mif1", "msf1"]);

function startsWith(bytes: Uint8Array, signature: number[], offset = 0): boolean {
  if (bytes.length < offset + signature.length) return false;
  return signature.every((b, i) => bytes[offset + i] === b);
}

function ascii(bytes: Uint8Array, start: number, end: number): string {
  return String.fromCharCode(...bytes.subarray(start, Math.min(end, bytes.length)));
}

/** Recherche d'une suite d'octets ASCII (noms de fichiers d'une archive ZIP, non compressés). */
export function containsAscii(bytes: Uint8Array, text: string): boolean {
  const needle = Array.from(text, (c) => c.charCodeAt(0));
  if (needle.length === 0) return false;
  const first = text.charCodeAt(0);
  outer: for (
    let i = bytes.indexOf(first);
    i !== -1 && i <= bytes.length - needle.length;
    i = bytes.indexOf(first, i + 1)
  ) {
    for (let j = 1; j < needle.length; j += 1) if (bytes[i + j] !== needle[j]) continue outer;
    return true;
  }
  return false;
}

/**
 * Détecte le type réel. Pour les fichiers Word, l'archive entière est nécessaire (le serveur l'a) ;
 * avec seulement le début du fichier, le navigateur ne vérifie que la signature ZIP.
 */
export function detectUploadType(bytes: Uint8Array, opts: { partial?: boolean } = {}): FileCheck {
  // PDF : « %PDF- » en TOUT début de fichier (après un éventuel BOM ou quelques blancs). Jamais
  // « quelque part dans le premier kilo-octet » : un exécutable ou une page HTML passerait (revue de sécurité).
  if (startsWith(bytes, PDF_MAGIC, leadingBlanks(bytes))) return { ok: true, type: "application/pdf" };
  if (startsWith(bytes, [0xff, 0xd8, 0xff])) return { ok: true, type: "image/jpeg" };
  if (startsWith(bytes, [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))
    return { ok: true, type: "image/png" };
  if (ascii(bytes, 4, 8) === "ftyp" && HEIC_BRANDS.has(ascii(bytes, 8, 12)))
    return { ok: true, type: "image/heic" };
  if (startsWith(bytes, [0x50, 0x4b, 0x03, 0x04])) {
    if (opts.partial)
      return { ok: true, type: "application/vnd.openxmlformats-officedocument.wordprocessingml.document" };
    // Document Word : archive avec word/document.xml ; macros (vbaProject.bin, type « macroEnabled ») refusées.
    if (containsAscii(bytes, "vbaProject.bin") || containsAscii(bytes, "macroEnabled"))
      return { ok: false, code: "WORD_MACROS" };
    if (containsAscii(bytes, "[Content_Types].xml") && containsAscii(bytes, "word/document.xml"))
      return { ok: true, type: "application/vnd.openxmlformats-officedocument.wordprocessingml.document" };
  }
  return { ok: false, code: "TYPE_NOT_ALLOWED" };
}

const PDF_MAGIC = Array.from("%PDF-", (c) => c.charCodeAt(0));
/** Octets tolérés avant « %PDF- » : BOM UTF-8, espaces, tabulations, fins de ligne (8 au plus). */
function leadingBlanks(bytes: Uint8Array): number {
  let i = 0;
  while (i < 8 && i < bytes.length && [0xef, 0xbb, 0xbf, 0x20, 0x09, 0x0a, 0x0d].includes(bytes[i]!)) i += 1;
  return i;
}

const EXTENSIONS: Record<UploadType, string> = {
  "application/pdf": "pdf",
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/heic": "heic",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document": "docx",
};

/**
 * Nom sûr : sans caractère de contrôle ni de mise en forme Unicode (dont l'inversion d'affichage
 * U+202E, qui ferait lire « facture exe.pdf » pour « facture‮fdp.exe »), sans séparateur de chemin,
 * et avec l'extension du type RÉEL : l'extension choisie par le client n'est jamais gardée.
 */
export function safeUploadName(name: string, type: UploadType): string {
  const cleaned = name
    .normalize("NFC")
    .replace(/[\p{Cc}\p{Cf}\p{Zl}\p{Zp}]/gu, "")
    .replace(/[/\\]/g, "")
    .trim();
  const base = cleaned
    .replace(/\.[^.]*$/, "")
    .replace(/\./g, "_")
    .slice(0, 180)
    .trim();
  return `${base || "document"}.${EXTENSIONS[type]}`;
}

/** Type annoncé par le navigateur, ramené à la liste permise (HEIC arrive parfois sans type). */
export function declaredUploadType(mime: string, fileName: string): UploadType | null {
  const known = UPLOAD_TYPES.find((t) => t === mime);
  if (known) return known;
  if (/\.heic$/i.test(fileName)) return "image/heic";
  return null;
}
