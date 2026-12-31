import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import type { ReactNode } from "react";
import { MemoryRouter } from "react-router-dom";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { api } from "../../../servizi/api";
import Padrini from "./Padrini";

vi.mock("../../../componenti/PaginaGestione", () => ({ PaginaGestione: ({ children }: { children: ReactNode }) => <>{children}</> }));
vi.mock("@ionic/react", async (originale) => ({
  ...(await originale<object>()),
  useIonViewWillEnter: vi.fn(),
  IonButton: ({ children, ...r }: { children: ReactNode; disabled?: boolean; onClick?: () => void; type?: "submit"; "aria-label"?: string }) => (
    <button type={r.type ?? "button"} disabled={r.disabled} onClick={r.onClick} aria-label={r["aria-label"]}>
      {children}
    </button>
  ),
  IonInput: ({ label, value, errorText, onIonInput }: { label: string; value: string; errorText?: string; onIonInput: (e: unknown) => void }) => (
    <label>
      {label}
      <input value={value} onChange={(e) => onIonInput({ detail: { value: e.target.value } })} />
      {errorText}
    </label>
  ),
  IonCheckbox: ({ children, checked, onIonChange }: { children: ReactNode; checked: boolean; onIonChange: (e: unknown) => void }) => (
    <label>
      <input type="checkbox" checked={checked} onChange={(e) => onIonChange({ detail: { checked: e.target.checked } })} />
      {children}
    </label>
  ),
}));
vi.mock("../../../servizi/api", () => ({ api: { GET: vi.fn(), POST: vi.fn(), PATCH: vi.fn() } }));

const piero = { id: "p1", nome: "Piero", cognome: "Rossi", email: null, telefono: null, indizi: "Grace di Ayago", registrato: false, bambini: [] };
const grace = { codice: "BAM-0001", nome: "Grace", cognome: "Prova", eta: 8, villaggio: "Ayago", inVetrina: true };
const risposta = (status: number, corpo: object) => ({ ...(status < 300 ? { data: corpo } : { error: corpo }), response: new Response(null, { status }) }) as never;
const pagina = (items: object[]) => risposta(200, { items, page: 1, pageSize: 20, totalItems: items.length });
const clic = (nome: string) => fireEvent.click(screen.getByRole("button", { name: nome }));
const scrivi = (campo: string | RegExp, value: string) => fireEvent.change(screen.getByLabelText(campo), { target: { value } });

beforeEach(() => {
  vi.clearAllMocks();
  vi.mocked(api.GET).mockImplementation(((rotta: string) => Promise.resolve(pagina(rotta.endsWith("bambini") ? [grace] : [piero]))) as never);
});
afterEach(cleanup);
const mostra = () => render(<MemoryRouter children={<Padrini />} />);

describe("padrini storici (AMM-09)", () => {
  it("collega il padrino al bambino solo con la conferma della referente", async () => {
    mostra();
    expect(await screen.findByText("Indizio: Grace di Ayago")).toBeInTheDocument();
    clic("Collega al bambino: Piero Rossi");
    const modulo = within(screen.getByRole("form"));
    fireEvent.click(modulo.getByRole("button", { name: "Cerca" }));
    fireEvent.change(await modulo.findByLabelText("Bambino"), { target: { value: "BAM-0001" } });
    expect(screen.getByText(/^Grace è in vetrina/)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Conferma il collegamento" })).toBeDisabled();
    fireEvent.click(screen.getByLabelText(/^La referente ha confermato/));
    scrivi("Lo sostiene dal (anno)", "2021");
    scrivi("Ultimo anno pagato", "2026");
    vi.mocked(api.POST).mockResolvedValueOnce(risposta(201, piero));
    clic("Conferma il collegamento");
    expect(await screen.findByText("Piero Rossi adesso è il padrino di Grace.")).toBeInTheDocument();
    expect(api.POST).toHaveBeenCalledWith("/api/v1/abbinamenti", { body: { sostenitoreId: "p1", codiceBambino: "BAM-0001", dal: 2021, ultimoAnnoPagato: 2026, importoCentesimi: 18000, confermatoDallaReferente: true } });
  });

  it("aggiunge un padrino senza email; se c'è un omonimo chiede conferma", async () => {
    mostra();
    clic("Aggiungi un padrino");
    scrivi("Nome", "Piero");
    scrivi("Cognome", "Rossi");
    vi.mocked(api.POST).mockResolvedValueOnce(risposta(409, { detail: "Possibile doppione." }));
    clic("Salva il padrino");
    expect(await screen.findByText("Possibile doppione.")).toBeInTheDocument();
    vi.mocked(api.POST).mockResolvedValueOnce(risposta(201, piero));
    clic("È un'altra persona, aggiungila");
    expect(await screen.findByText("Piero Rossi è fra i padrini storici.")).toBeInTheDocument();
    expect(api.POST).toHaveBeenLastCalledWith("/api/v1/sostenitori", { body: { nome: "Piero", cognome: "Rossi", email: null, telefono: null, indizi: null, confermaDoppione: true } });
  });

  it("mostra i bambini senza padrino", async () => {
    mostra();
    fireEvent.change(screen.getByLabelText("Mostra"), { target: { value: "bambini" } });
    expect(await screen.findByRole("link", { name: "Grace Prova" })).toBeInTheDocument();
    expect(screen.getByText(/in vetrina$/)).toBeInTheDocument();
  });

  it("chi ha un account non si corregge da qui", async () => {
    vi.mocked(api.GET).mockResolvedValue(pagina([{ ...piero, registrato: true, bambini: [{ codice: "BAM-0001", nome: "Grace" }] }]));
    mostra();
    expect(await screen.findByText("Sostiene Grace (BAM-0001)")).toBeInTheDocument();
    await waitFor(() => expect(screen.queryByRole("button", { name: /^Correggi/ })).toBeNull());
  });
});
