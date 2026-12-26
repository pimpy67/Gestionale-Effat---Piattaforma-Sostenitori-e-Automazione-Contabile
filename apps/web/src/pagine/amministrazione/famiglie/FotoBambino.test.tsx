import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { api } from "../../../servizi/api";
import { FotoBambino } from "./FotoBambino";

vi.mock("../../../servizi/api", () => ({ api: { GET: vi.fn(), POST: vi.fn() } }));

const ok = (data: unknown) => ({ data, response: new Response(null, { status: 200 }) });
const scadeTraUnOra = new Date(Date.now() + 60 * 60 * 1000).toISOString();

describe("foto di un bambino (FR-FOTO-01, NFR-08)", () => {
  afterEach(cleanup);

  beforeEach(() => {
    vi.mocked(api.GET).mockReset();
    vi.mocked(api.POST).mockReset();
  });

  it("mostra ogni foto con il link firmato che riceve dall'API", async () => {
    vi.mocked(api.GET).mockImplementation(async (percorso: string) => {
      if (percorso === "/api/v1/bambini/{codice}/contenuti") {
        return ok({ items: [{ id: "c1", tipo: "foto", visibilita: "pubblica", nascosto: false, ordine: 0, creatoIl: scadeTraUnOra }], page: 1, pageSize: 20, totalItems: 1 }) as never;
      }
      return ok({ url: "/api/v1/media/c1/file?chi=x&scadenza=1&firma=abc", scadeAlle: scadeTraUnOra }) as never;
    });
    render(<FotoBambino codice="BAM-0215" />);
    const immagine = await screen.findByRole("img", { name: "Foto del bambino" });
    expect(immagine.getAttribute("src")).toBe("/api/v1/media/c1/file?chi=x&scadenza=1&firma=abc");
  });

  it("senza foto visibili lo dice", async () => {
    vi.mocked(api.GET).mockResolvedValue(ok({ items: [], page: 1, pageSize: 20, totalItems: 0 }) as never);
    render(<FotoBambino codice="BAM-0215" />);
    expect(await screen.findByText("Nessuna foto visibile per questo bambino.")).toBeTruthy();
  });

  it("carica una foto con la visibilità scelta e la mostra nell'elenco", async () => {
    vi.mocked(api.GET).mockResolvedValue(ok({ items: [], page: 1, pageSize: 20, totalItems: 0 }) as never);
    vi.mocked(api.POST).mockResolvedValue({ data: { id: "c2" }, response: new Response(null, { status: 201 }) } as never);
    const { container } = render(<FotoBambino codice="BAM-0215" />);
    await screen.findByText("Nessuna foto visibile per questo bambino.");

    const file = new File([new Uint8Array([0xff, 0xd8, 0xff])], "foto.jpg", { type: "image/jpeg" });
    fireEvent.change(container.querySelector('input[type="file"]')!, { target: { files: [file] } });
    // Parte da riservata: pubblica solo se la si sceglie.
    expect(screen.getByLabelText("Visibilità")).toHaveValue("riservata");
    fireEvent.change(screen.getByLabelText("Visibilità"), { target: { value: "pubblica" } });
    fireEvent.click(screen.getByText("Carica la foto"));

    await waitFor(() => expect(api.POST).toHaveBeenCalledTimes(1));
    const [percorso, opzioni] = vi.mocked(api.POST).mock.calls[0] as unknown as [string, { params: { path: { codice: string } }; body: FormData }];
    expect(percorso).toBe("/api/v1/bambini/{codice}/contenuti");
    expect(opzioni.params.path.codice).toBe("BAM-0215");
    expect(opzioni.body.get("visibilita")).toBe("pubblica");
    expect(opzioni.body.get("file")).toBeInstanceOf(File);
    expect(await screen.findByText("Foto caricata.")).toBeTruthy();
    expect(screen.getByLabelText("Visibilità")).toHaveValue("riservata");
  });
});
