import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { api } from "../../../servizi/api";
import { FotoBambino, FotoFamiglia } from "./FotoBambino";

vi.mock("../../../servizi/api", () => ({ api: { GET: vi.fn(), POST: vi.fn(), PATCH: vi.fn(), DELETE: vi.fn() } }));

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
        return ok({ items: [{ id: "c1", tipo: "foto", visibilita: "pubblica", nascosto: false, ordine: 0, data: "2026-12-20", pagella: null, creatoIl: scadeTraUnOra }], page: 1, pageSize: 20, totalItems: 1 }) as never;
      }
      return ok({ url: "/api/v1/media/c1/file?chi=x&scadenza=1&firma=abc", scadeAlle: scadeTraUnOra }) as never;
    });
    render(<FotoBambino codice="BAM-0215" />);
    const immagine = await screen.findByRole("img", { name: "Foto del bambino" });
    expect(immagine.getAttribute("src")).toBe("/api/v1/media/c1/file?chi=x&scadenza=1&firma=abc");
  });

  describe("gestione dell'amministratore", () => {
    const foto = (id: string, altro = {}) => ({ id, tipo: "foto", visibilita: "pubblica", nascosto: false, conConsenso: true, prova: false, testo: null, ordine: 0, data: "2026-12-20", pagella: null, creatoIl: scadeTraUnOra, ...altro });
    const conFoto = (items: object[]) =>
      vi.mocked(api.GET).mockImplementation((async (percorso: string) => ok(percorso.endsWith("/contenuti") ? { items, page: 1, pageSize: 100, totalItems: items.length } : { url: "/link", scadeAlle: scadeTraUnOra })) as never);
    const fatto = { response: new Response(null, { status: 204 }) } as never;

    it("nasconde una foto e la mostra di nuovo", async () => {
      conFoto([foto("c1"), foto("c2", { nascosto: true })]);
      vi.mocked(api.PATCH).mockResolvedValue(fatto);
      render(<FotoBambino codice="BAM-0215" gestisci />);
      fireEvent.click(await screen.findByText("Nascondi"));
      await waitFor(() => expect(api.PATCH).toHaveBeenCalledWith("/api/v1/media/{id}", { params: { path: { id: "c1" } }, body: { nascosto: true } }));
      expect(await screen.findByText("Foto nascosta.")).toBeTruthy();
      expect(screen.getByText(/nascosta a tutti tranne che a te/)).toBeTruthy();
      fireEvent.click(screen.getByText("Mostra di nuovo"));
      await waitFor(() => expect(api.PATCH).toHaveBeenLastCalledWith("/api/v1/media/{id}", { params: { path: { id: "c2" } }, body: { nascosto: false } }));
    });

    it("elimina solo dopo la conferma, anche una foto senza consenso, che resta coperta", async () => {
      conFoto([foto("c1", { conConsenso: false })]);
      vi.mocked(api.DELETE).mockResolvedValue(fatto);
      render(<FotoBambino codice="BAM-0215" gestisci />);
      expect(await screen.findByText(/manca il consenso della famiglia/)).toBeTruthy();
      expect(screen.queryByRole("img")).toBeNull();
      expect(api.GET).not.toHaveBeenCalledWith("/api/v1/media/{id}", expect.anything());
      fireEvent.click(screen.getByText("Elimina"));
      expect(api.DELETE).not.toHaveBeenCalled();
      expect(screen.getByText(/non si può recuperare/)).toBeTruthy();
      fireEvent.click(screen.getByText("Sì, elimina per sempre"));
      await waitFor(() => expect(api.DELETE).toHaveBeenCalledWith("/api/v1/media/{id}", { params: { path: { id: "c1" } } }));
      expect(await screen.findByText("Foto eliminata.")).toBeTruthy();
    });

    it("avvisa quando la foto è la prova di un aiuto", async () => {
      conFoto([foto("c1", { prova: true })]);
      render(<FotoBambino codice="BAM-0215" gestisci />);
      fireEvent.click(await screen.findByText("Elimina"));
      expect(screen.getByText(/può tornare da rendicontare/)).toBeTruthy();
    });

    it("chi non è amministratore non ha i pulsanti", async () => {
      conFoto([foto("c1")]);
      render(<FotoBambino codice="BAM-0215" />);
      await screen.findByRole("img");
      expect(screen.queryByText("Nascondi")).toBeNull();
      expect(screen.queryByText("Elimina")).toBeNull();
    });

    it("carica la foto di una famiglia", async () => {
      conFoto([]);
      vi.mocked(api.POST).mockResolvedValue({ data: { id: "c3" }, response: new Response(null, { status: 201 }) } as never);
      const { container } = render(<FotoFamiglia id="f1" />);
      const sezione = within(await screen.findByRole("region", { name: "Foto della famiglia" }));
      expect(sezione.getByText(/le foto della casa da costruire/)).toBeTruthy();
      fireEvent.change(container.querySelector('input[type="file"]')!, { target: { files: [new File([new Uint8Array([0xff, 0xd8, 0xff])], "casa.jpg", { type: "image/jpeg" })] } });
      fireEvent.click(sezione.getByText("Carica la foto"));
      await waitFor(() => expect(api.POST).toHaveBeenCalledWith("/api/v1/famiglie/{id}/contenuti", expect.objectContaining({ params: { path: { id: "f1" } } })));
      expect(await sezione.findByText("Foto caricata.")).toBeTruthy();
    });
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
