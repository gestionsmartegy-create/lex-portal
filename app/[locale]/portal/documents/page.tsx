import { FilePen, FileQuestion } from "lucide-react";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { DocumentList, UploadList } from "@/components/portal/lists";
import { UploadDocument } from "@/components/portal/upload-document";
import { TabLinks } from "@/components/portal/tab-links";
import { InfoNote, PageHeader, SectionCard } from "@/components/portal/ui";
import { DemoDataBadge } from "@/components/shared/demo-data-badge";
import { formatCalendarDate, formatDate } from "@/lib/format";
import { confirmUploadAction, prepareUploadAction } from "@/server/actions/portal";
import { requireClientSession } from "@/server/auth/session";
import { listClientUploads, listUploadableMatters } from "@/server/services/client-uploads";
import {
  listDocuments,
  listPendingRequests,
  listPendingSignatures,
  type DocumentTab,
} from "@/server/services/document";

const TABS: DocumentTab[] = ["shared", "uploads", "signed"];

export default async function DocumentsPage({
  params,
  searchParams,
}: PageProps<"/[locale]/portal/documents">) {
  const { locale } = await params;
  setRequestLocale(locale);
  await requireClientSession(locale, `/${locale}/portal/documents`);
  const sp = await searchParams;
  const tab = TABS.find((x) => x === sp.tab) ?? "shared";
  // Retour d'un envoi réussi : numéro de confirmation affiché durablement (format contrôlé).
  const rawSent = typeof sp.sent === "string" ? sp.sent : null;
  const sentNumber = rawSent && /^DEP-\d{4}-\d{6,}$/.test(rawSent) ? rawSent : null;
  // Message générique seulement pour « sent=1 » : une autre valeur n'affiche rien (pas de faux succès).
  const sent = sentNumber !== null || rawSent === "1";
  const [t, documents, requests, signatures, uploadable, uploads] = await Promise.all([
    getTranslations("portal.documents"),
    listDocuments({ tab }),
    listPendingRequests(undefined, locale),
    listPendingSignatures(),
    listUploadableMatters(),
    listClientUploads(),
  ]);
  // Demande déjà servie par un envoi en cours de transmission : on le dit au client.
  const sentForRequest = new Set(
    uploads
      .filter((u) => u.requestId && (u.status === "pending" || u.status === "done"))
      .map((u) => u.requestId),
  );
  const uploadProps = { prepareAction: prepareUploadAction, confirmAction: confirmUploadAction, locale };

  return (
    <>
      <PageHeader
        title={t("title")}
        subtitle={t("subtitle")}
        actions={documents.some((d) => d.matters?.is_mock) ? <DemoDataBadge /> : null}
      />

      {signatures.length > 0 || requests.length > 0 ? (
        <div className="mb-6 grid gap-6 lg:grid-cols-2">
          {signatures.length > 0 ? (
            <SectionCard title={t("signatures")}>
              <ul className="space-y-3">
                {signatures.map((s) => {
                  const doc = s.documents as unknown as { display_name: string } | null;
                  const matter = s.matters as unknown as { display_number: string | null } | null;
                  return (
                    <li key={s.id} className="flex gap-3">
                      <FilePen aria-hidden className="mt-0.5 size-5 shrink-0 text-danger-ink" />
                      <div>
                        <p className="text-sm font-medium text-marine">{doc?.display_name}</p>
                        <p className="text-xs text-ink-muted">
                          {[
                            matter?.display_number,
                            s.due_at ? t("requestDue", { date: formatDate(s.due_at, locale) }) : null,
                          ]
                            .filter(Boolean)
                            .join(" · ")}
                        </p>
                      </div>
                    </li>
                  );
                })}
              </ul>
              <div className="mt-4">
                <InfoNote>{t("signSoon")}</InfoNote>
              </div>
            </SectionCard>
          ) : null}
          {requests.length > 0 ? (
            <SectionCard title={t("requests")}>
              {uploadable.length > 0 ? (
                <p className="mb-3 text-xs text-ink-muted">{t("upload.hint")}</p>
              ) : null}
              <ul className="space-y-3">
                {requests.map((r) => {
                  const matter = r.matters as unknown as { display_number: string | null } | null;
                  const target = uploadable.find((m) => m.id === r.matter_id);
                  return (
                    <li key={r.id} className="flex gap-3">
                      <FileQuestion aria-hidden className="mt-0.5 size-5 shrink-0 text-gold-ink" />
                      <div className="min-w-0 flex-1">
                        <p className="text-sm font-medium text-marine">{r.title}</p>
                        {r.description ? <p className="text-xs text-ink-muted">{r.description}</p> : null}
                        <p className="text-xs text-ink-muted">
                          {[
                            matter?.display_number,
                            r.due_date
                              ? t("requestDue", { date: formatCalendarDate(r.due_date, locale) })
                              : null,
                          ]
                            .filter(Boolean)
                            .join(" · ")}
                        </p>
                        {sentForRequest.has(r.id) ? (
                          <p className="mt-1 text-xs font-medium text-marine">{t("upload.sentForRequest")}</p>
                        ) : null}
                        {target ? (
                          <div className="mt-2">
                            <UploadDocument {...uploadProps} matters={[target]} requestId={r.id} compact />
                          </div>
                        ) : null}
                      </div>
                    </li>
                  );
                })}
              </ul>
              {requests.some((r) => !uploadable.some((m) => m.id === r.matter_id)) ? (
                <div className="mt-4">
                  <InfoNote>{t("upload.readOnly")}</InfoNote>
                </div>
              ) : null}
            </SectionCard>
          ) : null}
        </div>
      ) : null}

      <TabLinks
        label={t("tabsLabel")}
        items={TABS.map((x) => ({
          href: x === "shared" ? "/portal/documents" : `/portal/documents?tab=${x}`,
          label: t(`tabs.${x}`),
          active: x === tab,
        }))}
      />
      {tab === "uploads" ? (
        <SectionCard>
          {sent ? (
            <div
              role="status"
              className="mb-4 rounded-[2px] border border-gold/40 bg-cream p-3 text-sm text-marine"
            >
              {sentNumber ? t("upload.successNumber", { number: sentNumber }) : t("upload.success")}
            </div>
          ) : null}
          <div className="mb-4">
            {uploadable.length > 0 ? (
              <UploadDocument {...uploadProps} matters={uploadable} />
            ) : (
              <InfoNote>{t("upload.readOnly")}</InfoNote>
            )}
          </div>
          <UploadList uploads={uploads} />
          {documents.length > 0 ? (
            <div className="mt-4 border-t border-gray-100 pt-4">
              <DocumentList documents={documents} />
            </div>
          ) : null}
        </SectionCard>
      ) : (
        <SectionCard>
          <DocumentList documents={documents} />
        </SectionCard>
      )}
    </>
  );
}
