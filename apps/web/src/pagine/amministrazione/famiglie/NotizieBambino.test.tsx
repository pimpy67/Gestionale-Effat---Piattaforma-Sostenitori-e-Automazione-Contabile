import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { api } from "../../../servizi/api";
import { NotizieBambino } from "./NotizieBambino";

vi.mock("../../../servizi/api", () => ({ api: { GET: vi.fn(), POST: vi.fn() } }));

const ok = (data: unknown, status = 200) => ({ data, response: new Response(null, { status }) });

describe("notizie di un bambino (PRD cap. 13, AC-04)", () => {
  beforeEach(() => {
    vi.mocked(api.GET).mockReset();
    vi.mocked(api.POST).mockReset();
  });
  afterEach(cleanup);

  it("mostra le notizie che riceve, chiedendo solo quelle di tipo notizia", async () => {
    vi.mocked(api.GET).mockResolvedValue(
      ok({
        items: [{ id: "n1", tipo: "notizia", visibilita: "riservata", nascosto: false, ordine: 0, testo: "Grace ha imparato a leggere.", data: "2026-12-20", pagella: null, creatoIl: "2026-12-20T10:00:00.000Z" }],
        page: 1,
        pageSize: 20,
        totalItems: 1,
      }) as never,
    );
    render(<NotizieBambino codice="BAM-0215" />);
    expect(await screen.findByText("Grace ha imparato a leggere.")).toBeTruthy();
    const [, opzioni] = vi.mocked(api.GET).mock.calls[0] as unknown as [string, { params: { query: { tipo: string } } }];
    expect(opzioni.params.query.tipo).toBe("notizia");
  });

  it("senza notizie lo dice", async () => {
    vi.mocked(api.GET).mockResolvedValue(ok({ items: [], page: 1, pageSize: 20, totalItems: 0 }) as never);
    render(<NotizieBambino codice="BAM-0215" />);
    expect(await screen.findByText("Nessuna notizia per questo bambino.")).toBeTruthy();
  });

  it("scrive una notizia senza spazi attorno e poi la ricarica", async () => {
    vi.mocked(api.GET).mockResolvedValue(ok({ items: [], page: 1, pageSize: 20, totalItems: 0 }) as never);
    vi.mocked(api.POST).mockResolvedValue(ok({ id: "n2" }, 201) as never);
    render(<NotizieBambino codice="BAM-0215" />);
    await screen.findByText("Nessuna notizia per questo bambino.");

    const salva = screen.getByText("Salva la notizia");
    expect(salva.closest("ion-button")?.hasAttribute("disabled") ?? false).toBe(true);

    fireEvent.change(screen.getByLabelText("Scrivi una notizia per il padrino"), { target: { value: "  Grace sta bene.  " } });
    fireEvent.click(screen.getByText("Salva la notizia"));

    await waitFor(() => expect(api.POST).toHaveBeenCalledTimes(1));
    const [percorso, opzioni] = vi.mocked(api.POST).mock.calls[0] as unknown as [string, { params: { path: { codice: string } }; body: { testo: string } }];
    expect(percorso).toBe("/api/v1/bambini/{codice}/notizie");
    expect(opzioni.params.path.codice).toBe("BAM-0215");
    expect(opzioni.body).toEqual({ testo: "Grace sta bene." });
    expect(await screen.findByText("Notizia salvata.")).toBeTruthy();
  });
});
