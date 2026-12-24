"use client";

import { useId, useRef, useState } from "react";
import { Upload } from "lucide-react";
import { useTranslations } from "next-intl";
import { useRouter } from "next/navigation";
import { FormAlert } from "@/components/auth/form-parts";
import { Button } from "@/components/ui/button";
import {
  detectUploadType,
  MAX_UPLOAD_BYTES,
  UPLOAD_ACCEPT,
  UPLOAD_CHUNK_BYTES,
  type UploadType,
} from "@/lib/file-signature";

const fieldClass =
  "w-full rounded-[2px] border border-gray-200 bg-white px-3 py-2 text-sm text-marine focus-visible:border-gold focus-visible:ring-2 focus-visible:ring-gold/40 focus-visible:outline-none";
const labelClass = "text-[13px] font-medium text-marine";

type ActionError = "NOT_FOUND" | "INVALID" | "RATE_LIMITED" | "IN_TRANSIT" | "INCOMPLETE" | "FAILED";
type PrepareAction = (input: {
  matterId: string;
  requestId: string | null;
  fileName: string;
  type: string;
  size: number;
  locale: string;
}) => Promise<{ ok: true; id: string } | { ok: false; error: ActionError }>;
type ConfirmAction = (input: {
  id: string;
  locale: string;
}) => Promise<{ ok: true; number: string | null } | { ok: false; error: ActionError }>;

type ErrorCode = "TYPE_NOT_ALLOWED" | "TOO_LARGE" | ActionError;

/** Contrôles faits dès le choix du fichier, puis de nouveau à l'envoi : taille, puis type réel. */
async function checkFile(
  file: File,
): Promise<{ ok: true; type: UploadType } | { ok: false; error: "TOO_LARGE" | "TYPE_NOT_ALLOWED" }> {
  if (file.size > MAX_UPLOAD_BYTES) return { ok: false, error: "TOO_LARGE" };
  const head = new Uint8Array(await file.slice(0, 64 * 1024).arrayBuffer());
  const check = detectUploadType(head, { partial: true });
  return check.ok ? { ok: true, type: check.type } : { ok: false, error: "TYPE_NOT_ALLOWED" };
}

/**
 * Dépôt d'un document par le client (ADR 0046). Le type réel est vérifié tout de suite dans le
 * navigateur (premiers octets), puis de nouveau par le serveur avant tout envoi à Clio. Le fichier
 * part en morceaux de 3 Mo vers le portail lui-même (jamais directement vers Clio).
 */
export function UploadDocument({
  prepareAction,
  confirmAction,
  locale,
  matters,
  requestId = null,
  compact = false,
}: {
  prepareAction: PrepareAction;
  confirmAction: ConfirmAction;
  locale: string;
  /** Un seul dossier (demande de document) : pas de choix à faire. */
  matters: { id: string; label: string }[];
  requestId?: string | null;
  compact?: boolean;
}) {
  const t = useTranslations("portal.documents.upload");
  const router = useRouter();
  const ids = useId();
  const form = useRef<HTMLFormElement>(null);
  const [open, setOpen] = useState(false);
  const [progress, setProgress] = useState<number | null>(null);
  const [error, setError] = useState<ErrorCode | null>(null);
  const single = matters.length === 1 ? matters[0] : undefined;

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    const data = new FormData(event.currentTarget);
    const file = data.get("file");
    const matterId = single?.id ?? String(data.get("matterId") ?? "");
    if (!(file instanceof File) || file.size === 0) return setError("INVALID");
    const check = await checkFile(file);
    if (!check.ok) return setError(check.error);

    setProgress(0);
    try {
      const prepared = await prepareAction({
        matterId,
        requestId,
        fileName: file.name,
        type: check.type,
        size: file.size,
        locale,
      });
      if (!prepared.ok) return setError(prepared.error);
      const chunks = Math.ceil(file.size / UPLOAD_CHUNK_BYTES);
      for (let i = 0; i < chunks; i += 1) {
        const res = await fetch(`/api/documents/uploads/${prepared.id}/${i}`, {
          method: "PUT",
          headers: { "Content-Type": "application/octet-stream" },
          body: file.slice(i * UPLOAD_CHUNK_BYTES, (i + 1) * UPLOAD_CHUNK_BYTES),
          cache: "no-store",
        });
        if (!res.ok) return setError(res.status === 400 ? "INVALID" : "FAILED");
        setProgress(Math.round(((i + 1) / chunks) * 100));
      }
      const confirmed = await confirmAction({ id: prepared.id, locale });
      if (!confirmed.ok) return setError(confirmed.error);
      form.current?.reset();
      setOpen(false);
      // La page « Mes dépôts » affiche durablement le numéro de confirmation, même si la demande
      // d'origine passe aussitôt à « Reçu » et disparaît de la liste des demandes.
      const sent = confirmed.number ? `&sent=${encodeURIComponent(confirmed.number)}` : "&sent=1";
      router.push(`/${locale}/portal/documents?tab=uploads${sent}`);
      router.refresh();
    } catch {
      setError("FAILED");
    } finally {
      setProgress(null);
    }
  }

  const busy = progress !== null;
  return (
    <div className="space-y-3">
      {!open ? (
        <Button
          type="button"
          variant={compact ? "outline-marine" : "primary"}
          size={compact ? "sm" : "brand"}
          className={compact ? "h-9 px-3" : undefined}
          onClick={() => {
            setOpen(true);
          }}
        >
          <Upload aria-hidden className="size-4" /> {compact ? t("forRequest") : t("open")}
        </Button>
      ) : null}
      {!open && !compact ? <p className="text-xs text-ink-muted">{t("hint")}</p> : null}
      {!open ? null : (
        <form
          ref={form}
          onSubmit={submit}
          className="space-y-4 rounded-[2px] border border-gray-200 bg-white p-4"
        >
          <FormAlert message={error ? t(`errors.${error}`) : undefined} />
          {single ? (
            <p className="text-sm text-ink-muted">{single.label}</p>
          ) : (
            <div className="space-y-2">
              <label htmlFor={`${ids}-matter`} className={labelClass}>
                {t("matter")}
              </label>
              <select
                id={`${ids}-matter`}
                name="matterId"
                required
                defaultValue=""
                disabled={busy}
                className={`${fieldClass} h-11`}
              >
                <option value="" disabled>
                  {t("chooseMatter")}
                </option>
                {matters.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.label}
                  </option>
                ))}
              </select>
            </div>
          )}
          <div className="space-y-2">
            <label htmlFor={`${ids}-file`} className={labelClass}>
              {t("file")}
            </label>
            <input
              id={`${ids}-file`}
              name="file"
              type="file"
              required
              accept={UPLOAD_ACCEPT}
              disabled={busy}
              aria-describedby={`${ids}-hint`}
              aria-invalid={error === "TOO_LARGE" || error === "TYPE_NOT_ALLOWED" ? true : undefined}
              onChange={async (event) => {
                // Fichier trop gros ou d'un type refusé : le client le sait tout de suite, avant l'envoi.
                const input = event.currentTarget;
                const file = input.files?.[0];
                const check = file ? await checkFile(file) : null;
                // Autre fichier choisi entre-temps : ce résultat ne vaut plus.
                if (input.files?.[0] !== file) return;
                setError(check && !check.ok ? check.error : null);
              }}
              className={`${fieldClass} file:mr-3 file:rounded-[2px] file:border-0 file:bg-cream file:px-3 file:py-1.5 file:text-marine`}
            />
            <p id={`${ids}-hint`} className="text-xs text-ink-muted">
              {t("hint")}
            </p>
          </div>
          {busy ? (
            <div className="space-y-1" role="status">
              <progress
                value={progress}
                max={100}
                aria-label={t("progressLabel")}
                className="h-2 w-full overflow-hidden rounded-full [&::-moz-progress-bar]:bg-gold [&::-webkit-progress-bar]:bg-gray-100 [&::-webkit-progress-value]:bg-gold"
              />
              <p className="text-xs text-ink-muted">{t("sending", { percent: progress })}</p>
            </div>
          ) : null}
          <div className="flex flex-wrap justify-end gap-2">
            <Button
              type="button"
              variant="outline-marine"
              size="brand"
              disabled={busy}
              onClick={() => {
                setOpen(false);
                setError(null);
              }}
            >
              {t("cancel")}
            </Button>
            <Button type="submit" variant="primary" size="brand" disabled={busy}>
              <Upload aria-hidden className="size-4" /> {t("submit")}
            </Button>
          </div>
        </form>
      )}
    </div>
  );
}
