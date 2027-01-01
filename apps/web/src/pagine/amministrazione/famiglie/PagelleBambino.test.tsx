import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { api } from "../../../servizi/api";
import { PagelleBambino } from "./PagelleBambino";

vi.mock("../../../servizi/api", () => ({ api: { GET: vi.fn(), POST: vi.fn(), PATCH: vi.fn() } }));

const ok = (data: unknown, status = 200) => ({ data, response: new Response(null, { status }) });

describe("pagelle di un bambino (PRD cap. 13, AC-01)", () => {
  beforeEach(() => {
    vi.mocked(api.GET).mockReset();
    vi.mocked(api.POST).mockReset();
  });
  afterEach(cleanup);

  it("elenca le pagelle e apre quella scelta con il suo link firmato", async () => {
    vi.mocked(api.GET).mockImplementation(async (percorso: string) => {
      if (percorso === "/api/v1/bambini/{codice}/contenuti") {
        return ok({ items: [{ id: "p1", tipo: "pagella", visibilita: "riservata", nascosto: false, ordine: 0, testo: null, data: "2026-12-20", pagella: null, creatoIl: "2026-12-20T10:00:00.000Z" }], page: 1, pageSize: 20, totalItems: 1 }) as never;
      }
      return ok({ url: "/api/v1/media/p1/file?firma=abc", scadeAlle: "2026-12-25T12:00:00.000Z" }) as never;
    });
    const apri = vi.spyOn(window, "open").mockReturnValue(null);
    render(<PagelleBambino codice="BAM-0215" />);
    fireEvent.click(await screen.findByText("Apri la pagella"));
    await waitFor(() => expect(apri).toHaveBeenCalledWith("/api/v1/media/p1/file?firma=abc", "_blank", "noopener"));
    apri.mockRestore();
  });

  it("carica un PDF come pagella", async () => {
    vi.mocked(api.GET).mockResolvedValue(ok({ items: [], page: 1, pageSize: 20, totalItems: 0 }) as never);
    vi.mocked(api.POST).mockResolvedValue(ok({ id: "p2" }, 201) as never);
    const { container } = render(<PagelleBambino codice="BAM-0215" />);
    await screen.findByText("Nessuna pagella per questo bambino.");

    const file = new File([new Uint8Array([0x25, 0x50, 0x44, 0x46])], "pagella.pdf", { type: "application/pdf" });
    fireEvent.change(container.querySelector('input[type="file"]')!, { target: { files: [file] } });
    fireEvent.click(screen.getByText("Carica la pagella"));

    await waitFor(() => expect(api.POST).toHaveBeenCalledTimes(1));
    const [percorso, opzioni] = vi.mocked(api.POST).mock.calls[0] as unknown as [string, { params: { path: { codice: string } }; body: FormData }];
    expect(percorso).toBe("/api/v1/bambini/{codice}/pagelle");
    expect(opzioni.params.path.codice).toBe("BAM-0215");
    expect(opzioni.body.get("file")).toBeInstanceOf(File);
    expect(await screen.findByText("Pagella caricata.")).toBeTruthy();
  });

  describe("data e dati della pagella (FR-FOTO-02)", () => {
    const voti = [
      { materia: "Matematica", voto: 65, massimo: 100 },
      { materia: "Lettura", voto: 40, massimo: 50 },
    ];
    const prima = { id: "p1", tipo: "pagella", visibilita: "riservata", nascosto: false, ordine: 0, testo: null, data: "2025-04-25", creatoIl: "2027-01-01T10:00:00.000Z", pagella: { anno: 2025, trimestre: 1, classe: "Middle", posizione: null, alunni: null, commento: null, voti, totale: { punti: 105, massimo: 150 } } };
    const seconda = { ...prima, id: "p2", data: "2025-08-15", pagella: null };
    beforeEach(() => {
      vi.mocked(api.PATCH).mockReset().mockResolvedValue(ok(undefined, 204) as never);
      vi.mocked(api.GET).mockResolvedValue(ok({ items: [prima, seconda], page: 1, pageSize: 20, totalItems: 2 }) as never);
    });
    const mandato = () => (vi.mocked(api.PATCH).mock.calls[0] as unknown as [string, { params: { path: { id: string } }; body: unknown }])[1];

    it("mostra trimestre, totale e data vera, e la data si corregge", async () => {
      render(<PagelleBambino codice="BAM-0215" />);
      expect(await screen.findByText(/1° trimestre 2025 · 105 su 150/)).toBeTruthy();
      expect(screen.getByText(/25 aprile 2025/)).toBeTruthy();
      fireEvent.click(screen.getAllByText("Correggi la data")[1]!);
      fireEvent.change(screen.getByLabelText("Data: Pagella 2"), { target: { value: "2025-08-14" } });
      fireEvent.click(screen.getByText("Salva la data"));
      await waitFor(() => expect(api.PATCH).toHaveBeenCalledTimes(1));
      expect(mandato()).toEqual({ params: { path: { id: "p2" } }, body: { data: "2025-08-14" } });
    });

    it("propone le materie di un'altra pagella e salva solo quelle con il voto", async () => {
      render(<PagelleBambino codice="BAM-0215" />);
      fireEvent.click(await screen.findByText("Scrivi i dati"));
      expect(screen.getByLabelText("Materia 1")).toHaveValue("Matematica");
      expect(screen.getByLabelText("Voto 1")).toHaveValue(null);
      const scrivi = (campo: string, value: string) => fireEvent.change(screen.getByLabelText(campo), { target: { value } });
      scrivi("Anno", "2025");
      scrivi("Trimestre", "2");
      scrivi("Classe", "Middle");
      scrivi("Posizione in classe", "4");
      scrivi("Numero di alunni", "40");
      scrivi("Voto 1", "93");
      fireEvent.submit(screen.getByRole("form", { name: "Dati della pagella" }));
      await waitFor(() => expect(api.PATCH).toHaveBeenCalledTimes(1));
      expect(mandato()).toEqual({
        params: { path: { id: "p2" } },
        body: { pagella: { anno: 2025, trimestre: 2, classe: "Middle", posizione: 4, alunni: 40, commento: null, voti: [{ materia: "Matematica", voto: 93, massimo: 100 }] } },
      });
      await waitFor(() => expect(screen.queryByRole("form")).toBeNull());
    });
  });
});
