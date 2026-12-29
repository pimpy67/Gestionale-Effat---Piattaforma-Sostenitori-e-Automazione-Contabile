import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import type { ReactNode } from "react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { api } from "../../../servizi/api";
import ElencoVoce from "./ElencoVoce";
import VistaInsieme from "./VistaInsieme";

let ruoli: string[];
vi.mock("../../../sessione/ContestoSessione", () => ({ useSessione: () => ({ stato: { fase: "autenticato", profilo: { ruoli, permessi: [] } } }) }));
vi.mock("../../../componenti/PaginaGestione", () => ({ PaginaGestione: ({ children }: { children: ReactNode }) => <>{children}</> }));
vi.mock("@ionic/react", async (originale) => ({
  ...(await originale<object>()),
  useIonViewWillEnter: vi.fn(),
  IonButton: ({ children, ...r }: { children: ReactNode; disabled?: boolean; onClick?: () => void; type?: "submit" }) => (
    <button type={r.type ?? "button"} disabled={r.disabled} onClick={r.onClick}>
      {children}
    </button>
  ),
}));
vi.mock("../../../servizi/api", () => ({ api: { GET: vi.fn() } }));

const n = (voce: string, gruppo: string, numero: number, totaleCentesimi: number | null = null, su: number | null = null) => ({ voce, gruppo, numero, totaleCentesimi, su });
const perTipo = [{ categoriaId: "c1", nome: "Carrozzina", stati: [{ stato: "pagato", numero: 2 }, { stato: "rendicontato", numero: 0 }] }];
let numeri: object[];
const riga = { tipo: "bambino", id: "BAM-0001", titolo: "Grace", dettaglio: "BAM-0001 · Ayago", data: null, importoCentesimi: null };

beforeEach(() => {
  vi.clearAllMocks();
  ruoli = ["amministratore"];
  numeri = [n("segnalazioni", "controllo", 3), n("donazioni_confermate", "donazioni", 2, 18050), n("interventi_pagato", "aiuti", 2), n("ospiti_sostenitori", "persone", 1, null, 4)];
  vi.mocked(api.GET).mockImplementation(((rotta: string) => {
    const corpo = rotta === "/api/v1/vista-insieme" ? { dal: "", al: "", numeri, interventiPerTipo: perTipo } : rotta.endsWith("/csv") ? new Blob(["x"]) : { items: [riga, { ...riga, tipo: null, id: null, titolo: "Anna", importoCentesimi: 5000 }], page: 1, pageSize: 20, totalItems: 2 };
    return Promise.resolve({ data: corpo, response: new Response(null, { status: 200 }) });
  }) as never);
});
afterEach(cleanup);
const mostra = (percorso: string) =>
  render(
    <MemoryRouter initialEntries={[percorso]}>
      <Routes>
        <Route path="/amministrazione/vista-insieme" element={<VistaInsieme />} />
        <Route path="/amministrazione/vista-insieme/:voce" element={<ElencoVoce />} />
      </Routes>
    </MemoryRouter>,
  );

describe("vista d'insieme (AMM-07)", () => {
  it("ogni numero apre il suo elenco, con lo stesso periodo", async () => {
    mostra("/amministrazione/vista-insieme");
    fireEvent.change(await screen.findByLabelText("Dal"), { target: { value: "2026-03-01" } });
    fireEvent.change(screen.getByLabelText("Al"), { target: { value: "2026-03-31" } });
    fireEvent.click(screen.getByRole("button", { name: "Aggiorna" }));
    const link = await screen.findByRole("link", { name: /180,50.*Donazioni confermate/ });
    await waitFor(() => expect(link).toHaveAttribute("href", "/amministrazione/vista-insieme/donazioni_confermate?dal=2026-03-01&al=2026-03-31"));
    expect(screen.getByText("su 4")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Carrozzina, Pagati: 2, apri l'elenco" }).getAttribute("href")).toContain("interventi_pagato?");
    expect(screen.queryByRole("link", { name: /Rendicontati/ })).not.toBeInTheDocument(); // zero non si apre
  });

  it("il volontario vede i numeri, ma non apre gli elenchi e non sceglie il periodo (AC-06)", async () => {
    ruoli = ["volontario"];
    numeri = [n("interventi_pagato", "aiuti", 2)];
    mostra("/amministrazione/vista-insieme");
    expect(await screen.findByText("Aiuti pagati")).toBeInTheDocument();
    expect(screen.queryByRole("link")).not.toBeInTheDocument();
    expect(screen.queryByLabelText("Dal")).not.toBeInTheDocument();
  });

  it("dall'elenco si apre la scheda e si scarica il file CSV (AC-05)", async () => {
    const crea = vi.fn(() => "blob:x");
    Object.assign(URL, { createObjectURL: crea, revokeObjectURL: vi.fn() });
    const clic = vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(() => {});
    mostra("/amministrazione/vista-insieme/bambini_con_sostenitore?dal=2026-01-01&al=2026-12-31");
    expect(await screen.findByRole("link", { name: "Grace" })).toHaveAttribute("href", "/amministrazione/bambini/BAM-0001");
    expect(screen.queryByRole("link", { name: "Anna" })).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Scarica in CSV" }));
    await waitFor(() => expect(clic).toHaveBeenCalled());
    expect(crea).toHaveBeenCalled();
    clic.mockRestore();
  });
});
