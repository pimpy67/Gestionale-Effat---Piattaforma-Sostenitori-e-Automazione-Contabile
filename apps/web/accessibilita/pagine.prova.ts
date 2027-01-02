import { readFileSync } from "node:fs";
import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";

const WCAG_21_AA = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"];

// Il file scritto da postman/dati-di-prova.cjs.
const file = process.env.DATI_DI_PROVA;
if (!file) throw new Error("Manca DATI_DI_PROVA: il file scritto da postman/dati-di-prova.cjs.");
const dati = Object.fromEntries((JSON.parse(readFileSync(file, "utf8")) as { values: { key: string; value: string }[] }).values.map((v) => [v.key, v.value]));

const PUBBLICHE = ["/", "/benvenuto", "/accesso", "/registrazione", "/password-dimenticata", "/informativa-privacy", "/entra", "/ospite", "/conferma-email", "/conferma-nuova-email", "/nuova-password"];
const RISERVATE = [
  "/vetrina", `/vetrina/${dati.richiestaAperta}`, "/carrello", "/dona", "/pagamento", "/area-riservata", "/profilo", "/crediti",
  "/donazioni", `/donazioni/${dati.impegnoAltrui}`, `/sostegni/${dati.bambinoAdottato}`, `/sostegni/aiuti/${dati.interventoAltrui}`,
];

const GESTIONE = [
  "/oggi", "/cose-da-fare", "/scadenze", "/ricerca", "/famiglie", "/bambini", "/richieste", `/richieste/${dati.richiestaPagata}`, "/donazioni", "/adozioni", "/padrini",
  "/consegna", "/interventi", `/interventi/${dati.interventoAltrui}`, "/vista-insieme", "/notizie", "/categorie", "/bot", "/utenti", "/impostazioni",
].map((pagina) => `/amministrazione${pagina}`).concat("/area-riservata?gestione=1"); // l'ultima è il menu

// Testi sotto i 16 px (NFR-10) e pagine che scorrono di lato: axe non li controlla.
const misure = () => {
  const pagina = [...document.querySelectorAll(".ion-page:not(.ion-page-hidden)")].pop()!;
  const piccoli = new Set<string>();
  const testi = document.createTreeWalker(pagina, NodeFilter.SHOW_TEXT);
  while (testi.nextNode()) {
    const testo = testi.currentNode.textContent!.trim();
    const elemento = testi.currentNode.parentElement!;
    if (!testo || !elemento.offsetParent || elemento.closest(".solo-lettori, style")) continue;
    const misura = parseFloat(getComputedStyle(elemento).fontSize);
    if (misura < 16) piccoli.add(`${misura}px: ${testo.slice(0, 40)}`);
  }
  return { piccoli: [...piccoli], scorreDiLato: [...pagina.querySelectorAll("ion-content")].some((c) => c.scrollWidth > c.clientWidth + 1) };
};

async function controlla(page: Page, percorso: string) {
  await test.step(percorso, async () => {
    await page.goto(percorso);
    const visibile = page.locator(".ion-page:not(.ion-page-hidden)").last();
    await expect(visibile.locator("h1").first(), `${percorso}: la pagina si apre`).toBeVisible();
    await expect(visibile.locator(".caricamento-pagina")).toHaveCount(0);
    await page.waitForLoadState("networkidle");
    // Senza questo controllo una pagina riservata che rimanda all'accesso passerebbe per buona.
    expect(new URL(page.url()).pathname, "resta sulla pagina chiesta").toBe(percorso.split("?")[0]);
    await verifica(page, percorso);
  });
}

async function verifica(page: Page, nome: string) {
  // Un colore misurato mentre sfuma non è quello che si legge: prima finiscono le animazioni (non quelle senza fine, come le attese).
  await page.waitForFunction(() => document.getAnimations().every((a) => a.playState !== "running" || a.effect?.getComputedTiming().endTime === Infinity));
  const { violations } = await new AxeBuilder({ page }).withTags(WCAG_21_AA).analyze();
  expect.soft(violations.map((v) => `${v.id}: ${v.help} → ${v.nodes.map((n) => n.html.slice(0, 160)).join(" | ")}`), `${nome}: WCAG 2.1 AA`).toEqual([]);
  expect.soft(await page.evaluate(misure), `${nome}: testi e larghezza`).toEqual({ piccoli: [], scorreDiLato: false });
}

test("pagine pubbliche", async ({ page }) => {
  for (const percorso of PUBBLICHE) await controlla(page, percorso);
});

test("pagine di gestione", async ({ page, context, baseURL }, info) => {
  const value = info.project.name === "telefono" ? dati.rinnovoGestioneTelefono! : dati.rinnovoGestioneComputer!;
  await context.addCookies([{ name: "effata_rinnovo", value, domain: new URL(baseURL!).hostname, path: "/api/v1/auth", httpOnly: true, secure: true, sameSite: "Strict" }]);
  test.slow(); // ogni pagina si controlla due volte: tema pastello e tema scuro
  for (const percorso of GESTIONE) {
    await controlla(page, percorso);
    await page.evaluate(() => (document.documentElement.dataset.tema = "scuro"));
    await verifica(page, `${percorso}, tema scuro`);
  }

  // Oggi: un passo si apre con un tocco, e la riga scelta mostra il suo dettaglio, anche dal telefono dove sta più in basso (AMM-07).
  await controlla(page, "/amministrazione/oggi");
  await page.getByRole("button", { name: "Ricevere la donazione" }).click();
  await page.getByRole("region", { name: "Ricevere la donazione" }).getByRole("listitem").getByRole("button").last().click();
  await expect(page.getByRole("region", { name: "Dettaglio" }).getByRole("heading")).toBeInViewport();
  await verifica(page, "un passo di Oggi");

  // Il tema scuro si accende con il pulsante, resta alla pagina dopo e vale anche per le finestre di conferma.
  await page.getByRole("button", { name: "Tema scuro" }).last().click();
  await controlla(page, `/amministrazione/richieste/${dati.bozzaSenzaConsenso}`);
  await expect(page.locator("html")).toHaveAttribute("data-tema", "scuro");
  await page.getByRole("button", { name: "Cancella" }).last().click();
  await expect(page.locator("ion-alert[is-open] .alert-wrapper")).toHaveCSS("opacity", "1"); // compare in dissolvenza
  await verifica(page, "finestra di conferma, tema scuro");
});

test("pagine del sostenitore", async ({ page, context, baseURL }, info) => {
  // Il cookie si usa una volta sola e cambia a ogni pagina: ogni formato ha il suo.
  const value = info.project.name === "telefono" ? dati.rinnovoTelefono! : dati.rinnovoComputer!;
  await context.addCookies([{ name: "effata_rinnovo", value, domain: new URL(baseURL!).hostname, path: "/api/v1/auth", httpOnly: true, secure: true, sameSite: "Strict" }]);
  for (const percorso of RISERVATE) await controlla(page, percorso);

  // La cartolina da regalare si apre con un tocco: la pagina da sola non la mostra (FR-CAT-03).
  await controlla(page, `/donazioni/${dati.donazioneConCartolina}`);
  await page.getByText("Prepara la cartolina", { exact: true }).click();
  await expect(page.locator(".cartolina ion-button"), "la cartolina è pronta da scaricare").not.toHaveAttribute("aria-disabled", "true");
  await expect(page.locator(".cartolina canvas")).toBeVisible();
  await verifica(page, "cartolina aperta");
});
