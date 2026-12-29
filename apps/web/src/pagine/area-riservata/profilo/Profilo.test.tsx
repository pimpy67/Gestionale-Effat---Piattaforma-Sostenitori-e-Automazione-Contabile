import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import type { ReactNode } from "react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { api } from "../../../servizi/api";
import { impostaSessione } from "../../../servizi/sessione";
import ConfermaNuovaEmail from "../accesso/ConfermaNuovaEmail";
import Profilo from "./Profilo";

vi.mock("../../../componenti/PaginaGestione", () => ({ PaginaGestione: ({ children }: { children: ReactNode }) => <>{children}</> }));
vi.mock("../../../componenti/PaginaModulo", () => ({ PaginaModulo: ({ children }: { children: ReactNode }) => <>{children}</> }));
vi.mock("../../../componenti/CodiceQr", () => ({ CodiceQr: () => null }));
vi.mock("@ionic/react", async (originale) => ({
  ...(await originale<object>()),
  useIonViewWillEnter: vi.fn(),
  IonButton: ({ children, ...r }: { children: ReactNode; disabled?: boolean; onClick?: () => void; type?: "submit" }) => (
    <button type={r.type ?? "button"} disabled={r.disabled} onClick={r.onClick}>
      {children}
    </button>
  ),
  IonInput: ({ label, value, onIonInput }: { label: string; value: string; onIonInput: (e: unknown) => void }) => (
    <label>
      {label}
      <input value={value} onChange={(e) => onIonInput({ detail: { value: e.target.value } })} />
    </label>
  ),
  IonCheckbox: ({ children, checked, disabled, onIonChange }: { children: ReactNode; checked: boolean; disabled?: boolean; onIonChange: (e: unknown) => void }) => (
    <label>
      <input type="checkbox" checked={checked} disabled={disabled} onChange={(e) => onIonChange({ detail: { checked: e.target.checked } })} />
      {children}
    </label>
  ),
}));
vi.mock("../../../servizi/api", () => ({ api: { GET: vi.fn(), POST: vi.fn(), PATCH: vi.fn(), DELETE: vi.fn() } }));
vi.mock("../../../servizi/sessione", () => ({ impostaSessione: vi.fn() }));
const aggiornaProfilo = vi.hoisted(() => vi.fn());
const base = { tipo: "utente", id: "u1", nome: "Anna", cognome: "Rossi", email: "anna@esempio.invalid", ruoli: ["simpatizzante"], permessi: [], duePassaggiAttiva: false };
let profilo: object = base;
vi.mock("../../../sessione/ContestoSessione", () => ({ useSessione: () => ({ stato: { fase: "autenticato", profilo }, aggiornaProfilo }) }));

const ok = (data?: unknown) => ({ data, response: new Response(null, { status: data === undefined ? 204 : 200 }) }) as never;
const no = (corpo: object) => ({ error: corpo, response: new Response(null, { status: 400 }) }) as never;

function mostra(percorso = "/profilo") {
  render(
    <MemoryRouter initialEntries={[percorso]}>
      <Routes>
        <Route path="/profilo" element={<Profilo />} />
        <Route path="/conferma-nuova-email" element={<ConfermaNuovaEmail />} />
      </Routes>
    </MemoryRouter>,
  );
}
const modulo = (nome: string) => within(screen.getByRole("form", { name: nome }));
const scrivi = (dove: ReturnType<typeof modulo>, campo: RegExp | string, value: string) => fireEvent.change(dove.getByLabelText(campo), { target: { value } });

beforeEach(() => {
  vi.clearAllMocks();
  profilo = base;
  vi.mocked(api.GET).mockImplementation(((rotta: string) =>
    Promise.resolve(ok(rotta.endsWith("preferenze") ? { novita: true, promemoria: true, newsletter: false } : { codiceFiscale: null, telefono: null, aventeDiritto: null, opposizioneAgenziaEntrate: false }))) as never);
});
afterEach(cleanup);

describe("il profilo (SOS-09)", () => {
  it("una comunicazione si spegne con un tocco; se non si salva torna com'era", async () => {
    mostra();
    const promemoria = await screen.findByLabelText(/^Promemoria/);
    vi.mocked(api.PATCH).mockResolvedValueOnce(ok({ novita: true, promemoria: false, newsletter: false }));
    fireEvent.click(promemoria);
    await waitFor(() => expect(promemoria).toBeEnabled());
    expect(promemoria).not.toBeChecked();
    expect(api.PATCH).toHaveBeenCalledWith("/api/v1/me/preferenze", { body: { promemoria: false } });
    vi.mocked(api.PATCH).mockResolvedValueOnce(no({ detail: "Non salvata." }));
    fireEvent.click(screen.getByLabelText(/^Newsletter/));
    expect(await screen.findByText("Non salvata.")).toBeInTheDocument();
    expect(screen.getByLabelText(/^Newsletter/)).not.toBeChecked();
  });

  it("cambio email: serve la password, poi dice di aprire il link", async () => {
    mostra();
    const email = modulo("Cambia email");
    scrivi(email, "Nuova email", "nuova@esempio.invalid");
    scrivi(email, "La tua password", "sbagliata");
    vi.mocked(api.POST).mockResolvedValueOnce(no({ detail: "Controlla i campi.", errors: [{ campo: "password", messaggio: "La password non è corretta." }] }));
    fireEvent.click(email.getByRole("button", { name: "Cambia email" }));
    expect(await screen.findByText("Controlla i campi.")).toBeInTheDocument();
    vi.mocked(api.POST).mockResolvedValueOnce(ok({ messaggio: "Apri il link." }));
    fireEvent.click(email.getByRole("button", { name: "Cambia email" }));
    expect(await screen.findByText("Apri il link.")).toBeInTheDocument();
    expect(email.getByLabelText("La tua password")).toHaveValue("");
  });

  it("cambio password: si resta dentro con la sessione nuova", async () => {
    mostra();
    const m = modulo("Cambia password");
    scrivi(m, "Password attuale", "vecchia");
    scrivi(m, "Nuova password", "una-frase-lunga");
    const sessione = { tokenAccesso: "t" };
    vi.mocked(api.PATCH).mockResolvedValueOnce(ok(sessione));
    fireEvent.click(m.getByRole("button", { name: "Cambia password" }));
    expect(await screen.findByText(/^Password cambiata/)).toBeInTheDocument();
    expect(impostaSessione).toHaveBeenCalledWith(sessione);
  });

  it("due passaggi: chiave, codice e attivazione; per i volontari non si disattiva", async () => {
    mostra();
    vi.mocked(api.POST).mockResolvedValueOnce(ok({ segreto: "ABCD", indirizzoOtpauth: "otpauth://x" }));
    fireEvent.click(screen.getByRole("button", { name: "Attiva la verifica" }));
    expect(await screen.findByText("ABCD")).toBeInTheDocument();
    scrivi(modulo("Verifica in due passaggi"), "Codice di 6 cifre", "123456");
    vi.mocked(api.POST).mockResolvedValueOnce(ok());
    fireEvent.click(screen.getByRole("button", { name: "Conferma il codice" }));
    await waitFor(() => expect(aggiornaProfilo).toHaveBeenCalled());
    expect(api.POST).toHaveBeenLastCalledWith("/api/v1/me/due-passaggi/conferma", { body: { codice: "123456" } });
    cleanup();
    profilo = { ...base, ruoli: ["volontario"], duePassaggiAttiva: true };
    mostra();
    expect(screen.getByText(/è obbligatoria/)).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Disattiva" })).toBeNull();
    expect(screen.queryByText("I tuoi dati per la detrazione")).toBeNull(); // chi non dona non ha dati fiscali
  });

  it("Telegram: solo per volontari e amministratori, con un codice da scrivere nel bot (VOL-04 AC-01)", async () => {
    mostra();
    expect(screen.queryByText("Collega Telegram")).toBeNull();
    cleanup();
    profilo = { ...base, ruoli: ["volontario"], telegramCollegato: false };
    mostra();
    vi.mocked(api.POST).mockResolvedValueOnce(ok({ codice: "K7PM4XQA", scadeIl: "2026-12-28T10:10:00Z" }));
    fireEvent.click(screen.getByRole("button", { name: "Crea il codice" }));
    expect(await screen.findByText("/collega K7PM4XQA")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "L'ho scritto nel bot" }));
    await waitFor(() => expect(aggiornaProfilo).toHaveBeenCalledTimes(1));
    cleanup();
    profilo = { ...base, ruoli: ["volontario"], telegramCollegato: true };
    mostra();
    vi.mocked(api.DELETE).mockResolvedValueOnce(ok());
    fireEvent.click(screen.getByRole("button", { name: "Scollega Telegram" }));
    await waitFor(() => expect(aggiornaProfilo).toHaveBeenCalledTimes(2));
    expect(api.DELETE).toHaveBeenCalledWith("/api/v1/me/telegram");
  });

  it("la cancellazione si conferma due volte e dice che cosa resta", async () => {
    mostra();
    expect(screen.getByText(/conservati per 10 anni/)).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Chiedi la cancellazione" }));
    expect(api.POST).not.toHaveBeenCalled();
    vi.mocked(api.POST).mockResolvedValueOnce(ok());
    fireEvent.click(screen.getByRole("button", { name: "Sì, manda la richiesta" }));
    expect(await screen.findByText(/^Richiesta inviata/)).toBeInTheDocument();
  });

  it("il link della nuova email si usa una volta e aggiorna il profilo", async () => {
    vi.mocked(api.POST).mockResolvedValue(ok());
    mostra("/conferma-nuova-email?token=abc");
    expect(await screen.findByText(/^Email confermata/)).toBeInTheDocument();
    expect(api.POST).toHaveBeenCalledTimes(1);
    await vi.waitFor(() => expect(aggiornaProfilo).toHaveBeenCalled());
    cleanup();
    vi.mocked(api.POST).mockResolvedValue(no({ detail: "Il link non è valido o è scaduto." }));
    mostra("/conferma-nuova-email?token=vecchio");
    expect(await screen.findByText(/non è valido/)).toBeInTheDocument();
  });
});
