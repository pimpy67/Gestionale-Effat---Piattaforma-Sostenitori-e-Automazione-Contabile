import { render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { describe, expect, it, vi } from "vitest";
import type { StatoSessione } from "./ContestoSessione";
import { PaginaAmministratore } from "./PaginaAmministratore";

let statoFinto: StatoSessione;
vi.mock("./ContestoSessione", () => ({ useSessione: () => ({ stato: statoFinto }) }));
vi.mock("../componenti/PaginaModulo", () => ({ PaginaModulo: ({ children }: { children: React.ReactNode }) => <>{children}</> }));

function mostra(ruoli: string[]) {
  statoFinto = { fase: "autenticato", profilo: { tipo: "utente", id: "u1", email: "vera@example.org", ruoli, permessi: [] } };
  render(
    <MemoryRouter>
      <PaginaAmministratore>elenco degli utenti</PaginaAmministratore>
    </MemoryRouter>,
  );
}

describe("PaginaAmministratore (AMM-08 AC-06)", () => {
  it("al volontario mostra che la pagina è riservata", () => {
    mostra(["volontario"]);
    expect(screen.getByRole("alert")).toHaveTextContent("riservata agli amministratori");
    expect(screen.queryByText("elenco degli utenti")).not.toBeInTheDocument();
  });

  it("all'amministratore mostra la pagina", () => {
    mostra(["amministratore"]);
    expect(screen.getByText("elenco degli utenti")).toBeInTheDocument();
  });
});
