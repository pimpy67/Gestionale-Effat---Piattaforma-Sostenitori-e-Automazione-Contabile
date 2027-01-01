import { cleanup, render, screen } from "@testing-library/react";
import { MemoryRouter, useLocation } from "react-router-dom";
import { afterEach, describe, expect, it, vi } from "vitest";
import EntraConLink from "./EntraConLink";

const finto = vi.hoisted(() => ({ fase: "anonimo", errore: null as string | null, usato: vi.fn() }));
vi.mock("../../sessione/ContestoSessione", () => ({ useSessione: () => ({ stato: { fase: finto.fase } }) }));
vi.mock("../../sessione/useEntraConLink", () => ({ useEntraConLink: (token: string | null) => (finto.usato(token), { errore: finto.errore }) }));

const Indirizzo = () => <p>{useLocation().pathname}</p>;
function apri(link: string, fase = "anonimo", errore: string | null = null) {
  Object.assign(finto, { fase, errore });
  finto.usato.mockClear();
  render(
    <MemoryRouter initialEntries={[link]}>
      <EntraConLink />
      <Indirizzo />
    </MemoryRouter>,
  );
}

describe("EntraConLink (FR-REG-08)", () => {
  afterEach(cleanup);

  it("entra con il token che sta dopo il cancelletto", () => {
    apri("/entra#abc");
    expect(finto.usato).toHaveBeenCalledWith("abc");
  });

  it("chi è già entrato va alla vetrina e tiene il suo accesso", () => {
    apri("/entra#abc", "autenticato");
    expect(finto.usato).toHaveBeenCalledWith(null);
    expect(screen.getByText("/vetrina")).toBeInTheDocument();
  });

  it("link spento o incompleto: lo dice", () => {
    apri("/entra#abc", "anonimo", "Il link non è più valido.");
    expect(screen.getByText("Il link non è più valido.")).toBeInTheDocument();
    cleanup();
    apri("/entra");
    expect(screen.getByText(/Il link non è completo/)).toBeInTheDocument();
  });
});
