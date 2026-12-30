import { cleanup, render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { api } from "../../servizi/api";
import Home from "./Home";

let stato: object;
vi.mock("@ionic/react", async (originale) => ({ ...(await originale<object>()), useIonViewWillEnter: vi.fn() }));
vi.mock("../../servizi/api", () => ({ api: { GET: vi.fn() } }));
const apertura = (aperta: boolean) => vi.mocked(api.GET).mockResolvedValue({ data: { aperta }, response: new Response(null, { status: 200 }) } as never);
vi.mock("../../sessione/ContestoSessione", () => ({ useSessione: () => ({ stato }) }));

describe("Home", () => {
  const fetchFinto = vi.fn();
  beforeEach(() => vi.stubGlobal("fetch", fetchFinto));
  afterEach(() => {
    cleanup();
    vi.unstubAllGlobals();
    fetchFinto.mockClear();
    vi.mocked(api.GET).mockClear();
  });

  it("a chi non è entrato propone accesso, registrazione e ingresso come ospite", async () => {
    apertura(true);
    stato = { fase: "anonimo" };
    render(<Home />, { wrapper: MemoryRouter });
    for (const testo of ["Accedi", "Registrati", /Entra con la tua email/]) expect(screen.getByText(testo)).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /privacy/i })).toBeInTheDocument();
    await waitFor(() => expect(api.GET).toHaveBeenCalled());
    expect(screen.queryByText(/Stiamo preparando/)).not.toBeInTheDocument();
  });

  it("prima dell'apertura avvisa che entra solo chi è invitato (FR-REG-07)", async () => {
    apertura(false);
    stato = { fase: "anonimo" };
    render(<Home />, { wrapper: MemoryRouter });
    expect(await screen.findByText(/Stiamo preparando/)).toBeInTheDocument();
    expect(screen.getByText("Accedi")).toBeInTheDocument();
    expect(screen.queryByText(/Entra con la tua email/)).not.toBeInTheDocument();
  });

  it("non mostra informazioni tecniche e non interroga il server", () => {
    stato = { fase: "autenticato", profilo: { tipo: "persona" } };
    render(<Home />, { wrapper: MemoryRouter });
    expect(screen.getByText("La tua area")).toBeInTheDocument();
    expect(screen.queryByText(/server|database/i)).not.toBeInTheDocument();
    expect(fetchFinto).not.toHaveBeenCalled();
    expect(api.GET).not.toHaveBeenCalled();
  });
});
