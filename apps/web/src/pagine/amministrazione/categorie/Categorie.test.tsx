import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import type { ReactNode } from "react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { api } from "../../../servizi/api";
import Categorie from "./Categorie";

vi.mock("../../../componenti/PaginaGestione", () => ({
  PaginaGestione: ({ children }: { children: ReactNode }) => <>{children}</>,
}));
// I campi di Ionic non funzionano in jsdom: qui basta un campo normale con la stessa etichetta.
vi.mock("../../../componenti/CampoTesto", () => ({
  CampoTesto: ({ etichetta, valore, cambia, errore }: { etichetta: string; valore: string; cambia: (v: string) => void; errore?: string }) => (
    <label>
      {etichetta}
      <input value={valore} onChange={(e) => cambia(e.target.value)} />
      {errore && <span>{errore}</span>}
    </label>
  ),
}));
vi.mock("@ionic/react", async (originale) => ({ ...(await originale<object>()), useIonViewWillEnter: vi.fn() }));
vi.mock("../../../servizi/api", () => ({ api: { GET: vi.fn(), POST: vi.fn() } }));

const base = { gruppo: null, capitoloId: "cap1", vociChecklist: [] };
const categorie = [
  { ...base, id: "c1", nome: "Materassi", tipo: "voce_fissa", costoListinoCentesimi: 3050, inVetrina: true },
  { ...base, id: "c2", nome: "Casa", tipo: "richiesta_personale", costoListinoCentesimi: null, inVetrina: false },
];

function risponde(data: unknown) {
  vi.mocked(api.GET).mockResolvedValue({ data, response: new Response(null, { status: 200 }) } as never);
}

function mostra() {
  render(
    <MemoryRouter>
      <Routes>
        <Route path="/" element={<Categorie />} />
        <Route path="/amministrazione/categorie/:id" element={<p>scheda</p>} />
      </Routes>
    </MemoryRouter>,
  );
}

beforeEach(() => vi.mocked(api.GET).mockReset());
afterEach(cleanup);

describe("elenco delle categorie (FR-CAT-01)", () => {
  it("mostra tipo, costo in euro e visibilità, e chiede anche le nascoste", async () => {
    risponde(categorie);
    mostra();

    const materassi = within(await screen.findByRole("row", { name: /Materassi/ }));
    expect(materassi.getByRole("link", { name: "Materassi" })).toHaveAttribute("href", "/amministrazione/categorie/c1");
    expect(materassi.getByText("Voce fissa")).toBeInTheDocument();
    expect(materassi.getByText(/30,50\s€/)).toBeInTheDocument();
    expect(materassi.getByText("Visibile")).toBeInTheDocument();

    const casa = within(screen.getByRole("row", { name: /Casa/ }));
    expect(casa.getByText("Importo libero")).toBeInTheDocument();
    expect(casa.getByText("Nascosta")).toBeInTheDocument();

    expect(api.GET).toHaveBeenCalledWith("/api/v1/categorie", { params: { query: { nascoste: true } } });
  });

  it("crea una categoria con il suo capitolo e apre la scheda", async () => {
    vi.mocked(api.GET).mockImplementation((async (rotta: string) => ({
      data: rotta === "/api/v1/capitoli" ? [{ id: "cap1", nome: "Aiuto famiglie" }] : categorie,
      response: new Response(null, { status: 200 }),
    })) as never);
    vi.mocked(api.POST).mockReset().mockResolvedValue({ data: { ...categorie[0], id: "c9" }, response: new Response(null, { status: 201 }) } as never);
    mostra();
    fireEvent.click(screen.getByText("Nuova categoria"));
    await screen.findByRole("option", { name: "Aiuto famiglie" });

    // Senza nome e capitolo non parte.
    fireEvent.submit(screen.getByRole("form"));
    expect(screen.getByText("Scrivi il nome della categoria.")).toBeInTheDocument();
    expect(screen.getByText("Scegli il capitolo della categoria.")).toBeInTheDocument();
    expect(api.POST).not.toHaveBeenCalled();

    fireEvent.change(screen.getByLabelText(/^Nome/), { target: { value: " Capre " } });
    fireEvent.change(screen.getByLabelText("Tipo"), { target: { value: "voce_fissa" } });
    fireEvent.change(screen.getByLabelText("Capitolo di imputazione"), { target: { value: "cap1" } });
    fireEvent.change(screen.getByLabelText(/Costo di listino in euro/), { target: { value: "45" } });
    fireEvent.submit(screen.getByRole("form"));
    expect(await screen.findByText("scheda")).toBeInTheDocument();
    expect(api.POST).toHaveBeenCalledWith("/api/v1/categorie", {
      body: { nome: "Capre", gruppo: null, tipo: "voce_fissa", costoListinoCentesimi: 4500, capitoloId: "cap1", inVetrina: true, adozione: false, frase: null, inEvidenzaFinoAl: null },
    });
  });

  it("senza categorie dice che sono zero e non mostra la tabella", async () => {
    risponde([]);
    mostra();
    expect(await screen.findByText("Categorie: 0")).toBeInTheDocument();
    expect(screen.queryByRole("table")).not.toBeInTheDocument();
  });

  it("se l'API rifiuta mostra l'errore", async () => {
    vi.mocked(api.GET).mockResolvedValue({ error: { status: 403 }, response: new Response(null, { status: 403 }) } as never);
    mostra();
    expect(await screen.findByRole("alert")).toBeInTheDocument();
    expect(screen.queryByRole("table")).not.toBeInTheDocument();
  });
});
