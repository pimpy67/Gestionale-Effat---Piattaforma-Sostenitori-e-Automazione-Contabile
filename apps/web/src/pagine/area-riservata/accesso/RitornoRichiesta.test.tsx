import { cleanup, render, screen } from "@testing-library/react";
import { MemoryRouter, useLocation } from "react-router-dom";
import { afterEach, describe, expect, it, vi } from "vitest";
import { richiestaDa, versoRegistrazione } from "../../../sessione/ritorno";
import ConfermaEmail from "./ConfermaEmail";

vi.mock("../../../sessione/useEntraConLink", () => ({ useEntraConLink: () => ({ errore: null, pronto: true }) }));

const Indirizzo = () => <p>{useLocation().pathname}</p>;

function apri(link: string) {
  render(
    <MemoryRouter initialEntries={[link]}>
      <ConfermaEmail />
      <Indirizzo />
    </MemoryRouter>,
  );
}

describe("dopo la conferma si torna alla richiesta di partenza (SOS-01 AC-02)", () => {
  afterEach(cleanup);

  it("con la richiesta nel link si apre quella, altrimenti l'area riservata", () => {
    apri("/conferma-email?token=x&richiesta=RIC-0042");
    expect(screen.getByText("/vetrina/RIC-0042")).toBeInTheDocument();
    cleanup();
    apri("/conferma-email?token=x");
    expect(screen.getByText("/area-riservata")).toBeInTheDocument();
    cleanup();
    apri("/conferma-email?token=x&richiesta=%2F%2Faltrosito.invalid");
    expect(screen.getByText("/area-riservata")).toBeInTheDocument();
  });

  it("dalla pagina di una richiesta la registrazione se la porta dietro; da altre pagine no", () => {
    expect(versoRegistrazione("/vetrina/RIC-0042")).toBe("/registrazione?richiesta=RIC-0042");
    expect(versoRegistrazione("/vetrina")).toBe("/registrazione");
    expect(versoRegistrazione(null)).toBe("/registrazione");
    expect(richiestaDa("RIC-0042&x=1")).toBeNull();
  });
});
