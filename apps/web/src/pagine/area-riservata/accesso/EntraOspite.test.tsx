import { cleanup, render, screen } from "@testing-library/react";
import { MemoryRouter, useLocation } from "react-router-dom";
import { afterEach, describe, expect, it, vi } from "vitest";
import EntraOspite from "./EntraOspite";

vi.mock("../../../sessione/useEntraConLink", () => ({ useEntraConLink: () => ({ errore: null, pronto: true }) }));

const Indirizzo = () => <p>{useLocation().pathname}</p>;

// Come in Ionic, la pagina resta montata anche dopo il cambio di indirizzo.
function apri(link: string) {
  render(
    <MemoryRouter initialEntries={[link]}>
      <EntraOspite />
      <Indirizzo />
    </MemoryRouter>,
  );
}

describe("EntraOspite (SOS-03 AC-02)", () => {
  afterEach(cleanup);

  it("porta alla richiesta di partenza e ci resta", () => {
    apri("/ospite?token=x&richiesta=RIC-0042");
    expect(screen.getByText("/vetrina/RIC-0042")).toBeInTheDocument();
  });

  it("senza richiesta, o con un valore strano, porta alla vetrina", () => {
    apri("/ospite?token=x");
    expect(screen.getByText("/vetrina")).toBeInTheDocument();
    cleanup();
    apri("/ospite?token=x&richiesta=..%2Famministrazione");
    expect(screen.getByText("/vetrina")).toBeInTheDocument();
  });
});
