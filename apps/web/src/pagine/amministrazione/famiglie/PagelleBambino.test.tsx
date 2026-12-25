import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { api } from "../../../servizi/api";
import { PagelleBambino } from "./PagelleBambino";

vi.mock("../../../servizi/api", () => ({ api: { GET: vi.fn(), POST: vi.fn() } }));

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
        return ok({ items: [{ id: "p1", tipo: "pagella", visibilita: "riservata", nascosto: false, ordine: 0, testo: null, creatoIl: "2026-12-20T10:00:00.000Z" }], page: 1, pageSize: 20, totalItems: 1 }) as never;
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
});
