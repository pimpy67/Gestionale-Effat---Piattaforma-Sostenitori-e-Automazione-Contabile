import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import type { ReactNode } from "react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { api } from "../../../servizi/api";
import SchedaFamiglia from "./SchedaFamiglia";

vi.mock("../../../componenti/PaginaGestione", () => ({
  PaginaGestione: ({ children }: { children: ReactNode }) => <>{children}</>,
}));
vi.mock("../../../servizi/api", () => ({ api: { GET: vi.fn(), POST: vi.fn() } }));

const famiglia = {
  id: "f1",
  codice: "FAM-0045",
  genitoreTutore: "Mariam Akello",
  villaggio: "Lira",
  distretto: "Lira",
  creatoIl: "2026-12-20T10:00:00.000Z",
  consensi: { padrino: true, pubblicazione: false, compleanno: false, salute: false },
  ultimoModulo: { id: "m1", firmatoIl: "2026-12-20", raccoltoDa: "Silvia" },
  bambini: [
    {
      id: "b1",
      codice: null,
      nome: "Grace",
      cognome: null,
      dataNascita: "2016-03-14",
      villaggio: "Lira",
      scuola: null,
      classe: null,
      storia: null,
      stato: "attivo",
      uscitoIl: null,
      motivoUscita: null,
      creatoIl: "2026-12-20T10:05:00.000Z",
    },
  ],
};

function mostra() {
  render(
    <MemoryRouter initialEntries={["/amministrazione/famiglie/f1"]}>
      <Routes>
        <Route path="/amministrazione/famiglie/:id" element={<SchedaFamiglia />} />
      </Routes>
    </MemoryRouter>,
  );
}

beforeEach(() => {
  vi.mocked(api.GET).mockReset();
  vi.mocked(api.POST).mockReset();
  vi.mocked(api.GET).mockResolvedValue({ data: famiglia, response: new Response(null, { status: 200 }) } as never);
});

describe("scheda della famiglia (AMM-02)", () => {
  it("mostra i bambini da confermare e il modulo con le sue caselle", async () => {
    mostra();
    expect(await screen.findByText("Mariam Akello")).toBeInTheDocument();
    expect(screen.getByText("Da confermare")).toBeInTheDocument();
    expect(screen.getByText("Conferma la scheda")).toBeInTheDocument();
    expect(screen.getByText("Apri la scansione")).toBeInTheDocument();
    expect(screen.getByText("Modulo firmato il 20 dicembre 2026, raccolto da Silvia.")).toBeInTheDocument();
  });

  it("revoca solo le caselle che valgono (effetto immediato, FR-CON-01)", async () => {
    vi.mocked(api.POST).mockResolvedValue({
      data: { ...famiglia, consensi: { ...famiglia.consensi, padrino: false } },
      response: new Response(null, { status: 201 }),
    } as never);
    mostra();
    // I pulsanti di Ionic sono elementi personalizzati: si trovano dal testo visibile.
    const revoca = await screen.findAllByText("Revoca");
    expect(revoca).toHaveLength(1);
    fireEvent.click(revoca[0]);
    await waitFor(() => expect(api.POST).toHaveBeenCalledWith("/api/v1/famiglie/{id}/revoche", expect.objectContaining({ body: { scopo: "padrino" } })));
    expect(await screen.findByText("Consenso revocato: ha effetto subito.")).toBeInTheDocument();
  });
});
