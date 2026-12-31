import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import type { ReactNode } from "react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { api } from "../../../servizi/api";
import Richieste from "./Richieste";
import SchedaRichiesta from "./SchedaRichiesta";

vi.mock("../../../componenti/PaginaGestione", () => ({
  PaginaGestione: ({ children }: { children: ReactNode }) => <>{children}</>,
}));
// I campi di Ionic non funzionano in jsdom: qui basta un campo normale con la stessa etichetta.
vi.mock("../../../componenti/CampoTesto", () => ({
  CampoTesto: ({ etichetta, valore, cambia, errore }: { etichetta: string; valore: string; cambia: (v: string) => void; errore?: string }) => (
    <div>
      <label>
        {etichetta}
        <input value={valore} onChange={(e) => cambia(e.target.value)} />
      </label>
      {errore && <span>{errore}</span>}
    </div>
  ),
}));
// Le finestre di conferma di Ionic non si aprono in jsdom: qui i loro pulsanti sono normali.
vi.mock("@ionic/react", async (originale) => ({
  ...(await originale<object>()),
  useIonViewWillEnter: vi.fn(),
  IonAlert: ({ isOpen, buttons }: { isOpen: boolean; buttons: { text: string; handler?: () => void }[] }) =>
    isOpen ? <>{buttons.map((b) => <button key={b.text} onClick={b.handler}>{`conferma: ${b.text}`}</button>)}</> : null,
}));
vi.mock("../../../servizi/api", () => ({ api: { GET: vi.fn(), POST: vi.fn(), PATCH: vi.fn(), DELETE: vi.fn() } }));

const chi = vi.hoisted(() => ({ ruoli: ["amministratore"] }));
vi.mock("../../../sessione/ContestoSessione", () => ({
  useSessione: () => ({ stato: { fase: "autenticato", profilo: { ruoli: chi.ruoli, permessi: ["prepara_richieste"] } } }),
}));

const categoria = { gruppo: null, capitoloId: "cap1", vociChecklist: [], tipo: "richiesta_personale", inVetrina: true };
const categorie = [
  { ...categoria, id: "c1", nome: "Adozione scolastica", costoListinoCentesimi: 18000 },
  { ...categoria, id: "c2", nome: "Carrozzina", costoListinoCentesimi: 25000 },
  { ...categoria, id: "c3", nome: "Materassi", tipo: "voce_fissa", costoListinoCentesimi: 1000 },
  { ...categoria, id: "c4", nome: "Vecchia", inVetrina: false, costoListinoCentesimi: 1000 },
];
const joseph = { tipo: "bambino", id: "b1", codice: "BAM-0002", nome: "Joseph", villaggio: "Lira", dataNascita: "2016-03-14" };
const bozza = {
  id: "r1", codice: null, stato: "bozza", titolo: "La scuola di Joseph", storia: "", costoCentesimi: 18000, notaRimando: null as string | null, cancellabile: true,
  categoria: { id: "c1", nome: "Adozione scolastica" }, beneficiario: joseph, famigliaId: "f1", creatoIl: "2026-12-26T10:00:00.000Z",
};
const ok = (data: unknown, status = 200) => ({ data, response: new Response(null, { status }) }) as never;

function mostra(percorso: string, richiesta: object = bozza) {
  vi.mocked(api.GET).mockImplementation(((rotta: string) =>
    Promise.resolve(
      ok(
        rotta === "/api/v1/categorie" ? categorie
        : rotta === "/api/v1/richieste/beneficiari" ? [joseph]
        : rotta === "/api/v1/richieste/{id}" ? richiesta
        : rotta === "/api/v1/richieste/{id}/foto" ? { consensoPubblicazione: true, foto: [] }
        : { items: [richiesta], page: 1, pageSize: 20, totalItems: 1 },
      ),
    )) as never);
  render(
    <MemoryRouter initialEntries={[percorso]}>
      <Routes>
        <Route path="/amministrazione/richieste" element={<Richieste />} />
        <Route path="/amministrazione/richieste/:id" element={<SchedaRichiesta />} />
      </Routes>
    </MemoryRouter>,
  );
}
const scrivi = (campo: string, value: string) => fireEvent.change(screen.getByLabelText(campo), { target: { value } });

beforeEach(() => {
  vi.resetAllMocks();
  chi.ruoli = ["amministratore"];
});
afterEach(cleanup);

describe("richieste di sostegno (AMM-01, FR-CAT-01)", () => {
  it("l'elenco mostra per chi è, il costo e lo stato", async () => {
    mostra("/amministrazione/richieste");
    const riga = within(await screen.findByRole("row", { name: /La scuola di Joseph/ }));
    expect(riga.getByRole("link")).toHaveAttribute("href", "/amministrazione/richieste/r1");
    expect(riga.getByText(/180,00\s€/)).toBeInTheDocument();
    expect(riga.getByText("Bozza")).toBeInTheDocument();
  });

  it("crea una bozza: cerca il bambino, propone il listino e solo le categorie adatte", async () => {
    mostra("/amministrazione/richieste");
    vi.mocked(api.POST).mockResolvedValue(ok(bozza, 201));
    fireEvent.click(await screen.findByText("Nuova richiesta"));
    const form = screen.getByRole("form", { name: "Nuova richiesta" });
    fireEvent.submit(form);
    expect(screen.getByText("Scegli chi riceve l'aiuto.")).toBeInTheDocument();
    expect(api.POST).not.toHaveBeenCalled();

    scrivi("Per chi è?", "joseph");
    fireEvent.click(screen.getByText("Cerca"));
    fireEvent.click(await screen.findByText("Scegli"));

    await within(form).findByRole("option", { name: "Carrozzina" });
    expect(screen.queryByRole("option", { name: "Materassi" })).not.toBeInTheDocument();
    expect(within(form).queryByRole("option", { name: "Vecchia" })).not.toBeInTheDocument();
    scrivi("Categoria", "c2");
    expect(screen.getByLabelText("Costo in euro")).toHaveValue("250,00");
    scrivi("Categoria", "c1");
    expect(screen.getByLabelText("Costo in euro")).toHaveValue("180,00");
    scrivi("Costo in euro", "200"); // scritto a mano: cambiando categoria non si perde
    scrivi("Categoria", "c2");
    expect(screen.getByLabelText("Costo in euro")).toHaveValue("200");

    scrivi("Titolo", " La scuola di Joseph ");
    fireEvent.submit(form);
    await vi.waitFor(() => expect(api.POST).toHaveBeenCalledOnce());
    expect(api.POST).toHaveBeenCalledWith("/api/v1/richieste", { body: { bambinoId: "b1", categoriaId: "c2", titolo: "La scuola di Joseph", storia: "", costoCentesimi: 20000 } });
  });

  it("si filtra per stato, tipo e periodo, e il file per Excel segue gli stessi filtri (FR-REP-01)", async () => {
    mostra("/amministrazione/richieste");
    await screen.findByRole("option", { name: "Carrozzina" });
    scrivi("Stato", "aperta");
    scrivi("Tipo di aiuto", "c2");
    scrivi("Richieste create, dal", "2026-01-01");
    scrivi("Al", "2026-06-30");
    fireEvent.submit(screen.getByRole("form", { name: "Richieste create" }));
    const filtri = { stato: "aperta", categoriaId: "c2", dal: "2026-01-01", al: "2026-06-30" };
    await vi.waitFor(() => expect(api.GET).toHaveBeenLastCalledWith("/api/v1/richieste", { params: { query: { ...filtri, page: 1 } } }));
    fireEvent.click(screen.getByText("Scarica in CSV"));
    await vi.waitFor(() => expect(api.GET).toHaveBeenLastCalledWith("/api/v1/richieste/csv", { params: { query: filtri }, parseAs: "blob" }));
    fireEvent.click(screen.getByText("Togli le date"));
    await vi.waitFor(() => expect(api.GET).toHaveBeenLastCalledWith("/api/v1/richieste", { params: { query: { stato: "aperta", categoriaId: "c2", page: 1 } } }));
  });

  it("il volontario filtra, ma non scarica il file", async () => {
    chi.ruoli = ["volontario"];
    mostra("/amministrazione/richieste");
    expect(await screen.findByLabelText("Richieste create, dal")).toBeInTheDocument();
    expect(screen.queryByText("Scarica in CSV")).not.toBeInTheDocument();
  });

  it("corregge la bozza", async () => {
    mostra("/amministrazione/richieste/r1");
    vi.mocked(api.PATCH).mockResolvedValue(ok({ ...bozza, storia: "Vuole studiare." }));
    await screen.findByRole("option", { name: "Adozione scolastica" });
    scrivi("Storia", "Vuole studiare.");
    fireEvent.submit(screen.getByRole("form", { name: "Richiesta di sostegno" }));
    expect(await screen.findByText("Modifiche salvate.")).toBeInTheDocument();
    expect(api.PATCH).toHaveBeenCalledWith("/api/v1/richieste/{id}", {
      params: { path: { id: "r1" } },
      body: { categoriaId: "c1", titolo: "La scuola di Joseph", storia: "Vuole studiare.", costoCentesimi: 18000 },
    });
  });

  it("approva solo dopo la conferma, e non con modifiche da salvare", async () => {
    mostra("/amministrazione/richieste/r1");
    vi.mocked(api.POST).mockResolvedValue(ok({ ...bozza, stato: "aperta", codice: "RIC-0042", cancellabile: false }));
    await screen.findByRole("option", { name: "Adozione scolastica" });
    scrivi("Storia", "Vuole studiare.");
    expect(await screen.findAllByText(/Hai modifiche non salvate/)).toHaveLength(2);
    scrivi("Storia", "");
    expect(await screen.findAllByText(/Servono la storia/)).toHaveLength(2);
    const pulsanti = screen.getAllByText("Approva la richiesta");
    expect(pulsanti).toHaveLength(2); // in cima e in fondo alla pagina
    fireEvent.click(pulsanti[0]!);
    expect(api.POST).not.toHaveBeenCalled();
    fireEvent.click(await screen.findByText("conferma: Approva la richiesta"));
    expect(await screen.findByText("Richiesta approvata con il codice RIC-0042.")).toBeInTheDocument();
    expect(api.POST).toHaveBeenCalledWith("/api/v1/richieste/{id}/approvazione", { params: { path: { id: "r1" } } });
    expect(screen.queryByText("Approva la richiesta")).not.toBeInTheDocument();
    expect(screen.queryByText("Cancella la bozza")).not.toBeInTheDocument();
    expect(screen.getByLabelText("Costo in euro")).toBeInTheDocument(); // aperta: il costo si cambia ancora
  });

  it("se l'approvazione non riesce, l'errore si legge una volta, vicino al pulsante usato", async () => {
    mostra("/amministrazione/richieste/r1");
    vi.mocked(api.POST).mockResolvedValue({ error: { messaggio: "Manca il modulo di consenso." }, response: new Response(null, { status: 422 }) } as never);
    fireEvent.click((await screen.findAllByText("Approva la richiesta"))[0]!);
    fireEvent.click(await screen.findByText("conferma: Approva la richiesta"));
    expect(await screen.findAllByRole("alert")).toHaveLength(1);
  });

  it("dopo il primo pagamento si correggono i testi, non il costo e la categoria", async () => {
    mostra("/amministrazione/richieste/r1", { ...bozza, stato: "sostenuta", codice: "RIC-0042", storia: "Vuole studiare." });
    expect(await screen.findByText(/costo e categoria non si cambiano più/)).toBeInTheDocument();
    expect(screen.queryByLabelText("Costo in euro")).not.toBeInTheDocument();
    expect(screen.getByLabelText("Categoria")).toBeDisabled();
    vi.mocked(api.PATCH).mockResolvedValue(ok({ ...bozza, stato: "sostenuta", titolo: "Joseph a scuola" }));
    await screen.findByRole("option", { name: "Adozione scolastica" });
    scrivi("Titolo", "Joseph a scuola");
    fireEvent.submit(screen.getByRole("form", { name: "Richiesta di sostegno" }));
    expect(await screen.findByText("Modifiche salvate.")).toBeInTheDocument();
  });

  it("il volontario corregge la bozza, ma non approva e non apre la scheda della famiglia; cancella solo le sue", async () => {
    chi.ruoli = ["volontario"];
    mostra("/amministrazione/richieste/r1");
    expect(await screen.findByRole("form")).toBeInTheDocument();
    expect(screen.queryByText("Approva la richiesta")).not.toBeInTheDocument();
    expect(screen.getByText("Cancella la bozza")).toBeInTheDocument();
    expect(screen.queryByRole("link")).not.toBeInTheDocument();
    cleanup();
    mostra("/amministrazione/richieste/r1", { ...bozza, cancellabile: false });
    expect(await screen.findByRole("form")).toBeInTheDocument();
    expect(screen.queryByText("Cancella la bozza")).not.toBeInTheDocument();
  });

  it("l'amministratore rimanda la bozza con una nota", async () => {
    mostra("/amministrazione/richieste/r1");
    vi.mocked(api.POST).mockResolvedValue(ok({ ...bozza, notaRimando: "Aggiungi la scuola." }));
    await screen.findByRole("form", { name: "Rimanda al volontario" });
    scrivi("Che cosa va corretto?", " Aggiungi la scuola. ");
    fireEvent.submit(screen.getByRole("form", { name: "Rimanda al volontario" }));
    expect(await screen.findByText("Togli la nota")).toBeInTheDocument(); // il modulo ha lasciato il posto alla nota
    expect(screen.getByText("Aggiungi la scuola.")).toBeInTheDocument();
    expect(api.POST).toHaveBeenCalledWith("/api/v1/richieste/{id}/rimando", { params: { path: { id: "r1" } }, body: { nota: "Aggiungi la scuola." } });
  });

  it("il volontario legge la nota e segna la bozza come corretta", async () => {
    chi.ruoli = ["volontario"];
    mostra("/amministrazione/richieste/r1", { ...bozza, notaRimando: "Aggiungi la scuola." });
    vi.mocked(api.DELETE).mockResolvedValue(ok(bozza));
    expect(await screen.findByText("Aggiungi la scuola.")).toBeInTheDocument();
    fireEvent.click(screen.getByText("Ho corretto: rimanda all'amministratore"));
    await vi.waitFor(() => expect(screen.queryByText("Aggiungi la scuola.")).not.toBeInTheDocument());
    expect(api.DELETE).toHaveBeenCalledWith("/api/v1/richieste/{id}/rimando", { params: { path: { id: "r1" } } });
  });

  it("il volontario legge soltanto una richiesta approvata; di una famiglia vede il codice", async () => {
    chi.ruoli = ["volontario"];
    mostra("/amministrazione/richieste/r1", { ...bozza, stato: "aperta", codice: "RIC-0042", beneficiario: { tipo: "famiglia", id: "f1", codice: "FAM-0045", nome: null } });
    expect(await screen.findByText(/solo l'amministratore/)).toBeInTheDocument();
    expect(screen.getByText("Famiglia FAM-0045")).toBeInTheDocument();
    expect(screen.queryByRole("form")).not.toBeInTheDocument();
  });

  it("una richiesta chiusa si legge soltanto", async () => {
    mostra("/amministrazione/richieste/r1", { ...bozza, stato: "chiusa", codice: "RIC-0042" });
    expect(await screen.findByText("RIC-0042")).toBeInTheDocument();
    expect(screen.queryByRole("form")).not.toBeInTheDocument();
    expect(screen.queryByText("Cancella la bozza")).not.toBeInTheDocument();
  });
});
