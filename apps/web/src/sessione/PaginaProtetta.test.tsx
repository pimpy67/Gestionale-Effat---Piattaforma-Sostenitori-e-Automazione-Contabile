import { render, screen } from "@testing-library/react";
import { MemoryRouter, Route, Routes, useLocation } from "react-router-dom";
import { describe, expect, it, vi } from "vitest";
import type { StatoSessione } from "./ContestoSessione";
import { PaginaProtetta } from "./PaginaProtetta";

let statoFinto: StatoSessione = { fase: "avvio" };
vi.mock("./ContestoSessione", () => ({ useSessione: () => ({ stato: statoFinto }) }));

function Accesso() {
  const { search } = useLocation();
  return <p>pagina di accesso {search}</p>;
}

function mostra(stato: StatoSessione) {
  statoFinto = stato;
  render(
    <MemoryRouter initialEntries={["/area-riservata?scheda=dati"]}>
      <Routes>
        <Route path="/accesso" element={<Accesso />} />
        <Route path="/area-riservata" element={<PaginaProtetta>contenuto riservato</PaginaProtetta>} />
      </Routes>
    </MemoryRouter>,
  );
}

describe("PaginaProtetta", () => {
  it("mentre riprende la sessione mostra il caricamento", () => {
    mostra({ fase: "avvio" });
    expect(screen.getByRole("status")).toHaveTextContent("Caricamento in corso…");
    expect(screen.queryByText("contenuto riservato")).not.toBeInTheDocument();
  });

  it("senza accesso porta su /accesso ricordando la pagina di partenza", () => {
    mostra({ fase: "anonimo" });
    expect(screen.getByText(/pagina di accesso/)).toHaveTextContent("?ritorno=%2Farea-riservata%3Fscheda%3Ddati");
  });

  it("con l'accesso mostra la pagina", () => {
    mostra({ fase: "autenticato", profilo: { tipo: "utente", id: "u1", email: "laura@example.org", ruoli: ["simpatizzante"], permessi: [] } });
    expect(screen.getByText("contenuto riservato")).toBeInTheDocument();
  });
});
