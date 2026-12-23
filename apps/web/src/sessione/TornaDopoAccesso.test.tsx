import { render, screen } from "@testing-library/react";
import { MemoryRouter, useLocation } from "react-router-dom";
import { describe, expect, it } from "vitest";
import { TornaDopoAccesso } from "./TornaDopoAccesso";

const Indirizzo = () => <p>{useLocation().pathname}</p>;

// Come in Ionic, la pagina di accesso resta montata anche dopo il cambio di indirizzo.
function mostra(partenza: string) {
  render(
    <MemoryRouter initialEntries={[partenza]}>
      <TornaDopoAccesso />
      <Indirizzo />
    </MemoryRouter>,
  );
}

describe("TornaDopoAccesso", () => {
  it("porta alla pagina richiesta e ci resta", () => {
    mostra("/accesso?ritorno=%2Famministrazione%2Futenti");
    expect(screen.getByText("/amministrazione/utenti")).toBeInTheDocument();
  });

  it("senza una pagina richiesta porta all'area riservata", () => {
    mostra("/accesso");
    expect(screen.getByText("/area-riservata")).toBeInTheDocument();
  });
});
