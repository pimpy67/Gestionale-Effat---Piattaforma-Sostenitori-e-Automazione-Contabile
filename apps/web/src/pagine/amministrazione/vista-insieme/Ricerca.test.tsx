import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import type { ReactNode } from "react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { api } from "../../../servizi/api";
import Persona from "./Persona";
import Ricerca from "./Ricerca";

vi.mock("../../../componenti/PaginaGestione", () => ({ PaginaGestione: ({ children }: { children: ReactNode }) => <>{children}</> }));
vi.mock("../../../componenti/CampoTesto", () => ({ CampoTesto: ({ etichetta, valore, cambia }: { etichetta: string; valore: string; cambia: (v: string) => void }) => <input aria-label={etichetta} value={valore} onChange={(e) => cambia(e.target.value)} /> }));
vi.mock("@ionic/react", async (originale) => ({
  ...(await originale<object>()),
  useIonViewWillEnter: vi.fn(),
  IonButton: ({ children, disabled }: { children: ReactNode; disabled?: boolean }) => <button type="submit" disabled={disabled}>{children}</button>,
}));
vi.mock("../../../servizi/api", () => ({ api: { GET: vi.fn() } }));

const situazione = {
  nome: "Laura Esempio", email: "laura@esempio.invalid", telefono: null, provincia: "TV", codiceFiscale: null, aventeDiritto: null, iban: [], padrinoStorico: true, archiviato: false, utenteId: null, ruoli: [],
  donazioni: [{ id: "d1", data: "2026-05-01T10:00:00Z", stato: "confermata", metodo: "carta", importoCentesimi: 5000, voci: ["Carrozzina"] }], totaleDonazioni: 130,
  adozioni: [{ id: "a1", stato: "attiva", inizio: "2026-03-01", fine: null, motivoChiusura: null, nomeBambino: "Grace", codiceBambino: "BAM-0001", annualita: [{ anno: 2026, stato: "pagata" }] }],
  interventi: [], totaleInterventi: 0, crediti: [], comunicazioni: [{ id: "e1", modello: "conferma-donazione", stato: "inviata", data: "2026-05-01T10:00:00Z" }], totaleComunicazioni: 1,
};
beforeEach(() => {
  vi.mocked(api.GET).mockImplementation(((rotta: string) =>
    Promise.resolve({ data: rotta.endsWith("ricerca") ? [{ tipo: "persona", id: "p1", titolo: "Laura Esempio", dettaglio: null }, { tipo: "bambino", id: "BAM-0001", titolo: "Grace", dettaglio: null }] : situazione, response: new Response(null, { status: 200 }) })) as never);
});
afterEach(cleanup);

it("dalla ricerca si apre la situazione completa di una persona (FR-REP-02)", async () => {
  render(
    <MemoryRouter initialEntries={["/amministrazione/ricerca"]}>
      <Routes>
        <Route path="/amministrazione/ricerca" element={<Ricerca />} />
        <Route path="/amministrazione/persone/:id" element={<Persona />} />
      </Routes>
    </MemoryRouter>,
  );
  expect(screen.getByRole("button", { name: "Cerca" })).toBeDisabled();
  fireEvent.change(screen.getByRole("textbox"), { target: { value: "laura" } });
  fireEvent.click(screen.getByRole("button", { name: "Cerca" }));
  expect(await screen.findByRole("link", { name: "Grace" })).toHaveAttribute("href", "/amministrazione/bambini/BAM-0001");
  fireEvent.click(screen.getByRole("link", { name: "Laura Esempio" }));

  expect(await screen.findByRole("heading", { name: "Donazioni (130)" })).toBeInTheDocument();
  expect(screen.getByText("Si vedono le ultime 1.")).toBeInTheDocument();
  expect(screen.getByText("Conferma della donazione")).toBeInTheDocument();
  expect(screen.getByText("Non ha un account")).toBeInTheDocument();
  expect(screen.queryByText("Codice fiscale")).not.toBeInTheDocument(); // i campi vuoti non si mostrano
  expect(screen.queryByRole("link", { name: "Apri l'account" })).not.toBeInTheDocument();
});
