import { cleanup, render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { afterEach, describe, expect, it, vi } from "vitest";
import type { StatoSessione } from "./ContestoSessione";
import { PaginaAmministratore } from "./PaginaAmministratore";

let statoFinto: StatoSessione;
vi.mock("./ContestoSessione", () => ({ useSessione: () => ({ stato: statoFinto }) }));
vi.mock("../componenti/PaginaModulo", () => ({ PaginaModulo: ({ children }: { children: React.ReactNode }) => <>{children}</> }));

function mostra(ruoli: string[], permessi: string[] = [], permesso?: string) {
  statoFinto = { fase: "autenticato", profilo: { tipo: "utente", id: "u1", email: "vera@example.org", ruoli, permessi } };
  render(
    <MemoryRouter>
      <PaginaAmministratore permesso={permesso}>elenco degli utenti</PaginaAmministratore>
    </MemoryRouter>,
  );
}

afterEach(cleanup);

describe("PaginaAmministratore (AMM-08 AC-06)", () => {
  it("al volontario mostra che la pagina è riservata", () => {
    mostra(["volontario"]);
    expect(screen.getByRole("alert")).toHaveTextContent("riservata agli amministratori");
    expect(screen.queryByText("elenco degli utenti")).not.toBeInTheDocument();
  });

  it("con un permesso richiesto apre solo al volontario che ce l'ha", () => {
    mostra(["volontario"], ["prepara_richieste"], "prepara_richieste");
    expect(screen.getByText("elenco degli utenti")).toBeInTheDocument();
    cleanup();
    mostra(["volontario"], ["carica_prove"], "prepara_richieste");
    expect(screen.queryByText("elenco degli utenti")).not.toBeInTheDocument();
    cleanup();
    mostra(["volontario"], ["prepara_richieste"]);
    expect(screen.queryByText("elenco degli utenti")).not.toBeInTheDocument();
  });

  it("all'amministratore mostra la pagina", () => {
    mostra(["amministratore"]);
    expect(screen.getByText("elenco degli utenti")).toBeInTheDocument();
  });
});
