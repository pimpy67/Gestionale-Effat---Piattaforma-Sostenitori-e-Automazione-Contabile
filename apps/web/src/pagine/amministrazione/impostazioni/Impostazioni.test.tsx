import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import type { ReactNode } from "react";
import { MemoryRouter } from "react-router-dom";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { api } from "../../../servizi/api";
import Impostazioni from "./Impostazioni";
import TestiEmail from "./TestiEmail";

vi.mock("../../../componenti/PaginaGestione", () => ({ PaginaGestione: ({ children }: { children: ReactNode }) => <>{children}</> }));
vi.mock("@ionic/react", async (originale) => ({
  ...(await originale<object>()),
  useIonViewWillEnter: vi.fn(),
  IonButton: ({ children, type, disabled, onClick, "aria-label": nome }: { children: ReactNode; type?: "submit"; disabled?: boolean; onClick?: () => void; "aria-label"?: string }) => (
    <button type={type ?? "button"} disabled={disabled} onClick={onClick} aria-label={nome}>
      {children}
    </button>
  ),
  IonInput: ({ label, value, onIonInput, errorText }: { label: string; value: string; onIonInput: (e: unknown) => void; errorText?: string }) => (
    <label>
      {label}
      <input value={value} onChange={(e) => onIonInput({ detail: { value: e.target.value } })} />
      <span>{errorText}</span>
    </label>
  ),
  IonCheckbox: ({ children, checked, onIonChange }: { children: ReactNode; checked: boolean; onIonChange: (e: unknown) => void }) => (
    <label>
      <input type="checkbox" checked={checked} onChange={(e) => onIonChange({ detail: { checked: e.target.checked } })} />
      {children}
    </label>
  ),
  IonAlert: ({ isOpen, buttons }: { isOpen: boolean; buttons: { text: string; handler?: () => void }[] }) => (isOpen ? <>{buttons.map((b) => <button type="button" key={b.text} onClick={b.handler}>{b.text}</button>)}</> : null),
}));
vi.mock("../../../servizi/api", () => ({ api: { GET: vi.fn(), PATCH: vi.fn(), DELETE: vi.fn() } }));

const ok = (data: unknown) => ({ data, response: new Response(null, { status: 200 }) }) as never;
const voce = (chiave: string, gruppo: string, tipo: string, valore: string, altro = {}) => ({ chiave, gruppo, tipo, valore, predefinito: valore, minimo: null, massimo: null, scelte: [], ...altro });
const voci = [
  voce("bonifico.decadenza", "bonifici", "numero", "30", { minimo: 3, massimo: 180 }),
  voce("rinnovo.entro", "rinnovi", "giorno", "12-10"),
  voce("volontario.cognome", "visibilita", "si_no", "no"),
  voce("sostenitore.storia", "visibilita", "scelta", "riassunto", { scelte: ["no", "riassunto", "completa"] }),
];
const testo = { modello: "conferma-email", quando: "Dopo la registrazione", oggetto: "Conferma", testo: "Apri {{link}}", parole: ["nome", "link"], obbligatorie: ["link"], modificato: false };
const mostra = (pagina: ReactNode) => render(<MemoryRouter>{pagina}</MemoryRouter>);
beforeEach(() => vi.clearAllMocks());
afterEach(cleanup);

it("manda solo le impostazioni cambiate, con il giorno nel formato dell'API", async () => {
  vi.mocked(api.GET).mockResolvedValue(ok(voci));
  vi.mocked(api.PATCH).mockResolvedValue(ok(voci));
  mostra(<Impostazioni />);
  expect(await screen.findByLabelText(/Giorno consigliato/)).toHaveValue("10/12");
  fireEvent.change(screen.getByLabelText(/Giorno consigliato/), { target: { value: "5/12" } });
  fireEvent.click(screen.getByLabelText(/cognome/));
  fireEvent.change(screen.getByLabelText(/storia del bambino/), { target: { value: "completa" } });
  fireEvent.click(screen.getByRole("button", { name: "Salva le impostazioni" }));
  expect(await screen.findByText(/^Impostazioni salvate/)).toBeInTheDocument();
  expect(api.PATCH).toHaveBeenCalledWith("/api/v1/impostazioni", {
    body: { valori: [{ chiave: "rinnovo.entro", valore: "12-05" }, { chiave: "volontario.cognome", valore: "si" }, { chiave: "sostenitore.storia", valore: "completa" }] },
  });
});

it("se un valore non va lo dice sotto al campo e tiene quello scritto", async () => {
  vi.mocked(api.GET).mockResolvedValue(ok(voci));
  vi.mocked(api.PATCH).mockResolvedValue({ error: { detail: "Alcuni campi non sono corretti.", errors: [{ campo: "bonifico.decadenza", messaggio: "Scrivi un numero intero da 3 a 180." }] }, response: new Response(null, { status: 400 }) } as never);
  mostra(<Impostazioni />);
  fireEvent.change(await screen.findByLabelText(/Annullamento/), { target: { value: "0" } });
  fireEvent.click(screen.getByRole("button", { name: "Salva le impostazioni" }));
  expect(await screen.findByText("Scrivi un numero intero da 3 a 180.")).toBeInTheDocument();
  expect(screen.getByLabelText(/Annullamento/)).toHaveValue("0");
  expect(screen.queryByText(/^Impostazioni salvate/)).toBeNull();
});

it("il testo di un'email si riscrive e si rimette com'era, con la conferma", async () => {
  vi.mocked(api.GET).mockResolvedValue(ok([testo]));
  vi.mocked(api.PATCH).mockResolvedValue(ok({ ...testo, oggetto: "Benvenuta", modificato: true }));
  vi.mocked(api.DELETE).mockResolvedValue(ok(testo));
  mostra(<TestiEmail />);
  fireEvent.click(await screen.findByRole("button", { name: "Cambia il testo di: Conferma" }));
  expect(screen.getByText(/\{\{nome\}\}, \{\{link\}\}/)).toBeInTheDocument();
  expect(screen.queryByRole("button", { name: "Rimetti il testo iniziale" })).toBeNull();
  fireEvent.change(screen.getByLabelText(/Oggetto/), { target: { value: "Benvenuta" } });
  fireEvent.click(screen.getByRole("button", { name: "Salva il testo" }));
  await waitFor(() => expect(api.PATCH).toHaveBeenCalledWith("/api/v1/impostazioni/email/{modello}", { params: { path: { modello: "conferma-email" } }, body: { oggetto: "Benvenuta", testo: "Apri {{link}}" } }));
  fireEvent.click(await screen.findByRole("button", { name: "Cambia il testo di: Benvenuta" }));
  fireEvent.click(screen.getByRole("button", { name: "Rimetti il testo iniziale" }));
  expect(api.DELETE).not.toHaveBeenCalled();
  fireEvent.click(screen.getByRole("button", { name: "Conferma" }));
  expect(await screen.findByRole("button", { name: "Cambia il testo di: Conferma" })).toBeInTheDocument();
});

it("l'elenco degli invitati ha una email per riga e mostra l'errore accanto (FR-REG-07)", async () => {
  vi.mocked(api.GET).mockResolvedValue(ok([voce("accessi.aperti", "apertura", "si_no", "no"), voce("accessi.invitati", "apertura", "elenco_email", "anna@esempio.invalid")]));
  vi.mocked(api.PATCH).mockResolvedValue({ error: { status: 400, detail: "Controlla i dati.", errors: [{ campo: "accessi.invitati", messaggio: "Questa email non è scritta bene: luca" }] }, response: new Response(null, { status: 400 }) } as never);
  mostra(<Impostazioni />);
  const campo = await screen.findByLabelText("Email degli invitati");
  fireEvent.change(campo, { target: { value: "anna@esempio.invalid\nluca" } });
  fireEvent.click(screen.getByRole("button", { name: "Salva le impostazioni" }));
  expect(await screen.findByText(/non è scritta bene: luca/)).toBeInTheDocument();
  expect(api.PATCH).toHaveBeenCalledWith("/api/v1/impostazioni", { body: { valori: [{ chiave: "accessi.invitati", valore: "anna@esempio.invalid\nluca" }] } });
});
