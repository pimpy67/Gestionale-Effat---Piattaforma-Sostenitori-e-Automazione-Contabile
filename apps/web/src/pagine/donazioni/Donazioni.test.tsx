import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import type { ReactNode } from "react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { api } from "../../servizi/api";
import { vaiA } from "../../servizi/vai";
import Adozioni from "../amministrazione/donazioni/Adozioni";
import DonazioniAmministratore from "../amministrazione/donazioni/Donazioni";
import { RichiamoCarrello } from "../vetrina/RichiamoCarrello";
import Crediti from "./Crediti";
import Dona from "./Dona";
import Donazioni from "./Donazioni";
import Pagamento from "./Pagamento";
import SchedaDonazione from "./SchedaDonazione";
import SchedaSostegno from "./SchedaSostegno";
import { Sostegni } from "./Sostegni";

vi.mock("../../componenti/PaginaGestione", () => ({ PaginaGestione: ({ children }: { children: ReactNode }) => <>{children}</> }));
vi.mock("../../servizi/useLinkFoto", () => ({ useLinkFoto: (ids: string[]) => Object.fromEntries(ids.map((id) => [id, `https://file.invalid/${id}`])) }));
vi.mock("@ionic/react", async (originale) => ({
  ...(await originale<object>()),
  useIonViewWillEnter: vi.fn(),
  IonButton: ({ children, routerLink, ...r }: { children: ReactNode; routerLink?: string; disabled?: boolean; onClick?: () => void; "aria-label"?: string; type?: "submit" }) =>
    routerLink ? <a href={routerLink}>{children}</a> : <button type={r.type ?? "button"} disabled={r.disabled} aria-label={r["aria-label"]} onClick={r.onClick}>{children}</button>,
  IonInput: ({ label, helperText, value, onIonInput }: { label: string; helperText?: string; value: string; onIonInput: (e: unknown) => void }) => (
    <label>
      {label}
      <input value={value} onChange={(e) => onIonInput({ detail: { value: e.target.value } })} />
      {helperText}
    </label>
  ),
  IonCheckbox: ({ children, checked, onIonChange }: { children: ReactNode; checked: boolean; onIonChange: (e: unknown) => void }) => (
    <label>
      <input type="checkbox" checked={checked} onChange={(e) => onIonChange({ detail: { checked: e.target.checked } })} />
      {children}
    </label>
  ),
}));
vi.mock("../../servizi/api", () => ({ api: { GET: vi.fn(), POST: vi.fn(), PATCH: vi.fn(), DELETE: vi.fn() } }));
vi.mock("../../servizi/vai", () => ({ vaiA: vi.fn() }));
const aggiornaProfilo = vi.hoisted(() => vi.fn());
vi.mock("../../sessione/ContestoSessione", () => ({ useSessione: () => ({ stato: { fase: "autenticato", profilo: { ruoli: ["simpatizzante"] } }, aggiornaProfilo }) }));

const ok = (data: unknown) => ({ data, response: new Response(null, { status: 200 }) }) as never;
const richiesta = { codice: "RIC-0042", sostenuta: false, nome: "Grace", eta: 7, titolo: "La scuola di Grace" };
const impegno = {
  id: "d1", stato: "impegno", metodo: "bonifico", importoCentesimi: 18000, data: "2027-01-10T10:00:00.000Z", decadeIl: "2027-02-09T10:00:00.000Z", causale: "Erogazione liberale - ADOZIONE BAM-0123",
  quote: [{ nome: "Adozione di Grace", importoCentesimi: 18000, statoAiuto: null, cartolina: null }], crediti: [], motivoAnnullamento: null, conQuietanza: false, conto: { iban: "IT00X", intestatario: "Effatà Italia ODV" },
};
const registrata = { ...impegno, stato: "dichiarata", decadeIl: null, causale: null, crediti: [{ id: "c1", categoria: "Adozione", importoCentesimi: 18000, scadeIl: "2027-02-10T10:00:00.000Z", stato: "attivo" }, { id: "c2", categoria: "Carrozzina", importoCentesimi: 12000, scadeIl: "2027-02-10T10:00:00.000Z", stato: "attivo" }] };
const adozione = {
  id: "a1", stato: "attiva", inizio: "2026-03-01", fine: null, codiceBambino: "BAM-0123", nomeBambino: "Grace", importoAnnualeCentesimi: 18000, annualita: [{ anno: 2026, importoCentesimi: 18000, stato: "pagata" }, { anno: 2027, importoCentesimi: 18000, stato: "non_rinnovata" }],
  eta: 8, distretto: "Lira", compleanno: "05-09", scuola: "Lira Primary", classe: "P3", annoDaRinnovare: 2027, consensoFoto: false, sostenitore: "Anna Rossi", email: "anna@esempio.invalid", motivoChiusura: null,
};
const pagina = (items: object[]) => ({ items, page: 1, pageSize: 20, totalItems: items.length });
let risposte: Record<string, unknown>;

function mostra(percorso: string) {
  vi.mocked(api.GET).mockImplementation(((rotta: string, opzioni?: { params?: { query?: { tipo?: string; page?: number } } }) => Promise.resolve(ok(risposte[`${rotta}?${opzioni?.params?.query?.tipo}&${opzioni?.params?.query?.page}`] ?? risposte[`${rotta}?${opzioni?.params?.query?.tipo}`] ?? risposte[rotta]))) as never);
  render(
    <MemoryRouter initialEntries={[percorso]}>
      <Routes>
        <Route path="/dona" element={<Dona />} />
        <Route path="/pagamento" element={<Pagamento />} />
        <Route path="/donazioni" element={<Donazioni />} />
        <Route path="/donazioni/:id" element={<SchedaDonazione />} />
        <Route path="/crediti" element={<Crediti />} />
        <Route path="/area" element={<Sostegni />} />
        <Route path="/richiamo" element={<RichiamoCarrello />} />
        <Route path="/sostegni/:codice" element={<SchedaSostegno />} />
        <Route path="/gestione" element={<DonazioniAmministratore />} />
        <Route path="/adozioni" element={<Adozioni />} />
      </Routes>
    </MemoryRouter>,
  );
}

describe("donazioni e area del sostenitore", () => {
  beforeEach(() => {
    risposte = {
      "/api/v1/me/carrello": { voci: [{ voce: "RIC-0042", disponibile: true, categoria: { id: "c", nome: "Adozione" }, richiesta, importoCentesimi: 18000 }, { voce: "RIC-0043", disponibile: false, categoria: { id: "c", nome: "Adozione" }, richiesta, importoCentesimi: 18000 }], totaleCentesimi: 18000 },
      "/api/v1/me/preferiti": [],
      "/api/v1/checkout": { carta: true, bonifico: true },
      "/api/v1/me/dati-fiscali": { codiceFiscale: null, telefono: null, aventeDiritto: null, opposizioneAgenziaEntrate: false },
      "/api/v1/me/donazioni/{id}": impegno,
      "/api/v1/me/donazioni": pagina([registrata]),
      "/api/v1/me/riepiloghi": [{ anno: 2026, totaleCentesimi: 25000 }],
      "/api/v1/me/crediti": [{ id: "c1", stato: "attivo", importoCentesimi: 18000, categoria: "Adozione", scadeIl: "2027-02-10T10:00:00.000Z", usatoPer: null, compatibili: [richiesta] }],
      "/api/v1/me/sostegni": { adozioni: [adozione], interventi: [{ id: "i1", categoria: "Carrozzina", titolo: null, nomeBambino: "Joseph", stato: "in_corso", dal: "2027-01-10T10:00:00.000Z" }], inAttesa: [{ id: "q1", categoria: "Materassi", importoCentesimi: 2000, dal: "2027-01-12T10:00:00.000Z" }] },
      "/api/v1/donazioni": pagina([{ ...registrata, conQuietanza: true, sostenitore: "Anna Rossi", email: "anna@esempio.invalid" }]),
      "/api/v1/segnalazioni": pagina([{ id: "s1", tipo: "errore_segnalato", descrizione: "Importo sbagliato", creataIl: "2027-01-10T10:00:00.000Z", persona: "Anna Rossi", email: "anna@esempio.invalid" }]),
      "/api/v1/adozioni": pagina([adozione]),
      "/api/v1/bambini/{codice}/contenuti?foto": pagina([{ id: "f1", tipo: "foto", testo: null, data: "2025-06-06", pagella: null, creatoIl: "2027-01-10T10:00:00.000Z" }]),
      "/api/v1/bambini/{codice}/contenuti?notizia": pagina([{ id: "n1", tipo: "notizia", testo: "Grace ha imparato a leggere.", data: "2024-12-25", pagella: null, creatoIl: "2027-01-10T10:00:00.000Z" }]),
      "/api/v1/bambini/{codice}/contenuti?pagella": pagina([
        { id: "p1", tipo: "pagella", testo: null, data: "2025-04-25", creatoIl: "2027-01-10T10:00:00.000Z", pagella: { anno: 2025, trimestre: 1, classe: "Middle", posizione: 4, alunni: 37, commento: "Good start", voti: [{ materia: "Matematica", voto: 65, massimo: 100 }], totale: { punti: 65, massimo: 100 } } },
        { id: "p2", tipo: "pagella", testo: null, data: "2025-08-15", creatoIl: "2027-01-10T10:00:00.000Z", pagella: null },
      ]),
    };
    vi.mocked(api.POST).mockResolvedValue(ok(impegno));
    vi.mocked(api.PATCH).mockResolvedValue(ok(risposte["/api/v1/me/dati-fiscali"]));
  });
  afterEach(() => {
    cleanup();
    vi.clearAllMocks();
  });

  it("si conferma solo dopo aver accettato la regola; senza codice fiscale avvisa ma lascia donare", async () => {
    mostra("/dona");
    const conferma = await screen.findByRole("button", { name: /Conferma e vedi/ });
    expect(screen.getByText(/non riceverai la certificazione/)).toBeInTheDocument();
    expect(screen.getByText("Come funziona la tua donazione").closest("details")).toHaveAttribute("open");
    expect(conferma).toBeDisabled();
    fireEvent.click(await screen.findByLabelText(/Ho letto come funziona/));
    fireEvent.click(conferma);
    expect(await screen.findByText("IT00X")).toBeInTheDocument();
    const [rotta, corpo] = vi.mocked(api.POST).mock.calls[0]! as unknown as [string, { body: object; params: { header: Record<string, string> } }];
    expect(rotta).toBe("/api/v1/checkout");
    expect(corpo.body).toEqual({ voci: [{ voce: "RIC-0042" }], metodo: "bonifico", regolaAccettata: true }); // la richiesta già sostenuta resta fuori
    expect(corpo.params.header["idempotency-key"]).toMatch(/^[0-9a-f-]{36}$/);
  });

  it("con la carta si va sulla pagina di Stripe; se non è disponibile resta tutto com'è", async () => {
    mostra("/dona?pagamento=annullato");
    expect(await screen.findByText(/non è stato addebitato nulla/)).toBeInTheDocument();
    const paga = await screen.findByRole("button", { name: "Paga con carta o Satispay" });
    expect(paga).toBeDisabled();
    fireEvent.click(await screen.findByLabelText(/Ho letto come funziona/));
    vi.mocked(api.POST).mockResolvedValueOnce({ error: { detail: "Il pagamento con carta non è disponibile, riprova tra poco." }, response: new Response(null, { status: 503 }) } as never);
    fireEvent.click(paga);
    expect(await screen.findByText(/riprova tra poco/)).toBeInTheDocument();
    expect(vaiA).not.toHaveBeenCalled();
    vi.mocked(api.POST).mockResolvedValueOnce(ok({ urlPagamento: "https://stripe.invalid/cs_1" }));
    fireEvent.click(paga);
    await waitFor(() => expect(vaiA).toHaveBeenCalledWith("https://stripe.invalid/cs_1"));
    expect(vi.mocked(api.POST).mock.calls[1]![1]).toMatchObject({ body: { metodo: "carta", regolaAccettata: true } });
  });

  it("si vedono solo i modi di pagare attivi; se non ce ne sono lo dice", async () => {
    risposte["/api/v1/checkout"] = { carta: false, bonifico: true };
    mostra("/dona");
    expect(await screen.findByRole("button", { name: /Conferma e vedi/ })).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /Paga con carta/ })).not.toBeInTheDocument();
    cleanup();
    risposte["/api/v1/checkout"] = { carta: false, bonifico: false };
    mostra("/dona");
    expect(await screen.findByText(/non sono ancora attive/)).toBeInTheDocument();
    expect(screen.queryByLabelText(/Ho letto come funziona/)).not.toBeInTheDocument();
  });

  it("ritorno da Stripe: se non è pagato lo dice, poi ringrazia e mostra la donazione", async () => {
    risposte["/api/v1/me/donazioni/{id}"] = { ...registrata, stato: "confermata", metodo: "carta", crediti: [] };
    vi.mocked(api.POST).mockResolvedValueOnce(ok({ donazioneId: null }));
    mostra("/pagamento?sessione=cs_test_1");
    expect(await screen.findByText(/non abbiamo registrato nulla/)).toBeInTheDocument();
    vi.mocked(api.POST).mockResolvedValueOnce(ok({ donazioneId: "d1" }));
    fireEvent.click(screen.getByRole("button", { name: "Controlla di nuovo" }));
    expect(await screen.findByText(/Grazie di cuore/)).toBeInTheDocument();
    expect(screen.getByText(/Confermata/)).toBeInTheDocument();
    expect(aggiornaProfilo).toHaveBeenCalled();
    expect(api.POST).toHaveBeenCalledWith("/api/v1/me/pagamenti/{sessione}/verifica", { params: { path: { sessione: "cs_test_1" } } });
  });

  it("dati fiscali: la persona che ha diritto alla detrazione si aggiunge solo se serve", async () => {
    mostra("/dona");
    const modulo = within(await screen.findByRole("form", { name: "I tuoi dati per la detrazione" }));
    expect(modulo.queryByText("Nome della persona")).not.toBeInTheDocument();
    fireEvent.click(modulo.getByRole("button", { name: "Salva i dati" }));
    await waitFor(() => expect(api.PATCH).toHaveBeenCalledWith("/api/v1/me/dati-fiscali", { body: { telefono: null, aventeDiritto: null, opposizioneAgenziaEntrate: false } }));
  });

  it("chi paga senza premere Salva non perde il codice fiscale; se è sbagliato il pagamento non parte", async () => {
    mostra("/dona");
    const campo = await screen.findByLabelText(/^Codice fiscale/);
    fireEvent.change(campo, { target: { value: "SBAGLIATO" } });
    fireEvent.click(await screen.findByLabelText(/Ho letto come funziona/));
    vi.mocked(api.PATCH).mockResolvedValueOnce({ error: { detail: "Alcuni campi non sono corretti." }, response: new Response(null, { status: 400 }) } as never);
    fireEvent.click(screen.getByRole("button", { name: /Conferma e vedi/ }));
    expect(await screen.findByText(/Il pagamento non è partito/)).toBeInTheDocument();
    expect(api.POST).not.toHaveBeenCalled();
    vi.mocked(api.PATCH).mockResolvedValueOnce(ok({ codiceFiscale: "GIUSTO", telefono: null, aventeDiritto: null, opposizioneAgenziaEntrate: false }));
    fireEvent.change(campo, { target: { value: "GIUSTO" } });
    fireEvent.click(screen.getByRole("button", { name: /Conferma e vedi/ }));
    expect(await screen.findByText("IT00X")).toBeInTheDocument();
    expect(api.PATCH).toHaveBeenLastCalledWith("/api/v1/me/dati-fiscali", { body: { codiceFiscale: "GIUSTO", telefono: null, aventeDiritto: null, opposizioneAgenziaEntrate: false } });
  });

  it("codice fiscale già salvato: si cambia, e parte solo se è diverso", async () => {
    risposte["/api/v1/me/dati-fiscali"] = { codiceFiscale: "VECCHIO", telefono: null, aventeDiritto: null, opposizioneAgenziaEntrate: false };
    mostra("/dona");
    const modulo = within(await screen.findByRole("form", { name: "I tuoi dati per la detrazione" }));
    vi.mocked(api.PATCH).mockResolvedValue(ok(risposte["/api/v1/me/dati-fiscali"]));
    const campo = modulo.getByLabelText(/Codice fiscale.*vale per le prossime donazioni/);
    expect(campo).toHaveValue("VECCHIO");
    fireEvent.click(modulo.getByRole("button", { name: "Salva i dati" }));
    await waitFor(() => expect(api.PATCH).toHaveBeenCalledTimes(1));
    expect(vi.mocked(api.PATCH).mock.calls[0]![1]).toEqual({ body: { telefono: null, aventeDiritto: null, opposizioneAgenziaEntrate: false } });
    await modulo.findByText("Dati salvati.");
    fireEvent.change(campo, { target: { value: "NUOVO" } });
    fireEvent.click(modulo.getByRole("button", { name: "Salva i dati" }));
    await waitFor(() => expect(vi.mocked(api.PATCH).mock.calls[1]?.[1]).toMatchObject({ body: { codiceFiscale: "NUOVO" } }));
  });

  it("dopo la registrazione l'area riservata ricorda quello che è nel carrello e si può ancora sostenere", async () => {
    mostra("/richiamo");
    expect(await screen.findByText(/Hai 1 aiuto nel carrello/)).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Vai al carrello" })).toHaveAttribute("href", "/carrello");
  });

  it("chi dona annulla il bonifico non fatto solo dopo una conferma", async () => {
    mostra("/donazioni/d1");
    fireEvent.click(await screen.findByRole("button", { name: "Annulla la donazione" }));
    expect(api.POST).not.toHaveBeenCalled();
    vi.mocked(api.POST).mockResolvedValue(ok({ ...impegno, stato: "annullata", decadeIl: null, motivoAnnullamento: "Annullata da chi l'ha scelta, prima del bonifico." }));
    fireEvent.click(screen.getByRole("button", { name: "Non ho fatto il bonifico: annulla" }));
    expect(await screen.findByText(/Donazione annullata/)).toBeInTheDocument();
    expect(screen.queryByText("IT00X")).not.toBeInTheDocument();
    expect(api.POST).toHaveBeenCalledWith("/api/v1/me/donazioni/{id}/annullamento", { params: { path: { id: "d1" } } });
  });

  it("amministratore: filtra per tipo di aiuto, senza i tipi solo social", async () => {
    risposte["/api/v1/categorie"] = [{ id: "c1", nome: "Carrozzina", tipo: "richiesta_personale" }, { id: "c2", nome: "Post", tipo: "solo_social" }];
    mostra("/gestione");
    const tipo = await screen.findByLabelText("Tipo di aiuto");
    await within(tipo).findByRole("option", { name: "Carrozzina" });
    expect(within(tipo).queryByRole("option", { name: "Post" })).not.toBeInTheDocument();
    fireEvent.change(tipo, { target: { value: "c1" } });
    await waitFor(() => expect(api.GET).toHaveBeenCalledWith("/api/v1/donazioni", { params: { query: { stato: undefined, categoriaId: "c1", page: 1 } } }));
  });

  it("amministratore: registra il bonifico visto sul conto", async () => {
    risposte["/api/v1/donazioni"] = pagina([{ ...impegno, sostenitore: "Anna Rossi", email: "anna@esempio.invalid" }]);
    mostra("/gestione");
    fireEvent.click(await screen.findByRole("button", { name: "Pagamento ricevuto da Anna Rossi" }));
    fireEvent.click(within(screen.getByRole("form", { name: "Pagamento ricevuto" })).getByRole("button", { name: "Registra il pagamento" }));
    await waitFor(() => expect(api.POST).toHaveBeenCalledWith("/api/v1/donazioni/{id}/pagamento-ricevuto", { params: { path: { id: "d1" } }, body: { importoCentesimi: 18000, data: expect.stringMatching(/^\d{4}-\d\d-\d\d$/) } }));
  });

  it("quietanza: senza file non parte, poi ringrazia e mostra il credito", async () => {
    mostra("/donazioni/d1");
    expect(await screen.findByText("Erogazione liberale - ADOZIONE BAM-0123")).toBeInTheDocument();
    const carica = screen.getByRole("button", { name: "Carica la quietanza" });
    fireEvent.click(carica);
    expect(await screen.findByText("Scegli il file della quietanza.")).toBeInTheDocument();
    expect(api.POST).not.toHaveBeenCalled();
    fireEvent.change(screen.getByLabelText(/Quietanza \(PDF/), { target: { files: [new File(["%PDF"], "q.pdf", { type: "application/pdf" })] } });
    vi.mocked(api.POST).mockResolvedValue(ok(registrata));
    fireEvent.click(carica);
    expect(await screen.findByText(/Grazie di cuore/)).toBeInTheDocument();
    expect(screen.getByText(/Adozione.*Hai un credito solidale di 180,00/)).toBeInTheDocument();
    expect(screen.getByText(/Carrozzina.*Hai un credito solidale di 120,00/)).toBeInTheDocument();
    expect(screen.queryByText("IT00X")).not.toBeInTheDocument();
    expect(aggiornaProfilo).toHaveBeenCalled();
    const { body } = vi.mocked(api.POST).mock.calls[0]![1] as unknown as { body: FormData };
    expect(body.get("importoCentesimi")).toBe("18000");
  });

  it("storico: totale dell'anno, filtro e copia della certificazione", async () => {
    mostra("/donazioni");
    fireEvent.change(await screen.findByLabelText("Anno"), { target: { value: "2026" } });
    expect(await screen.findByText(/Totale donato nel 2026: 250,00/)).toBeInTheDocument();
    await waitFor(() => expect(api.GET).toHaveBeenCalledWith("/api/v1/me/donazioni", { params: { query: { page: 1, anno: 2026 } } }));
    fireEvent.click(screen.getByRole("button", { name: "Richiedi copia della certificazione 2026" }));
    expect(await screen.findByText("Richiesta inviata per il 2026.")).toBeInTheDocument();
    expect(api.POST).toHaveBeenCalledWith("/api/v1/me/richieste-certificazione", { body: { anno: 2026 } });
  });

  it("il credito si usa con un clic per una richiesta compatibile", async () => {
    mostra("/crediti");
    fireEvent.click(await screen.findByRole("button", { name: "Usa il credito per: La scuola di Grace" }));
    expect(await screen.findByText(/arrivato a destinazione/)).toBeInTheDocument();
    expect(api.POST).toHaveBeenCalledWith("/api/v1/me/crediti/{id}/utilizzo", { params: { path: { id: "c1" } }, body: { richiesta: "RIC-0042" } });
  });

  it("ciò che sostengo: compleanno senza anno, avviso senza consenso alle foto, rinnovo", async () => {
    mostra("/area");
    const lista = within(await screen.findByRole("list", { name: "Le tue adozioni" }));
    expect(lista.getByText(/8 anni · Lira · Lira Primary · P3 · compleanno: 9 maggio/)).toBeInTheDocument();
    expect(lista.getByText(/non ha dato il consenso alle foto/)).toBeInTheDocument();
    const aiuti = within(screen.getByRole("list", { name: "I tuoi aiuti" })).getAllByRole("listitem");
    expect(aiuti[0]).toHaveTextContent(/Materassi.*20,00.*In attesa di consegna/);
    expect(aiuti[1]).toHaveTextContent(/Carrozzina.*Joseph.*In corso/);
    fireEvent.click(lista.getByRole("button", { name: "Rinnova per il 2027" }));
    const conferma = await lista.findByRole("button", { name: /Conferma e vedi/ });
    expect(conferma).toBeDisabled();
    fireEvent.click(lista.getByLabelText(/Ho letto/));
    fireEvent.click(conferma);
    await waitFor(() => expect(api.POST).toHaveBeenCalledWith("/api/v1/me/adozioni/{id}/rinnovo", { params: { path: { id: "a1" } }, body: { regolaAccettata: true, metodo: "bonifico" } }));
  });

  it("la fascia del bambino mostra l'ultima foto, l'ultima pagella con i dati e l'ultima notizia (SOS-07)", async () => {
    mostra("/area");
    const fascia = within(await screen.findByRole("list", { name: "Le tue adozioni" }));
    expect(await fascia.findByRole("img", { name: "L'ultima foto di Grace" })).toHaveAttribute("src", "https://file.invalid/f1");
    expect(fascia.getByText("1° trimestre 2025").nextSibling).toHaveTextContent("65 su 100"); // la pagella dopo non ha i dati
    expect(fascia.getByText("Grace ha imparato a leggere.")).toBeInTheDocument();
    expect(fascia.getByText("Insieme dal").nextSibling).toHaveTextContent("2026");
    expect(fascia.getByRole("link", { name: "Apri l'album di Grace" })).toHaveAttribute("href", "/sostegni/BAM-0123");
    expect(vi.mocked(api.GET).mock.calls.filter((c) => (c as unknown[])[0] === "/api/v1/bambini/{codice}/contenuti")).toHaveLength(3);
  });

  it("con più di cento foto prende le ultime, non le prime", async () => {
    const foto = (id: string) => ({ id, tipo: "foto", testo: null, data: "2025-06-06", pagella: null, creatoIl: "2027-01-10T10:00:00.000Z" });
    risposte["/api/v1/bambini/{codice}/contenuti?foto"] = { items: [foto("vecchia")], page: 1, pageSize: 100, totalItems: 101 };
    risposte["/api/v1/bambini/{codice}/contenuti?foto&2"] = { items: [foto("ultima")], page: 2, pageSize: 100, totalItems: 101 };
    mostra("/area");
    expect(await screen.findByRole("img", { name: "L'ultima foto di Grace" })).toHaveAttribute("src", "https://file.invalid/ultima");
  });

  it("foto e notizie del bambino, con l'avviso che la foto ritrae un minore", async () => {
    mostra("/sostegni/BAM-0123");
    expect(await screen.findByText("Grace ha imparato a leggere.")).toBeInTheDocument();
    expect(await screen.findByRole("link", { name: "Apri e scarica la foto" })).toHaveAttribute("href", "https://file.invalid/f1");
    expect(screen.getByText(/ritraggono un minore/)).toBeInTheDocument();
    expect(screen.getByText("6 giugno 2025")).toBeInTheDocument(); // la data vera, non quella del caricamento
    expect(screen.getByText("25 dicembre 2024")).toBeInTheDocument();
  });

  it("le pagelle in una tabella, con totale, posizione e voti; senza dati resta la data (SOS-07 AC-11)", async () => {
    mostra("/sostegni/BAM-0123");
    const righe = within(await screen.findByRole("table", { name: /dalla più vecchia/ })).getAllByRole("row");
    expect(righe[1]).toHaveTextContent(/1° trimestre 2025.*25 aprile 2025.*Middle.*65 su 100.*4 su 37.*Matematica: 65 su 100.*Good start/);
    expect(righe[2]).toHaveTextContent(/15 agosto 2025/);
    await waitFor(() => expect(within(righe[2]!).getByRole("link", { name: "Apri la pagella" })).toHaveAttribute("href", "https://file.invalid/p2"));
  });

  it("amministratore: annulla solo con un motivo e chiude le segnalazioni", async () => {
    mostra("/gestione");
    fireEvent.click(await screen.findByRole("button", { name: "Annulla la donazione di Anna Rossi" }));
    const modulo = screen.getByRole("form", { name: "Annulla la donazione" });
    expect(within(modulo).getByRole("button", { name: "Conferma l'annullamento" })).toBeDisabled();
    fireEvent.click(await screen.findByRole("button", { name: "Segna come risolta" }));
    await waitFor(() => expect(api.POST).toHaveBeenCalledWith("/api/v1/segnalazioni/{id}/chiusura", { params: { path: { id: "s1" } } }));
  });

  it("amministratore: chiude un'adozione non rinnovata con il motivo già proposto", async () => {
    mostra("/adozioni");
    fireEvent.click(await screen.findByRole("button", { name: "Chiudi l'adozione di Grace" }));
    fireEvent.click(screen.getByRole("button", { name: "Conferma la chiusura" }));
    expect(await screen.findByText("Adozione di Grace chiusa.")).toBeInTheDocument();
    expect(api.POST).toHaveBeenCalledWith("/api/v1/adozioni/{id}/chiusura", { params: { path: { id: "a1" } }, body: { data: expect.stringMatching(/^\d{4}-\d\d-\d\d$/), motivo: "Mancato rinnovo" } });
  });

  it("l'amministratore conferma a mano un bonifico arrivato sul conto (AMM-04 AC-10)", async () => {
    mostra("/gestione");
    fireEvent.click(await screen.findByRole("button", { name: "Il bonifico di Anna Rossi è arrivato sul conto" }));
    expect(screen.getByText(/non si può più annullare/)).toBeInTheDocument();
    expect(api.POST).not.toHaveBeenCalled(); // prima chiede
    fireEvent.click(screen.getByRole("button", { name: "Confermo, è arrivato" }));
    await waitFor(() => expect(api.POST).toHaveBeenCalledWith("/api/v1/donazioni/{id}/conferma", { params: { path: { id: registrata.id } } }));
    await waitFor(() => expect(screen.queryByRole("button", { name: "Confermo, è arrivato" })).not.toBeInTheDocument());
  });
});
