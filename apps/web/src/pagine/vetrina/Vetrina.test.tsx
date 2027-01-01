import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import type { ReactNode } from "react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { api } from "../../servizi/api";
import Carrello from "./Carrello";
import RichiestaInVetrina from "./RichiestaInVetrina";
import Vetrina from "./Vetrina";

vi.mock("../../componenti/PaginaGestione", () => ({ PaginaGestione: ({ children }: { children: ReactNode }) => <>{children}</> }));
vi.mock("@ionic/react", async (originale) => ({
  ...(await originale<object>()),
  useIonViewWillEnter: vi.fn(),
  IonButton: ({ children, href, routerLink, ...resto }: { children: ReactNode; href?: string; routerLink?: string; disabled?: boolean; onClick?: () => void; "aria-label"?: string; type?: "submit" }) =>
    href || routerLink ? <a href={href ?? routerLink}>{children}</a> : <button type={resto.type ?? "button"} disabled={resto.disabled} aria-label={resto["aria-label"]} onClick={resto.onClick}>{children}</button>,
}));
vi.mock("../../servizi/api", () => ({ api: { GET: vi.fn(), POST: vi.fn(), DELETE: vi.fn() } }));
const chi = vi.hoisted(() => ({ tipo: "ospite", ruoli: ["ospite"] }));
vi.mock("../../sessione/ContestoSessione", () => ({
  useSessione: () => ({ stato: { fase: "autenticato", profilo: { tipo: chi.tipo, ruoli: chi.ruoli, scadeIl: "2027-01-05T10:00:00.000Z" } } }),
}));

const grace = {
  codice: "RIC-0042", sostenuta: false, nome: "Grace", eta: 7, titolo: "La scuola di Grace", storia: "Vuole studiare.", costoCentesimi: 18000,
  categoria: { id: "c1", nome: "Adozione scolastica" }, fotoIds: ["f1", "f2"],
};
const senzaConsenso = { ...grace, codice: "RIC-0043", nome: "Joseph", eta: 1, titolo: null, storia: null, fotoIds: [] };
const famiglia = { ...senzaConsenso, codice: "RIC-0044", nome: null, eta: null, sostenuta: true };
const categorie = [
  { id: "c1", nome: "Adozione scolastica", tipo: "richiesta_personale", gruppo: null, costoListinoCentesimi: 18000, inVetrina: true },
  { id: "c2", nome: "Materassi", tipo: "voce_fissa", gruppo: null, costoListinoCentesimi: 1000, inVetrina: true },
  { id: "c3", nome: "Galline", tipo: "voce_fissa", gruppo: "Animali", costoListinoCentesimi: 1500, inVetrina: true },
  { id: "c4", nome: "Opere della casa famiglia", tipo: "voce_fissa", gruppo: null, costoListinoCentesimi: null, inVetrina: true },
];
const scuola = { id: "c1", nome: "Adozione scolastica" };
const voceGrace = { voce: "RIC-0042", disponibile: true, categoria: scuola, richiesta: { codice: "RIC-0042", sostenuta: false, nome: "Grace", eta: 7, titolo: "La scuola di Grace" }, importoCentesimi: 18000 };
const voceSostenuta = { ...voceGrace, voce: "RIC-0043", disponibile: false, richiesta: { ...voceGrace.richiesta, codice: "RIC-0043", sostenuta: true, titolo: "La scuola di Joseph" } };
const voceMaterassi = { voce: "c2", disponibile: true, categoria: { id: "c2", nome: "Materassi" }, richiesta: null, importoCentesimi: null };
const salvati = { carrello: [] as object[], preferiti: [] as object[] };
const ok = (data: unknown) => ({ data, response: new Response(null, { status: 200 }) }) as never;

function mostra(percorso: string, richiesta: object = grace) {
  vi.mocked(api.GET).mockImplementation(((rotta: string) =>
    Promise.resolve(
      ok(
        rotta === "/api/v1/categorie" ? categorie
        : rotta === "/api/v1/media/{id}" ? { url: "https://file.invalid/foto.jpg", scadeAlle: "2099-01-01T00:00:00.000Z" }
        : rotta === "/api/v1/richieste/vetrina/{codice}" ? richiesta
        : rotta === "/api/v1/me/carrello" ? { voci: salvati.carrello, totaleCentesimi: 18000 }
        : rotta === "/api/v1/me/preferiti" ? salvati.preferiti
        : rotta === "/api/v1/notizie" ? []
        : { items: [grace, senzaConsenso, famiglia], page: 1, pageSize: 20, totalItems: 3 },
      ),
    )) as never);
  render(
    <MemoryRouter initialEntries={[percorso]}>
      <Routes>
        <Route path="/vetrina" element={<Vetrina />} />
        <Route path="/carrello" element={<Carrello />} />
        <Route path="/vetrina/:codice" element={<RichiestaInVetrina />} />
      </Routes>
    </MemoryRouter>,
  );
}

describe("vetrina (SOS-03)", () => {
  beforeEach(() => {
    chi.tipo = "ospite";
    chi.ruoli = ["ospite"];
    Object.assign(salvati, { carrello: [], preferiti: [] });
    vi.mocked(api.POST).mockResolvedValue(ok(undefined));
    vi.mocked(api.DELETE).mockResolvedValue(ok(undefined));
  });
  afterEach(() => {
    cleanup();
    vi.clearAllMocks();
  });

  it("mostra le richieste, con Sostenuto al posto del costo e senza titolo dove manca il consenso", async () => {
    mostra("/vetrina");
    const schede = within(await screen.findByRole("list", { name: "Richieste di sostegno" })).getAllByRole("listitem");
    expect(schede[0]).toHaveTextContent(/La scuola di Grace.*Grace, 7 anni.*180,00/);
    expect(schede[1]).toHaveTextContent(/Un aiuto per Joseph.*Joseph, 1 anno/);
    expect(schede[1]!.querySelector(".senza-foto")).not.toBeNull();
    expect(schede[2]).toHaveTextContent(/Un aiuto per una famiglia.*Sostenuto ✓/);
    expect(schede[2]).not.toHaveTextContent("180,00");
    expect(screen.getByRole("link", { name: /Adotta un giorno/ })).toHaveAttribute("href", "https://calendario.effataitalia.it");
  });

  it("filtra per tipo e costo; le voci fisse non sono un tipo di richiesta", async () => {
    mostra("/vetrina");
    await screen.findByRole("option", { name: "Adozione scolastica" });
    expect(screen.queryByRole("option", { name: "Materassi" })).not.toBeInTheDocument();
    fireEvent.change(screen.getByLabelText("Tipo di sostegno"), { target: { value: "c1" } });
    fireEvent.change(screen.getByLabelText("Costo"), { target: { value: "200" } });
    await vi.waitFor(() => expect(api.GET).toHaveBeenCalledWith("/api/v1/richieste/vetrina", { params: { query: { categoriaId: "c1", costoMax: 200, page: 1 } } }));
  });

  it("la richiesta si condivide su WhatsApp senza il nome del bambino, e la foto non si salva", async () => {
    mostra("/vetrina/RIC-0042");
    const href = (await screen.findByRole("link", { name: "Condividi su WhatsApp" })).getAttribute("href")!;
    expect(decodeURIComponent(href)).toContain("/vetrina/RIC-0042");
    expect(href).not.toContain("Grace");
    const foto = await screen.findByRole("img", { name: "Foto 1" });
    expect(fireEvent.contextMenu(foto)).toBe(false); // il menu "Salva immagine" non si apre
    expect(foto).toHaveAttribute("draggable", "false");
  });

  it("invita a registrarsi solo l'ospite (AC-09)", async () => {
    mostra("/vetrina/RIC-0042");
    expect(await screen.findByRole("link", { name: "Registrati per donare" })).toHaveAttribute("href", "/registrazione?richiesta=RIC-0042");
    cleanup();
    chi.tipo = "utente";
    mostra("/vetrina/RIC-0042");
    await screen.findByText("Vuole studiare.");
    expect(screen.queryByText("Registrati per donare")).not.toBeInTheDocument();
  });

  it("voci fisse: \"quanti\" calcola l'importo, e senza listino l'importo è libero (AC-08)", async () => {
    mostra("/vetrina");
    const galline = within(await screen.findByRole("form", { name: "Galline" }));
    expect(screen.getByRole("heading", { name: "Animali" })).toBeInTheDocument();
    fireEvent.change(galline.getByLabelText("Quanti"), { target: { value: "3" } });
    fireEvent.submit(screen.getByRole("form", { name: "Galline" }));
    expect(screen.getByRole("form", { name: "Galline" })).toHaveTextContent(/totale 45,00/);
    await vi.waitFor(() => expect(api.POST).toHaveBeenCalledWith("/api/v1/me/carrello", { body: { voce: "c3", importoCentesimi: 4500 } }));

    const opere = within(screen.getByRole("form", { name: "Opere della casa famiglia" }));
    expect(opere.getByRole("button")).toBeDisabled();
    fireEvent.change(opere.getByLabelText("Importo in euro"), { target: { value: "25,50" } });
    fireEvent.submit(screen.getByRole("form", { name: "Opere della casa famiglia" }));
    await vi.waitFor(() => expect(api.POST).toHaveBeenCalledWith("/api/v1/me/carrello", { body: { voce: "c4", importoCentesimi: 2550 } }));
  });

  it("un aiuto in evidenza sta in cima, una volta sola, con foto e frase (FR-CAT-02)", async () => {
    categorie.push({ id: "c5", nome: "Caprette", tipo: "voce_fissa", gruppo: null, costoListinoCentesimi: 5000, inVetrina: true, inEvidenza: true, frase: "Latte ogni giorno.", fotoId: "f9" } as never);
    try {
      mostra("/vetrina");
      const evidenza = await screen.findByRole("region", { name: "In evidenza" });
      expect(evidenza).toHaveTextContent(/Caprette.*Latte ogni giorno/);
      await vi.waitFor(() => expect(evidenza.querySelector("img")).toHaveAttribute("src", "https://file.invalid/foto.jpg"));
      expect(screen.getAllByRole("form", { name: "Caprette" })).toHaveLength(1);
      expect(evidenza.compareDocumentPosition(screen.getByLabelText("Costo")) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    } finally {
      categorie.pop();
    }
  });

  it("mette la richiesta nel carrello e lo dice", async () => {
    mostra("/vetrina/RIC-0042");
    const metti = await screen.findByRole("button", { name: "Metti nel carrello" });
    salvati.carrello = [voceGrace];
    fireEvent.click(metti);
    expect(await screen.findByText(/È nel tuo carrello/)).toBeInTheDocument();
    expect(api.POST).toHaveBeenCalledWith("/api/v1/me/carrello", { body: { voce: "RIC-0042", importoCentesimi: undefined } });
  });

  it("nel carrello una richiesta sostenuta da altri propone quelle simili (AC-05)", async () => {
    Object.assign(salvati, { carrello: [voceGrace, voceSostenuta], preferiti: [voceMaterassi] });
    mostra("/carrello");
    const righe = within(await screen.findByRole("list", { name: "Il tuo carrello" })).getAllByRole("listitem");
    expect(righe[0]).toHaveTextContent(/La scuola di Grace.*180,00/);
    expect(righe[1]).toHaveTextContent(/La scuola di Joseph.*Sostenuto ✓/);
    expect(righe[1]).not.toHaveTextContent("180,00");
    expect(within(righe[1]!).getByRole("link", { name: "Vedi richieste simili" })).toHaveAttribute("href", "/vetrina?categoria=c1");
    expect(screen.getByText(/Totale: 180,00/)).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Togli: Materassi" }));
    await vi.waitFor(() => expect(api.DELETE).toHaveBeenCalledWith("/api/v1/me/preferiti/{voce}", { params: { path: { voce: "c2" } } }));
  });

  it("\"richieste simili\" apre la vetrina con la categoria già scelta", async () => {
    mostra("/vetrina?categoria=c1");
    await vi.waitFor(() => expect(api.GET).toHaveBeenCalledWith("/api/v1/richieste/vetrina", { params: { query: { categoriaId: "c1", costoMax: undefined, page: 1 } } }));
  });

  it("il solo volontario guarda la vetrina ma non ha il carrello (cap. 13.2)", async () => {
    Object.assign(chi, { tipo: "utente", ruoli: ["volontario"] });
    mostra("/vetrina/RIC-0042");
    await screen.findByText("Vuole studiare.");
    expect(screen.queryByRole("button", { name: "Metti nel carrello" })).not.toBeInTheDocument();
    expect(api.GET).not.toHaveBeenCalledWith("/api/v1/me/carrello");
  });
});
