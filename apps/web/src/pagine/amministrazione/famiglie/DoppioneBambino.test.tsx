import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { api } from "../../../servizi/api";
import { FormBambino } from "./FormBambino";

// I campi di Ionic non funzionano in jsdom: qui basta un campo normale con la stessa etichetta.
vi.mock("../../../componenti/CampoTesto", () => ({
  CampoTesto: ({ etichetta, valore, cambia }: { etichetta: string; valore: string; cambia: (v: string) => void }) => (
    <label>
      {etichetta}
      <input value={valore} onChange={(e) => cambia(e.target.value)} />
    </label>
  ),
}));
vi.mock("../../../servizi/api", () => ({ api: { POST: vi.fn() } }));

const AVVISO = "Possibile doppione: stesso nome e stessa data di nascita di Grace (BAM-0102).";
const esito = (status: number, corpo: object) => ({ ...corpo, response: new Response(null, { status }) }) as never;
const salvato = vi.fn();
const scrivi = (campo: string, value: string) => fireEvent.change(screen.getByLabelText(campo), { target: { value } });
const conferme = () => (vi.mocked(api.POST).mock.calls as unknown as [string, { body: { confermaDoppione?: boolean } }][]).map((chiamata) => chiamata[1].body.confermaDoppione);

async function finoAllAvviso() {
  vi.mocked(api.POST).mockResolvedValue(esito(409, { error: { detail: AVVISO } }));
  render(<FormBambino famigliaId="f1" salvato={salvato} />);
  scrivi("Nome", "Grace");
  scrivi("Data di nascita", "2016-03-14");
  scrivi("Villaggio", "Lira");
  fireEvent.submit(screen.getByRole("form"));
  expect(await screen.findByText(AVVISO)).toBeInTheDocument();
}

beforeEach(() => {
  vi.resetAllMocks();
});
afterEach(cleanup);

describe("possibile doppione (AMM-02 AC-03)", () => {
  it("avvisa e aggiunge solo dopo la conferma", async () => {
    await finoAllAvviso();
    expect(salvato).not.toHaveBeenCalled();
    vi.mocked(api.POST).mockResolvedValue(esito(201, { data: {} }));
    fireEvent.click(screen.getByText("È un altro bambino: aggiungi"));
    await vi.waitFor(() => expect(salvato).toHaveBeenCalledOnce());
    expect(conferme()).toEqual([undefined, true]);
  });

  it("se cambia il nome la conferma sparisce e il controllo si rifà", async () => {
    await finoAllAvviso();
    scrivi("Nome", "Joseph");
    expect(screen.queryByText(AVVISO)).not.toBeInTheDocument();
    expect(screen.queryByText("È un altro bambino: aggiungi")).not.toBeInTheDocument();
    fireEvent.submit(screen.getByRole("form"));
    expect(await screen.findByText(AVVISO)).toBeInTheDocument();
    expect(conferme()).toEqual([undefined, undefined]);
  });
});
