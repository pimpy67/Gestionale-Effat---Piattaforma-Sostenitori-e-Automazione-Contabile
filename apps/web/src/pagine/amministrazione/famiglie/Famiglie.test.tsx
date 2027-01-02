import { act, cleanup, render, screen } from "@testing-library/react";
import type { ReactNode } from "react";
import { MemoryRouter } from "react-router-dom";
import { afterEach, expect, it, vi } from "vitest";
import { api } from "../../../servizi/api";
import Famiglie from "./Famiglie";

vi.mock("../../../componenti/PaginaGestione", () => ({
  PaginaGestione: ({ children }: { children: ReactNode }) => <>{children}</>,
}));
// Un campo ridotto all'essenziale: qui conta che cosa mostra l'elenco.
let scrivi: (valore: string) => void;
vi.mock("../../../componenti/CampoTesto", () => ({
  CampoTesto: ({ cambia }: { cambia: (valore: string) => void }) => {
    scrivi = cambia;
    return null;
  },
}));
vi.mock("../../../servizi/api", () => ({ api: { GET: vi.fn(), POST: vi.fn() } }));
afterEach(cleanup);

const famiglia = (id: string, codice: string, genitoreTutore: string, villaggio: string) => ({
  id, codice, genitoreTutore, villaggio, distretto: "Nord", consensi: { padrino: true, pubblicazione: false, compleanno: false, salute: false },
});

it("l'elenco si filtra mentre si scrive, senza badare a maiuscole e accenti", async () => {
  vi.mocked(api.GET).mockResolvedValue({ data: [famiglia("f1", "FAM-0001", "Mariam Prova", "Lira"), famiglia("f2", "FAM-0002", "José Prova", "Gulu")], response: new Response(null, { status: 200 }) } as never);
  render(<MemoryRouter><Famiglie /></MemoryRouter>);
  expect(await screen.findAllByRole("link")).toHaveLength(2);

  act(() => scrivi("gulu JOSE"));
  expect(screen.getAllByRole("link").map((l) => l.textContent)).toEqual(["José Prova"]);
  act(() => scrivi("nessuno"));
  expect(screen.queryByRole("link")).toBeNull();
  expect(api.GET).toHaveBeenCalledTimes(1);
});
