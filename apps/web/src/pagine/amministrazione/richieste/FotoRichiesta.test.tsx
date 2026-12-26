import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { api } from "../../../servizi/api";
import { FotoRichiesta } from "./FotoRichiesta";

vi.mock("../../../servizi/api", () => ({ api: { GET: vi.fn(), PATCH: vi.fn() } }));

const ok = (data: unknown) => ({ data, response: new Response(null, { status: 200 }) }) as never;
const foto = (...posizioni: (number | null)[]) => ({ consensoPubblicazione: true, foto: posizioni.map((posizione, i) => ({ id: `f${i + 1}`, posizione })) });

function mostra(dati: object, props = {}) {
  vi.mocked(api.GET).mockImplementation(((rotta: string, opzioni: { params: { path: { id: string } } }) =>
    Promise.resolve(ok(rotta === "/api/v1/media/{id}" ? { url: `/file/${opzioni.params.path.id}`, scadeAlle: new Date(Date.now() + 600_000).toISOString() } : dati))) as never);
  render(<FotoRichiesta richiestaId="r1" modificabile perFamiglia={false} {...props} />);
}
const inviate = () => vi.mocked(api.PATCH).mock.calls.map((c) => (c as unknown as [string, { body: { contenutoIds: string[] } }])[1].body.contenutoIds);

beforeEach(() => {
  vi.resetAllMocks();
});
afterEach(cleanup);

describe("foto di una richiesta (AMM-01 AC-06, FR-FOTO-01)", () => {
  it("mostra le scelte nell'ordine della vetrina, con la copertina per prima", async () => {
    mostra(foto(2, null, 1));
    const scelte = within(await screen.findByRole("list", { name: "Foto in vetrina" }));
    expect((await scelte.findAllByRole("img")).map((i) => i.getAttribute("src"))).toEqual(["/file/f3", "/file/f1"]);
    expect(within(scelte.getAllByRole("listitem")[0]!).getByText("Copertina")).toBeInTheDocument();
    expect(await within(screen.getByRole("list", { name: "Altre foto pubbliche" })).findByRole("img", { name: "Foto 2" })).toBeInTheDocument();
  });

  it("aggiunge in fondo, sposta, cambia copertina e toglie", async () => {
    mostra(foto(1, 2, 3, null));
    vi.mocked(api.PATCH).mockResolvedValue(ok(foto(1, 2, 3, null)));
    // Ionic sposta l'etichetta dentro il pulsante: qui si cerca per foto e per scritta.
    const premi = async (testo: string, numero: number) => {
      const riquadro = (await screen.findByRole("img", { name: `Foto ${numero}` })).closest("li")!;
      const prima = inviate().length;
      await vi.waitFor(() => {
        if (inviate().length === prima) fireEvent.click(within(riquadro).getByText(testo));
        expect(inviate()).toHaveLength(prima + 1);
      });
      await vi.waitFor(() => expect(vi.mocked(api.PATCH).mock.settledResults).toHaveLength(prima + 1));
    };
    await premi("Aggiungi", 4);
    await premi("Usa come copertina", 3);
    await premi("Sposta prima", 3);
    await premi("Sposta dopo", 1);
    await premi("Togli", 2);
    expect(inviate()).toEqual([["f1", "f2", "f3", "f4"], ["f3", "f1", "f2"], ["f1", "f3", "f2"], ["f2", "f1", "f3"], ["f1", "f3"]]);
  });

  it("senza consenso alla pubblicazione lo spiega e non propone foto", async () => {
    mostra({ consensoPubblicazione: false, foto: [] });
    expect(await screen.findByText(/non ha dato il consenso alla pubblicazione/)).toBeInTheDocument();
    expect(screen.queryByRole("list")).not.toBeInTheDocument();
  });

  it("se la richiesta non è più in bozza le foto si guardano soltanto", async () => {
    mostra(foto(1, null), { modificabile: false });
    expect(await screen.findByRole("img", { name: "Foto 1" })).toBeInTheDocument();
    expect(screen.queryByText("Togli")).not.toBeInTheDocument();
    expect(screen.queryByText("Altre foto pubbliche")).not.toBeInTheDocument();
  });
});
