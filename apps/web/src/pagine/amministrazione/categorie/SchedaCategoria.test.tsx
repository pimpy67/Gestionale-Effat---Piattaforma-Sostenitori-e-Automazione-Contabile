import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import type { ReactNode } from "react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { api } from "../../../servizi/api";
import SchedaCategoria from "./SchedaCategoria";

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
vi.mock("@ionic/react", async (originale) => ({
  ...(await originale<object>()),
  IonAlert: ({ isOpen, buttons }: { isOpen: boolean; buttons: { text: string; handler?: () => void }[] }) =>
    isOpen ? <button onClick={buttons[1].handler}>conferma cancellazione</button> : null,
}));
vi.mock("../../../servizi/api", () => ({ api: { GET: vi.fn(), PATCH: vi.fn(), POST: vi.fn(), DELETE: vi.fn() } }));

const materassi = { id: "c1", nome: "Materassi", tipo: "voce_fissa", gruppo: null, costoListinoCentesimi: 3000, capitoloId: "cap1", inVetrina: true, vociChecklist: [] };
const esito = (status: number, corpo: object) => ({ ...corpo, response: new Response(null, { status }) }) as never;
const percorso = { params: { path: { id: "c1" } } };

function mostra(id = "c1") {
  render(
    <MemoryRouter initialEntries={[`/amministrazione/categorie/${id}`]}>
      <Routes>
        <Route path="/amministrazione/categorie/:id" element={<SchedaCategoria />} />
        <Route path="/amministrazione/categorie" element={<p>elenco</p>} />
      </Routes>
    </MemoryRouter>,
  );
}
const scriviCosto = async (valore: string) => fireEvent.change(await screen.findByLabelText(/Costo di listino in euro/), { target: { value: valore } });
const salva = () => fireEvent.submit(screen.getByRole("form", { name: "Scheda categoria" }));

beforeEach(() => {
  vi.resetAllMocks();
  vi.mocked(api.GET).mockImplementation((async (rotta: string) => esito(200, { data: rotta === "/api/v1/capitoli" ? [{ id: "cap1", nome: "Aiuto famiglie" }] : [materassi] })) as never);
});
afterEach(cleanup);

describe("scheda della categoria (FR-CAT-01, FR-INT-04)", () => {
  it("salva il costo in centesimi", async () => {
    vi.mocked(api.PATCH).mockResolvedValue(esito(200, { data: { ...materassi, costoListinoCentesimi: 3550 } }));
    mostra();
    await scriviCosto("35,50");
    salva();
    expect(await screen.findByText("Modifiche salvate.")).toBeInTheDocument();
    expect(api.PATCH).toHaveBeenCalledWith("/api/v1/categorie/{id}", {
      ...percorso,
      body: { nome: "Materassi", gruppo: null, tipo: "voce_fissa", costoListinoCentesimi: 3550, capitoloId: "cap1", inVetrina: true, adozione: false, frase: null, inEvidenzaFinoAl: null },
    });
  });

  it("costo vuoto vuol dire importo libero", async () => {
    vi.mocked(api.PATCH).mockResolvedValue(esito(200, { data: { ...materassi, costoListinoCentesimi: null } }));
    mostra();
    await scriviCosto("");
    salva();
    await waitFor(() => expect(api.PATCH).toHaveBeenCalledWith("/api/v1/categorie/{id}", expect.objectContaining({ body: expect.objectContaining({ costoListinoCentesimi: null }) })));
  });

  it.each(["trenta", "0"])("un costo non valido (%s) non parte", async (costo) => {
    mostra();
    await scriviCosto(costo);
    salva();
    expect(await screen.findByText(/Scrivi un importo maggiore di zero/)).toBeInTheDocument();
    expect(api.PATCH).not.toHaveBeenCalled();
  });

  it("cancella solo dopo la conferma e torna all'elenco", async () => {
    vi.mocked(api.DELETE).mockResolvedValue(esito(204, {}));
    mostra();
    fireEvent.click(await screen.findByText("Cancella"));
    expect(api.DELETE).not.toHaveBeenCalled();
    fireEvent.click(await screen.findByText("conferma cancellazione"));
    expect(await screen.findByText("elenco")).toBeInTheDocument();
    expect(api.DELETE).toHaveBeenCalledWith("/api/v1/categorie/{id}", percorso);
  });

  it("se la categoria è già usata mostra il motivo e resta sulla scheda", async () => {
    vi.mocked(api.DELETE).mockResolvedValue(esito(409, { error: { detail: "La categoria è già stata usata: si può solo nasconderla dalla vetrina." } }));
    mostra();
    fireEvent.click(await screen.findByText("Cancella"));
    fireEvent.click(await screen.findByText("conferma cancellazione"));
    expect(await screen.findByRole("alert")).toHaveTextContent("si può solo nasconderla");
    expect(screen.getByRole("form", { name: "Scheda categoria" })).toBeInTheDocument();
  });

  it("carica la foto solo con la conferma della liberatoria (FR-CAT-02)", async () => {
    vi.mocked(api.POST).mockResolvedValue(esito(204, {}));
    mostra();
    fireEvent.change(await screen.findByLabelText(/Scegli una foto/), { target: { files: [new File(["x"], "materasso.jpg", { type: "image/jpeg" })] } });
    fireEvent.click(screen.getByText("Carica la foto"));
    expect(api.POST).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole("checkbox", { name: /liberatoria/ }));
    await waitFor(() => expect(screen.getByText("Carica la foto")).not.toHaveAttribute("disabled", "true"));
    fireEvent.click(screen.getByText("Carica la foto"));
    await waitFor(() => expect(api.POST).toHaveBeenCalledWith("/api/v1/categorie/{id}/foto", expect.objectContaining(percorso)));
  });

  it("mette in evidenza fino a una data, con una frase (FR-CAT-02)", async () => {
    vi.mocked(api.PATCH).mockResolvedValue(esito(200, { data: materassi }));
    mostra();
    fireEvent.change(await screen.findByLabelText("Frase per la vetrina"), { target: { value: " Dormire all'asciutto. " } });
    fireEvent.change(screen.getByLabelText("In evidenza fino al"), { target: { value: "2027-01-31" } });
    salva();
    await waitFor(() =>
      expect(api.PATCH).toHaveBeenCalledWith("/api/v1/categorie/{id}", expect.objectContaining({ body: expect.objectContaining({ frase: "Dormire all'asciutto.", inEvidenzaFinoAl: "2027-01-31" }) })),
    );
  });

  it("avvisa se la categoria non esiste più", async () => {
    mostra("altra");
    expect(await screen.findByRole("alert")).toHaveTextContent("non esiste più");
  });
});
