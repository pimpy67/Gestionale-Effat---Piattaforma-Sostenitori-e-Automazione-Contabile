import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import type { ReactNode } from "react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { api } from "../../../servizi/api";
import SchedaAiuto from "../../donazioni/SchedaAiuto";
import Interventi from "./Interventi";
import SchedaIntervento from "./SchedaIntervento";

let ruoli = ["amministratore"];
vi.mock("../../../sessione/ContestoSessione", () => ({ useSessione: () => ({ stato: { fase: "autenticato", profilo: { ruoli } } }) }));
vi.mock("../../../componenti/PaginaGestione", () => ({ PaginaGestione: ({ children }: { children: ReactNode }) => <>{children}</> }));
vi.mock("@ionic/react", async (originale) => ({
  ...(await originale<object>()),
  useIonViewWillEnter: vi.fn(),
  IonButton: ({ children, ...r }: { children: ReactNode; disabled?: boolean; onClick?: () => void; type?: "submit" }) => (
    <button type={r.type ?? "button"} disabled={r.disabled} onClick={r.onClick}>
      {children}
    </button>
  ),
}));
vi.mock("../../../servizi/api", () => ({ api: { GET: vi.fn(), POST: vi.fn(), PATCH: vi.fn(), DELETE: vi.fn() } }));

const foto = { id: "f1", tipo: "foto", nascosto: false, testo: "Eccola!", creatoIl: "2026-12-20T10:00:00Z" };
const consegna = { id: "p1", nome: "Foto della consegna", completataIl: null as string | null, file: [] as (typeof foto)[] };
const fattura = { ...consegna, id: "p2", nome: "Fattura" };
const intervento = { id: "i1", categoria: "Carrozzina", titolo: "Una carrozzina", codiceRichiesta: "RIC-0007", beneficiario: "Joseph (BAM-0003)", villaggio: "Ayago", stato: "pagato", dal: "2026-12-01T10:00:00Z", rendicontatoIl: null as string | null, proveMancanti: ["Foto della consegna", "Fattura"], consensoFoto: true, prove: [consegna, fattura] };
const conFoto = { ...intervento, stato: "in_corso", proveMancanti: ["Fattura"], prove: [{ ...consegna, completataIl: foto.creatoIl, file: [foto] }, fattura] };
const risposta = (status: number, corpo: object) => ({ ...(status < 300 ? { data: corpo } : { error: corpo }), response: new Response(null, { status }) }) as never;
const clic = (nome: string) => fireEvent.click(screen.getByRole("button", { name: nome }));

let scheda: object = intervento;
beforeEach(() => {
  vi.clearAllMocks();
  ruoli = ["amministratore"];
  scheda = intervento;
  vi.mocked(api.GET).mockImplementation(((rotta: string) =>
    Promise.resolve(rotta.includes("/media/") ? risposta(200, { url: "/foto-firmata", scadeAlle: "2099-01-01T00:00:00Z" }) : risposta(200, rotta.endsWith("{id}") ? scheda : { items: [intervento], page: 1, pageSize: 20, totalItems: 1 }))) as never);
});
afterEach(cleanup);
const mostra = (percorso: string) =>
  render(
    <MemoryRouter initialEntries={[percorso]}>
      <Routes>
        <Route path="/interventi" element={<Interventi />} />
        <Route path="/interventi/:id" element={<SchedaIntervento />} />
        <Route path="/aiuti/:id" element={<SchedaAiuto />} />
      </Routes>
    </MemoryRouter>,
  );

describe("interventi e prove (VOL-01, FR-INT-03)", () => {
  it("l'elenco dice che cosa manca e filtra quelli rendicontati", async () => {
    mostra("/interventi");
    expect(await screen.findByText("Mancano: Foto della consegna, Fattura")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Una carrozzina" })).toHaveAttribute("href", "/amministrazione/interventi/i1");
    fireEvent.change(screen.getByLabelText("Mostra"), { target: { value: "rendicontati" } });
    await waitFor(() => expect(api.GET).toHaveBeenLastCalledWith("/api/v1/interventi", { params: { query: { mostra: "rendicontati", page: 1 } } }));
  });

  it("carica più file; quelli non riusciti si riprovano da soli (NFR-19)", async () => {
    mostra("/interventi/i1");
    const voce = within(await screen.findByRole("region", { name: "Foto della consegna" }));
    const [a, b] = [new File(["a"], "a.png"), new File(["b"], "b.txt")];
    fireEvent.change(voce.getByLabelText("Foto o PDF per: Foto della consegna"), { target: { files: [a, b] } });
    vi.mocked(api.POST).mockResolvedValueOnce(risposta(201, conFoto)).mockResolvedValueOnce(risposta(400, { detail: "La prova deve essere una foto." }));
    fireEvent.click(voce.getByRole("button", { name: "Carica" }));
    expect(await voce.findByText(/^Non caricati: b\.txt\./)).toBeInTheDocument();
    expect(voce.getByText("1 file caricato.")).toBeInTheDocument();
    vi.mocked(api.POST).mockResolvedValueOnce(risposta(201, conFoto));
    fireEvent.click(voce.getByRole("button", { name: "Riprova" }));
    await waitFor(() => expect(api.POST).toHaveBeenCalledTimes(3));
    const inviato = vi.mocked(api.POST).mock.calls[2]![1] as unknown as { body: FormData };
    expect((inviato.body.get("file") as File).name).toBe("b.txt");
  });

  it("l'amministratore elimina una prova solo dopo la conferma", async () => {
    scheda = conFoto;
    mostra("/interventi/i1");
    expect(await screen.findByRole("img")).toBeInTheDocument();
    clic("Elimina");
    expect(api.DELETE).not.toHaveBeenCalled();
    vi.mocked(api.DELETE).mockResolvedValueOnce(risposta(200, intervento));
    clic("Sì, elimina per sempre");
    await waitFor(() => expect(screen.queryByRole("img")).not.toBeInTheDocument());
  });

  it("il volontario riapre solo le foto che ha caricato lui, senza poterle togliere (FR-FOTO-01)", async () => {
    ruoli = ["volontario"];
    const [diAltri, documento] = [{ ...foto, id: "f2" }, { ...foto, id: "d1", tipo: "documento" }];
    scheda = { ...conFoto, prove: [{ ...conFoto.prove[0], file: [foto, diAltri, documento] }, fattura] };
    const chiesti: string[] = [];
    const altre = vi.mocked(api.GET).getMockImplementation() as unknown as (rotta: string) => Promise<never>;
    vi.mocked(api.GET).mockImplementation(((rotta: string, opzioni: { params: { path: { id: string } } }) => {
      if (!rotta.includes("/media/")) return altre(rotta);
      chiesti.push(opzioni.params.path.id);
      return Promise.resolve(opzioni.params.path.id === "f1" ? risposta(200, { url: "/foto-firmata", scadeAlle: "2099-01-01T00:00:00Z" }) : risposta(404, {}));
    }) as never);
    mostra("/interventi/i1");
    expect(await screen.findAllByRole("link", { name: "Apri la foto" })).toHaveLength(1);
    expect(chiesti).not.toContain("d1");
    for (const nome of ["Elimina", "Nascondi"]) expect(screen.queryByRole("button", { name: nome })).not.toBeInTheDocument();
  });
});

describe("il mio aiuto (SOS-07)", () => {
  it("chi ha donato vede le foto con le parole della referente, e che cosa si aspetta ancora", async () => {
    scheda = { ...conFoto, nomeBambino: "Joseph" };
    mostra("/aiuti/i1");
    expect(await screen.findByRole("img")).toHaveAttribute("src", "/foto-firmata");
    expect(screen.getByText("Eccola!")).toBeInTheDocument();
    expect(within(screen.getByRole("region", { name: "Fattura" })).getByText("Ancora in attesa.")).toBeInTheDocument();
  });

  it("senza il consenso della famiglia vede solo stato e date (AC-03)", async () => {
    scheda = { ...conFoto, stato: "rendicontato", consensoFoto: false, prove: [{ ...consegna, completataIl: foto.creatoIl }] };
    mostra("/aiuti/i1");
    expect(await screen.findByText("L'aiuto è arrivato. Grazie!")).toBeInTheDocument();
    expect(screen.getByText(/^Arrivata il/)).toBeInTheDocument();
    expect(screen.getByText(/^La famiglia non ha dato il consenso/)).toBeInTheDocument();
  });
});
