import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import type { ReactNode } from "react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { api } from "../../../servizi/api";
import Consegna from "./Consegna";
import CoseDaFare from "./CoseDaFare";
import SchedaIntervento from "./SchedaIntervento";

let profilo: { ruoli: string[]; permessi: string[] };
vi.mock("../../../sessione/ContestoSessione", () => ({ useSessione: () => ({ stato: { fase: "autenticato", profilo } }) }));
vi.mock("../../../componenti/PaginaGestione", () => ({ PaginaGestione: ({ children }: { children: ReactNode }) => <>{children}</> }));
vi.mock("../../../componenti/CampoTesto", () => ({
  CampoTesto: ({ etichetta, valore, cambia }: { etichetta: string; valore: string; cambia: (v: string) => void }) => <input aria-label={etichetta} value={valore} onChange={(e) => cambia(e.target.value)} />,
}));
vi.mock("@ionic/react", async (originale) => ({
  ...(await originale<object>()),
  useIonViewWillEnter: vi.fn(),
  IonButton: ({ children, ...r }: { children: ReactNode; disabled?: boolean; onClick?: () => void; type?: "submit"; "aria-label"?: string }) => (
    <button type={r.type ?? "button"} disabled={r.disabled} onClick={r.onClick} aria-label={r["aria-label"]}>
      {children}
    </button>
  ),
}));
vi.mock("../../../servizi/api", () => ({ api: { GET: vi.fn(), POST: vi.fn(), PATCH: vi.fn(), DELETE: vi.fn() } }));

const risposta = (status: number, corpo?: object) => ({ ...(status < 300 ? { data: corpo } : { error: corpo }), response: new Response(null, { status }) }) as never;
const clic = (nome: string) => fireEvent.click(screen.getByRole("button", { name: nome }));
const cosa = { tipo: "prove", id: "i1", titolo: "Una carrozzina", beneficiario: "Joseph (BAM-0003)", villaggio: "Ayago", dettaglio: "Foto della consegna", dal: "2026-10-01T10:00:00Z", incaricato: null as string | null, mia: false };
const scheda = { ...cosa, tipo: "scheda", id: "BAM-0009", titolo: "Grace", dettaglio: null };
const consegna = { id: "i9", consegna: true, categoria: "Materassi", titolo: null, codiceRichiesta: null, beneficiario: "FAM-0045", villaggio: "Ayago", stato: "realizzato", dal: "2026-12-20T10:00:00Z", rendicontatoIl: null, proveMancanti: ["Foto della consegna"], consensoFoto: true, prove: [{ id: "p1", nome: "Foto della consegna", completataIl: null, file: [] }] };
let cose: object[];
let inAttesa: object[];

beforeEach(() => {
  vi.clearAllMocks();
  profilo = { ruoli: ["volontario"], permessi: ["carica_prove"] };
  cose = [cosa];
  inAttesa = [{ categoriaId: "c1", nome: "Materassi", donazioni: 3, dal: "2026-12-01T10:00:00Z" }];
  const risposte: Record<string, () => object> = {
    "/api/v1/cose-da-fare": () => ({ items: cose, page: 1, pageSize: 20, totalItems: cose.length }),
    "/api/v1/cose-da-fare/volontari": () => [{ id: "u2", nome: "Ugo Rossi" }],
    "/api/v1/consegne/in-attesa": () => inAttesa,
    "/api/v1/consegne/famiglie": () => [{ codice: "FAM-0045", villaggio: "Ayago", bambini: ["Joseph"], consensoFoto: false }],
    "/api/v1/interventi/{id}": () => consegna,
  };
  vi.mocked(api.GET).mockImplementation(((rotta: string) => Promise.resolve(risposta(200, risposte[rotta]!()))) as never);
});
afterEach(cleanup);
const mostra = (percorso: string) =>
  render(
    <MemoryRouter initialEntries={[percorso]}>
      <Routes>
        <Route path="/cose" element={<CoseDaFare />} />
        <Route path="/consegna" element={<Consegna />} />
        <Route path="/amministrazione/interventi/:id" element={<SchedaIntervento />} />
        <Route path="/amministrazione/interventi" element={<p>Elenco</p>} />
      </Routes>
    </MemoryRouter>,
  );

describe("cose da fare (VOL-03)", () => {
  it("il volontario prende in carico una voce, che poi risulta sua", async () => {
    mostra("/cose");
    expect(await screen.findByText("Mancano: Foto della consegna")).toBeInTheDocument();
    expect(within(screen.getByLabelText("Mostra")).getAllByRole("option").map((o) => o.textContent)).toEqual(["Tutte", "Prove mancanti"]);
    expect(screen.queryByRole("button", { name: "Assegna" })).not.toBeInTheDocument();
    vi.mocked(api.POST).mockResolvedValueOnce(risposta(204));
    cose = [{ ...cosa, incaricato: "Vera Rossi", mia: true }];
    clic("Prendo in carico");
    expect(await screen.findByText("L'hai presa tu")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Lascia libera" })).toBeInTheDocument();
  });

  it("una voce presa da un altro mostra il nome e non si può prendere (AC-03)", async () => {
    cose = [{ ...cosa, incaricato: "Ugo Rossi" }];
    mostra("/cose");
    expect(await screen.findByText("Presa da Ugo Rossi")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /Prendo|Lascia/ })).not.toBeInTheDocument();
  });

  it("l'amministratore la riassegna", async () => {
    profilo = { ruoli: ["amministratore"], permessi: [] };
    cose = [{ ...cosa, incaricato: "Vera Rossi" }];
    mostra("/cose");
    await screen.findByText("Presa da Vera Rossi");
    clic("Assegna");
    await screen.findByRole("option", { name: "Ugo Rossi" });
    vi.mocked(api.POST).mockResolvedValueOnce(risposta(204));
    fireEvent.change(screen.getByLabelText("A chi la assegni?"), { target: { value: "u2" } });
    await waitFor(() => expect(api.POST).toHaveBeenCalledWith("/api/v1/interventi/{id}/presa-in-carico", { params: { path: { id: "i1" } }, body: { utenteId: "u2" } }));
  });

  it("filtra per tipo e villaggio, e ogni voce porta alla sua pagina (AC-05)", async () => {
    profilo.permessi = ["carica_prove", "aggiorna_schede"];
    cose = [scheda];
    mostra("/cose");
    expect(await screen.findByRole("link", { name: "Grace" })).toHaveAttribute("href", "/amministrazione/bambini/BAM-0009");
    expect(screen.queryByRole("button", { name: "Prendo in carico" })).not.toBeInTheDocument();
    fireEvent.change(screen.getByLabelText("Mostra"), { target: { value: "scheda" } });
    await waitFor(() => expect(api.GET).toHaveBeenLastCalledWith("/api/v1/cose-da-fare", { params: { query: { page: 1, tipo: "scheda" } } }));
  });

  it("senza azioni abilitate spiega che cosa fare", () => {
    profilo.permessi = [];
    mostra("/cose");
    expect(screen.getByText(/^Non hai ancora azioni abilitate/)).toBeInTheDocument();
  });
});

describe("consegna di una voce fissa (VOL-01 AC-04)", () => {
  it("che cosa, a chi, poi le foto; avvisa se manca il consenso", async () => {
    mostra("/consegna");
    expect(await screen.findByText(/^3 donazioni in attesa/)).toBeInTheDocument();
    clic("Scegli Materassi");
    fireEvent.click(screen.getByRole("button", { name: "Cerca" })); // campo vuoto: non chiede niente
    expect(vi.mocked(api.GET).mock.calls.some((c) => (c as unknown[])[0] === "/api/v1/consegne/famiglie")).toBe(false);
    fireEvent.change(screen.getByLabelText("Codice, villaggio o nome di un bambino"), { target: { value: "Ayago" } });
    clic("Cerca");
    fireEvent.click(await screen.findByRole("button", { name: "Scegli FAM-0045" }));
    expect(screen.getByText(/^La famiglia non ha dato il consenso/)).toBeInTheDocument();
    vi.mocked(api.POST).mockResolvedValueOnce(risposta(201, consegna));
    clic("Registra la consegna");
    expect(await screen.findByRole("region", { name: "Foto della consegna" })).toBeInTheDocument();
    expect(api.POST).toHaveBeenCalledWith("/api/v1/consegne", { body: { categoriaId: "c1", codiceFamiglia: "FAM-0045" } });
  });

  it("una consegna senza prove si annulla, dopo la conferma", async () => {
    mostra("/amministrazione/interventi/i9");
    fireEvent.click(await screen.findByRole("button", { name: "Annulla questa consegna" }));
    expect(api.DELETE).not.toHaveBeenCalled();
    vi.mocked(api.DELETE).mockResolvedValueOnce(risposta(204));
    clic("Sì, annulla la consegna");
    expect(await screen.findByText("Elenco")).toBeInTheDocument();
  });
});
