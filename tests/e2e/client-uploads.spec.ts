import { serviceClient } from "../integration/helpers";
import { createStaffSession, expect, expectAccessible, signInWithMfa, test, testIp } from "./fixtures";

/**
 * ADR 0046 : le client dépose un document (réponse à une demande ou dépôt libre). Le type réel est
 * vérifié ; un exécutable renommé « .pdf » est refusé tout de suite. En local, Clio est simulé :
 * le dépôt reste « en attente de transmission » (jamais faussement « transmis »).
 */
test("client : dépôt d'un document, refus d'un exécutable renommé", async ({
  browser,
  context,
  baseURL,
  client,
}, testInfo) => {
  test.setTimeout(180_000);
  const admin = serviceClient();
  const stamp = `${Date.now()}-${Math.floor(Math.random() * 1000)}`;
  const staff = await createStaffSession(context, baseURL!, "firm_admin");
  const { data: matter } = await admin
    .from("matters")
    .insert({
      display_number: `E2E-UP-${stamp}`,
      title: "Dossier dépôt client",
      status: "open",
      is_mock: true,
    })
    .select("id")
    .single();
  await admin
    .from("matter_access")
    .insert({ matter_id: matter!.id, user_id: client.id, access_level: "read_write", granted_by: staff.id });
  await admin.from("document_requests").insert({
    matter_id: matter!.id,
    requested_from: client.id,
    requested_by: staff.id,
    title: `Passeport ${stamp}`,
  });
  const clientContext = await browser.newContext({ baseURL });
  const page = await clientContext.newPage();
  await page.setExtraHTTPHeaders({ "x-forwarded-for": testIp() });
  try {
    await signInWithMfa(page, client.email, client.password);

    // Réponse à une demande : bouton « Déposer » sous la demande.
    await page.goto("/fr/portal/documents");
    const request = page.getByRole("listitem").filter({ hasText: `Passeport ${stamp}` });
    await expect(request).toBeVisible({ timeout: 15_000 });
    await request.getByRole("button", { name: "Déposer" }).click();
    await request.getByLabel("Fichier").setInputFiles({
      name: "passeport.pdf",
      mimeType: "application/pdf",
      buffer: Buffer.from("%PDF-1.4\n% e2e\n"),
    });
    await expectAccessible(page);
    await request.getByRole("button", { name: "Envoyer" }).click();
    // Numéro de confirmation affiché DURABLEMENT : la page bascule sur « Mes dépôts » (la demande
    // d'origine peut passer à « Reçu » et disparaître juste après l'envoi).
    await page.waitForURL(/tab=uploads&sent=DEP-\d{4}-\d{6}/, { timeout: 15_000 });
    const success = page.getByText(/Document envoyé, n° de confirmation DEP-\d{4}-\d{6}/);
    await expect(success).toBeVisible({ timeout: 15_000 });
    const number = (await success.innerText()).match(/DEP-\d{4}-\d{6}/)![0];
    // La demande passe à « Reçu » (comme en production) : le numéro reste affiché.
    await admin.from("document_requests").update({ status: "fulfilled" }).eq("matter_id", matter!.id);
    await page.reload();
    await expect(success).toBeVisible();

    // « Mes dépôts » : le document est en attente (Clio simulé en local).
    await page.goto("/fr/portal/documents?tab=uploads");
    const row = page.getByRole("listitem").filter({ hasText: "passeport.pdf" });
    await expect(row).toBeVisible({ timeout: 15_000 });
    await expect(row.getByText("En attente de transmission")).toBeVisible();
    await expect(row.getByText(`N° ${number}`, { exact: false })).toBeVisible();
    // Consignes visibles avant d'ouvrir le formulaire.
    await expect(
      page.getByText("PDF, JPG, PNG, HEIC ou Word (.docx), 30 Mo au plus par fichier.").first(),
    ).toBeVisible();

    // Exécutable renommé : refusé avant tout envoi.
    // Un seul dossier ouvert au dépôt (l'autre est en lecture seule) : pas de choix à faire.
    await page.getByRole("button", { name: "Déposer un document" }).click();
    await expect(page.getByText(`E2E-UP-${stamp} — Dossier dépôt client`)).toBeVisible();
    await page.getByLabel("Fichier").setInputFiles({
      name: "facture.pdf",
      mimeType: "application/pdf",
      buffer: Buffer.from("MZ\x90\x00 This program cannot be run in DOS mode"),
    });
    await page.getByRole("button", { name: "Envoyer" }).click();
    await expect(
      page.getByRole("alert").filter({ hasText: "Ce type de fichier n'est pas accepté" }),
    ).toBeVisible();
    await expect(page.getByRole("listitem").filter({ hasText: "facture.pdf" })).toHaveCount(0);
    await expectAccessible(page);
    await page.screenshot({ path: `.tmp/qa/client-uploads-${testInfo.project.name}.png`, fullPage: true });

    // Envoi direct d'un morceau depuis un autre site : refusé.
    const foreign = await page.request.put(`/api/documents/uploads/${crypto.randomUUID()}/0`, {
      headers: { Origin: "https://evil.example.com", "Content-Type": "application/octet-stream" },
      data: Buffer.from("x"),
    });
    expect(foreign.status()).toBe(404);

    // Côté cabinet : historique des dépôts dans l'onglet Documents du dossier, avec le numéro.
    const staffPage = await context.newPage();
    await staffPage.goto(`/fr/admin/matters/${matter!.id}?tab=documents`);
    await expect(staffPage.getByRole("heading", { name: "Documents déposés par le client" })).toBeVisible({
      timeout: 15_000,
    });
    const staffRow = staffPage.getByRole("listitem").filter({ hasText: number });
    await expect(staffRow).toContainText("passeport.pdf");
    await expect(staffRow.getByText("En attente de Clio")).toBeVisible();
    await expectAccessible(staffPage);
    await staffPage.screenshot({
      path: `.tmp/qa/staff-uploads-${testInfo.project.name}.png`,
      fullPage: true,
    });
  } finally {
    await clientContext.close();
    await admin.from("client_uploads").delete().eq("matter_id", matter!.id);
    await admin.from("document_requests").delete().eq("matter_id", matter!.id);
    await admin.from("matter_access").delete().eq("matter_id", matter!.id);
    await admin.from("matters").delete().eq("id", matter!.id);
    await staff.cleanup();
  }
});
