import { cleanup, render, screen } from "@testing-library/react";
import type { ReactNode } from "react";
import { MemoryRouter } from "react-router-dom";
import { afterEach, expect, it, vi } from "vitest";
import { api } from "../../../servizi/api";
import Scadenze from "./Scadenze";

vi.mock("../../../componenti/PaginaGestione", () => ({ PaginaGestione: ({ children }: { children: ReactNode }) => <>{children}</> }));
vi.mock("@ionic/react", async (originale) => ({ ...(await originale<object>()), useIonViewWillEnter: vi.fn() }));
vi.mock("../../../servizi/api", () => ({ api: { GET: vi.fn() } }));
afterEach(cleanup);

it("mostra l'estratto conto da importare e apre le adozioni non rinnovate per chiuderle (AMM-05 AC-09, AMM-03 AC-06)", async () => {
  const corpo = {
    estratto: { mese: "2026-11", entro: "2026-12-10", importato: false, inRitardo: true },
    scadenze: [{ voce: "crediti_attivi", numero: 0, prima: null }, { voce: "adozioni_non_rinnovate", numero: 2, prima: "2026-02-01T00:00:00.000Z" }],
  };
  vi.mocked(api.GET).mockResolvedValue({ data: corpo, response: new Response(null, { status: 200 }) } as never);
  render(<MemoryRouter><Scadenze /></MemoryRouter>);
  expect(await screen.findByText("Estratto conto di novembre 2026")).toBeInTheDocument();
  expect(screen.getByText(/andava fatto entro il 10 dicembre 2026/)).toBeInTheDocument();
  expect(screen.queryByRole("link", { name: /Crediti/ })).not.toBeInTheDocument();
  expect(screen.getByRole("link", { name: "Adozioni non rinnovate" })).toHaveAttribute("href", "/amministrazione/vista-insieme/adozioni_non_rinnovate");
  expect(screen.getByRole("link", { name: "Chiudi o riaffida" })).toHaveAttribute("href", "/amministrazione/adozioni?vista=nonRinnovate");
});
