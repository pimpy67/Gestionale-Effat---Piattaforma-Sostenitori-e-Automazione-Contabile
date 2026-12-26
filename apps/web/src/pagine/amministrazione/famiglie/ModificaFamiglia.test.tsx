import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import type { ReactNode } from "react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { api } from "../../../servizi/api";
import SchedaFamiglia from "./SchedaFamiglia";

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
vi.mock("../../../servizi/api", () => ({ api: { GET: vi.fn(), POST: vi.fn(), PATCH: vi.fn() } }));

const grace = {
  id: "b1", codice: null, nome: "Grase", cognome: "Akello", dataNascita: "2016-03-12", villaggio: "Lira", scuola: null, classe: "P4", storia: null,
  stato: "attivo", uscitoIl: null, motivoUscita: null, creatoIl: "2026-12-20T10:05:00.000Z",
};
const famiglia = {
  id: "f1", codice: "FAM-0045", genitoreTutore: "Mariam", villaggio: "Lira", distretto: "Lira", creatoIl: "2026-12-20T10:00:00.000Z",
  consensi: { padrino: false, pubblicazione: false, compleanno: false, salute: false }, ultimoModulo: null, bambini: [grace],
};
const esito = (status: number, corpo: object) => ({ ...corpo, response: new Response(null, { status }) }) as never;

async function apri(pulsante: string, modulo: string) {
  render(
    <MemoryRouter initialEntries={["/amministrazione/famiglie/f1"]}>
      <Routes>
        <Route path="/amministrazione/famiglie/:id" element={<SchedaFamiglia />} />
      </Routes>
    </MemoryRouter>,
  );
  fireEvent.click(await screen.findByText(pulsante));
  return screen.getByRole("form", { name: modulo });
}
const scrivi = (form: HTMLElement, campo: string, value: string) => fireEvent.change(within(form).getByLabelText(campo), { target: { value } });

beforeEach(() => {
  vi.resetAllMocks();
  vi.mocked(api.GET).mockResolvedValue(esito(200, { data: famiglia }));
});
afterEach(cleanup);

describe("modifica di famiglia e bambini (AMM-02)", () => {
  it("corregge i dati della famiglia", async () => {
    vi.mocked(api.PATCH).mockResolvedValue(esito(200, { data: { ...famiglia, genitoreTutore: "Mariam Akello" } }));
    const form = await apri("Modifica la famiglia", "Modifica la famiglia");
    scrivi(form, "Genitore o tutore", " Mariam Akello ");
    fireEvent.submit(form);
    expect(await screen.findByRole("heading", { name: "Mariam Akello" })).toBeInTheDocument();
    expect(api.PATCH).toHaveBeenCalledWith("/api/v1/famiglie/{id}", {
      params: { path: { id: "f1" } },
      body: { genitoreTutore: "Mariam Akello", villaggio: "Lira", distretto: "Lira" },
    });
    expect(screen.queryByRole("form", { name: "Modifica la famiglia" })).not.toBeInTheDocument();
  });

  it("parte dai dati del bambino e un campo facoltativo svuotato si cancella", async () => {
    vi.mocked(api.PATCH).mockResolvedValue(esito(200, { data: grace }));
    const form = await apri("Modifica", "Modifica Grase");
    expect(within(form).getByLabelText("Data di nascita")).toHaveValue("2016-03-12");
    scrivi(form, "Nome", "Grace");
    scrivi(form, "Classe", "");
    fireEvent.submit(form);
    expect(await screen.findByText("Dati salvati.")).toBeInTheDocument();
    expect(api.PATCH).toHaveBeenCalledWith("/api/v1/famiglie/bambini/{bambinoId}", {
      params: { path: { bambinoId: "b1" } },
      body: { nome: "Grace", cognome: "Akello", dataNascita: "2016-03-12", villaggio: "Lira", scuola: null, classe: null, storia: null },
    });
  });

  it("un dato non valido si vede sul campo e il modulo resta aperto", async () => {
    vi.mocked(api.PATCH).mockResolvedValue(esito(400, { error: { detail: "Controlla i campi.", errors: [{ campo: "nome", messaggio: "Il nome è obbligatorio." }] } }));
    const form = await apri("Modifica", "Modifica Grase");
    scrivi(form, "Nome", "");
    fireEvent.submit(form);
    expect(await within(form).findByText("Il nome è obbligatorio.")).toBeInTheDocument();
    expect(form).toBeInTheDocument();
  });

  it("uscita dal programma: chiede data e motivo, poi mostra lo stato e toglie il pulsante (AC-04)", async () => {
    vi.mocked(api.POST).mockResolvedValue(esito(200, { data: {} }));
    const form = await apri("Non più nel programma", "Grase non è più nel programma");
    scrivi(form, "Non è più seguito dal", "2026-12-20");
    scrivi(form, "Motivo", " Trasferita ");
    vi.mocked(api.GET).mockResolvedValue(
      esito(200, { data: { ...famiglia, bambini: [{ ...grace, stato: "uscito", uscitoIl: "2026-12-20", motivoUscita: "Trasferita" }] } }),
    );
    fireEvent.submit(form);
    expect(await screen.findByText("Uscito dal programma il 20 dicembre 2026: Trasferita")).toBeInTheDocument();
    expect(api.POST).toHaveBeenCalledWith("/api/v1/famiglie/bambini/{bambinoId}/uscita", {
      params: { path: { bambinoId: "b1" } },
      body: { data: "2026-12-20", motivo: "Trasferita" },
    });
    expect(screen.queryByText("Non più nel programma")).not.toBeInTheDocument();
    expect(screen.queryByText("Conferma la scheda")).not.toBeInTheDocument();
    expect(screen.getByText("Modifica")).toBeInTheDocument();
  });

  it("un solo modulo aperto alla volta: aggiungere chiude la modifica", async () => {
    await apri("Modifica", "Modifica Grase");
    expect(screen.queryByRole("form", { name: "Aggiungi il bambino" })).not.toBeInTheDocument();
    fireEvent.click(screen.getByText("Aggiungi un bambino"));
    expect(screen.getByRole("form", { name: "Aggiungi il bambino" })).toBeInTheDocument();
    expect(screen.queryByRole("form", { name: "Modifica Grase" })).not.toBeInTheDocument();
  });

  it("annulla chiude senza salvare", async () => {
    const form = await apri("Modifica", "Modifica Grase");
    fireEvent.click(within(form).getByText("Annulla"));
    await waitFor(() => expect(screen.queryByRole("form", { name: "Modifica Grase" })).not.toBeInTheDocument());
    expect(api.PATCH).not.toHaveBeenCalled();
  });
});
