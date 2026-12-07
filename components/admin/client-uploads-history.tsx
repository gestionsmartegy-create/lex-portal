import { ExternalLink, FileText } from "lucide-react";
import { useTranslations } from "next-intl";
import { StatusBadge, type StatusTone } from "@/components/shared/status-badge";
import { formatBytes, formatDateTime } from "@/lib/format";
import type { StaffClientUpload } from "@/types/portal";

const TONE: Record<StaffClientUpload["status"], StatusTone> = {
  awaiting_file: "pending",
  pending: "pending",
  done: "completed",
  rejected: "urgent",
  failed: "warning",
  expired: "warning",
};
const REASONS = new Set(["TYPE_NOT_ALLOWED", "WORD_MACROS", "SIZE_MISMATCH", "INFECTED"]);

/**
 * Historique des documents déposés par les clients d'un dossier (ADR 0046), côté cabinet : numéro de
 * confirmation, fichier, déposant, état et emplacement dans Clio. Le bouton ouvre le DOSSIER Clio : le
 * format d'un lien vers un document précis n'est pas confirmé par Clio (AGENTS.md §2.6).
 */
export function ClientUploadsHistory({
  uploads,
  clioMatterUrl,
  locale,
}: {
  uploads: StaffClientUpload[];
  clioMatterUrl: string | null;
  locale: string;
}) {
  const t = useTranslations("admin.workspace.clientUploads");
  const tr = useTranslations("portal.documents.upload.reason");
  if (uploads.length === 0) return <p className="text-sm text-ink-muted">{t("none")}</p>;
  return (
    <ul className="divide-y divide-gray-100">
      {uploads.map((u) => {
        const reason =
          u.status === "rejected"
            ? tr(u.lastError && REASONS.has(u.lastError) ? u.lastError : "TYPE_NOT_ALLOWED")
            : u.status === "failed"
              ? t(u.lastError === "NO_CLIO_MATTER" ? "noClioMatter" : "failed")
              : u.status === "expired"
                ? t("expired")
                : null;
        return (
          <li key={u.id} className="flex flex-wrap items-start gap-3 py-3">
            <FileText aria-hidden className="mt-0.5 size-5 shrink-0 text-gold-ink" />
            <div className="min-w-0 flex-1 space-y-0.5">
              <p className="text-sm font-medium break-words text-marine">
                {t("number", { number: u.confirmationNumber })} · {u.fileName}
              </p>
              <p className="text-xs text-ink-muted">
                {[u.uploaderName, formatDateTime(u.createdAt, locale), formatBytes(u.sizeBytes, locale)]
                  .filter(Boolean)
                  .join(" · ")}
              </p>
              {u.requestTitle ? (
                <p className="text-xs text-ink-muted">{t("forRequest", { title: u.requestTitle })}</p>
              ) : null}
              {u.status === "done" ? (
                <p className="text-xs break-words text-marine">
                  {t("inClio", { name: u.clioFileName ?? u.fileName })}
                  {u.depositedAt ? ` · ${formatDateTime(u.depositedAt, locale)}` : ""}
                </p>
              ) : null}
              {reason ? <p className="text-xs text-danger-ink">{reason}</p> : null}
            </div>
            <div className="flex basis-full flex-wrap items-center gap-2 pl-8 sm:basis-auto sm:pl-0">
              <StatusBadge tone={TONE[u.status]} label={t(`status.${u.status}`)} />
              {u.status === "done" && clioMatterUrl ? (
                <a
                  href={clioMatterUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex min-h-6 items-center gap-1 text-xs font-medium text-marine underline-offset-2 hover:underline"
                >
                  {t("openInClio")} <ExternalLink aria-hidden className="size-3.5" />
                </a>
              ) : null}
            </div>
          </li>
        );
      })}
    </ul>
  );
}
