import { cleanup, render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import Home from "./Home";

let stato: object;
vi.mock("../../sessione/ContestoSessione", () => ({ useSessione: () => ({ stato }) }));

describe("Home", () => {
  const fetchFinto = vi.fn();
  beforeEach(() => vi.stubGlobal("fetch", fetchFinto));
  afterEach(() => {
    cleanup();
    vi.unstubAllGlobals();
    fetchFinto.mockClear();
  });

  it("a chi non è entrato propone accesso, registrazione e ingresso come ospite", () => {
    stato = { fase: "anonimo" };
    render(<Home />, { wrapper: MemoryRouter });
    for (const testo of ["Accedi", "Registrati", /Entra con la tua email/]) expect(screen.getByText(testo)).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /privacy/i })).toBeInTheDocument();
  });

  it("non mostra informazioni tecniche e non interroga il server", () => {
    stato = { fase: "autenticato", profilo: { tipo: "persona" } };
    render(<Home />, { wrapper: MemoryRouter });
    expect(screen.getByText("La tua area")).toBeInTheDocument();
    expect(screen.queryByText(/server|database/i)).not.toBeInTheDocument();
    expect(fetchFinto).not.toHaveBeenCalled();
  });
});
