import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { api } from "../../../servizi/api";
import { ChecklistCategoria } from "./ChecklistCategoria";

// I campi di Ionic non funzionano in jsdom: qui basta un campo normale con la stessa etichetta.
vi.mock("../../../componenti/CampoTesto", () => ({
  CampoTesto: ({ etichetta, valore, cambia }: { etichetta: string; valore: string; cambia: (v: string) => void }) => (
    <label>
      {etichetta}
      <input value={valore} onChange={(e) => cambia(e.target.value)} />
    </label>
  ),
}));
vi.mock("../../../servizi/api", () => ({ api: { POST: vi.fn(), PATCH: vi.fn(), DELETE: vi.fn() } }));

const esito = (status: number, corpo: object = {}) => ({ ...corpo, response: new Response(null, { status }) }) as never;
const VOCI = "/api/v1/categorie/{id}/voci-checklist";
const VOCE = `${VOCI}/{voceId}`;
const foto = { id: "v1", nome: "Foto della consegna", ordine: 0 };
const contratto = { id: "v2", nome: "Contratto", ordine: 0 };
const fattura = { id: "v3", nome: "Fattura", ordine: 3 };
const ricarica = vi.fn(async () => {});
const mostra = (voci = [foto, contratto, fattura]) => render(<ChecklistCategoria categoriaId="c1" voci={voci} ricarica={ricarica} />);
const percorso = (voceId: string) => ({ params: { path: { id: "c1", voceId } } });

beforeEach(() => {
  vi.clearAllMocks();
  vi.mocked(api.POST).mockResolvedValue(esito(201));
  vi.mocked(api.PATCH).mockResolvedValue(esito(200));
  vi.mocked(api.DELETE).mockResolvedValue(esito(204));
});
afterEach(cleanup);

describe("checklist della categoria (FR-INT-03)", () => {
  it("aggiunge una voce in fondo e svuota il campo", async () => {
    mostra();
    const campo = screen.getByLabelText("Nuova prova richiesta");
    fireEvent.change(campo, { target: { value: " Ricevuta " } });
    fireEvent.submit(screen.getByRole("form"));
    await waitFor(() => expect(ricarica).toHaveBeenCalledTimes(1));
    expect(api.POST).toHaveBeenCalledWith(VOCI, { params: { path: { id: "c1" } }, body: { nome: "Ricevuta", ordine: 4 } });
    expect(campo).toHaveValue("");
  });

  it("una voce vuota non parte", () => {
    mostra([]);
    fireEvent.submit(screen.getByRole("form"));
    expect(api.POST).not.toHaveBeenCalled();
    expect(screen.getByText("Nessuna prova richiesta.")).toBeInTheDocument();
  });

  it("sposta una voce anche se due hanno lo stesso ordine, e salva solo quelle cambiate", async () => {
    mostra();
    fireEvent.click(screen.getByLabelText("Sposta su: Contratto"));
    await waitFor(() => expect(ricarica).toHaveBeenCalledTimes(1));
    expect(vi.mocked(api.PATCH).mock.calls).toEqual([
      [VOCE, { ...percorso("v2"), body: { ordine: 1 } }],
      [VOCE, { ...percorso("v1"), body: { ordine: 2 } }],
    ]);
  });

  it("toglie una voce", async () => {
    mostra();
    fireEvent.click(screen.getByLabelText("Togli: Fattura"));
    await waitFor(() => expect(ricarica).toHaveBeenCalledTimes(1));
    expect(api.DELETE).toHaveBeenCalledWith(VOCE, percorso("v3"));
  });

  it("se una prova usa già la voce mostra il motivo", async () => {
    vi.mocked(api.DELETE).mockResolvedValue(esito(409, { error: { detail: "La voce è già usata da una prova: non si può cancellare." } }));
    mostra();
    fireEvent.click(screen.getByLabelText("Togli: Foto della consegna"));
    expect(await screen.findByRole("alert")).toHaveTextContent("già usata da una prova");
    expect(ricarica).not.toHaveBeenCalled();
  });
});
