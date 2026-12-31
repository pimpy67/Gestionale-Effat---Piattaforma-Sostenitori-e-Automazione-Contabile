import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import type { ReactNode } from "react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { afterEach, describe, expect, it, vi } from "vitest";
import { api } from "../../../servizi/api";
import Bambini from "./Bambini";
import SchedaBambino from "./SchedaBambino";

vi.mock("../../../componenti/PaginaGestione", () => ({ PaginaGestione: ({ children }: { children: ReactNode }) => <>{children}</> }));
vi.mock("../../../componenti/CampoTesto", () => ({
  CampoTesto: ({ etichetta, valore, cambia }: { etichetta: string; valore: string; cambia: (v: string) => void }) => (
    <label>
      {etichetta}
      <input value={valore} onChange={(e) => cambia(e.target.value)} />
    </label>
  ),
}));
vi.mock("@ionic/react", async (originale) => ({ ...(await originale<object>()), useIonViewWillEnter: vi.fn() }));
vi.mock("../../../servizi/api", () => ({ api: { GET: vi.fn(), POST: vi.fn(), PATCH: vi.fn() } }));
const chi = vi.hoisted(() => ({ ruoli: ["volontario"], permessi: [] as string[] }));
vi.mock("../../../sessione/ContestoSessione", () => ({ useSessione: () => ({ stato: { fase: "autenticato", profilo: chi } }) }));

const grace = { codice: "BAM-0002", nome: "Grace", eta: 8, villaggio: "Lira", distretto: "Mukono", codiceFamiglia: "FAM-0001", scuola: "St. Mary", classe: "P2", storia: null, stato: "attivo", uscitoIl: null, motivoUscita: null };
const ok = (data: unknown) => ({ data, response: new Response(null, { status: 200 }) }) as never;

function mostra(percorso: string) {
  vi.mocked(api.GET).mockImplementation(((rotta: string) =>
    Promise.resolve(ok(rotta === "/api/v1/bambini/{codice}" ? grace : rotta === "/api/v1/bambini" ? { items: [grace], page: 1, pageSize: 20, totalItems: 1 } : { items: [], page: 1, pageSize: 20, totalItems: 0 }))) as never);
  render(
    <MemoryRouter initialEntries={[percorso]}>
      <Routes>
        <Route path="/amministrazione/bambini" element={<Bambini />} />
        <Route path="/amministrazione/bambini/:codice" element={<SchedaBambino />} />
      </Routes>
    </MemoryRouter>,
  );
}

describe("schede dei bambini per i volontari (VOL-02)", () => {
  afterEach(() => {
    cleanup();
    vi.clearAllMocks();
    chi.permessi = [];
  });

  it("cerca per nome, codice o villaggio", async () => {
    mostra("/amministrazione/bambini");
    expect(await screen.findByRole("link", { name: "Grace" })).toHaveAttribute("href", "/amministrazione/bambini/BAM-0002");
    fireEvent.change(screen.getByLabelText("Nome, villaggio, codice del bambino o della famiglia"), { target: { value: " grace lira " } });
    fireEvent.submit(screen.getByRole("search"));
    await vi.waitFor(() => expect(api.GET).toHaveBeenLastCalledWith("/api/v1/bambini", { params: { query: { testo: "grace lira", page: 1 } } }));
  });

  it("senza il permesso legge soltanto (AC-05)", async () => {
    mostra("/amministrazione/bambini/BAM-0002");
    expect(await screen.findByText("St. Mary")).toBeInTheDocument();
    expect(screen.queryByRole("form")).not.toBeInTheDocument();
    expect(screen.queryByText("Carica la foto")).not.toBeInTheDocument();
  });

  it("chi prepara le richieste vede quelle del bambino e le apre; gli altri no (AMM-01)", async () => {
    mostra("/amministrazione/bambini/BAM-0002");
    await screen.findByText("St. Mary");
    expect(screen.queryByRole("heading", { name: "Richieste di sostegno" })).not.toBeInTheDocument();
    cleanup();
    chi.permessi = ["prepara_richieste"];
    mostra("/amministrazione/bambini/BAM-0002");
    expect(await screen.findByText("Nessuna richiesta di sostegno.")).toBeInTheDocument();
    cleanup();
    const richiesta = { id: "r1", codice: null, stato: "bozza", titolo: "La scuola di Grace", costoCentesimi: 18000, categoria: { id: "c1", nome: "Adozione scolastica" } };
    vi.mocked(api.GET).mockImplementation(((rotta: string) => Promise.resolve(ok(rotta === "/api/v1/bambini/{codice}" ? grace : { items: [richiesta], page: 1, pageSize: 100, totalItems: 1 }))) as never);
    render(
      <MemoryRouter initialEntries={["/amministrazione/bambini/BAM-0002"]}>
        <Routes>
          <Route path="/amministrazione/bambini/:codice" element={<SchedaBambino />} />
        </Routes>
      </MemoryRouter>,
    );
    expect(await screen.findByRole("link", { name: "La scuola di Grace" })).toHaveAttribute("href", "/amministrazione/richieste/r1");
    expect(screen.getByText(/Adozione scolastica · 180,00\s€ · Bozza/)).toBeInTheDocument();
    expect(api.GET).toHaveBeenCalledWith("/api/v1/richieste", { params: { query: { beneficiario: "BAM-0002", pageSize: 100 } } });
  });

  it("con il permesso salva solo i campi cambiati", async () => {
    chi.permessi = ["aggiorna_schede"];
    mostra("/amministrazione/bambini/BAM-0002");
    vi.mocked(api.PATCH).mockResolvedValue(ok({ ...grace, classe: "P3" }));
    fireEvent.change(await screen.findByLabelText("Classe"), { target: { value: "P3" } });
    fireEvent.submit(screen.getByRole("form", { name: "Scheda del bambino" }));
    expect(await screen.findByText("Scheda salvata.")).toBeInTheDocument();
    expect(api.PATCH).toHaveBeenCalledWith("/api/v1/bambini/{codice}", { params: { path: { codice: "BAM-0002" } }, body: { classe: "P3" } });
    expect(screen.queryByText("Nessuna notizia per questo bambino.")).not.toBeInTheDocument(); // non può leggerle: non si dice che mancano
  });
});
