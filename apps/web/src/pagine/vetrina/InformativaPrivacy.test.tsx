import { MemoryRouter } from "react-router-dom";
import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import impostazioniApi from "../../../../api/src/moduli/accessi/applicazione/impostazioni-accessi.ts?raw";
import informativa from "../../traduzioni/informativa.it.json";
import InformativaPrivacy from "./InformativaPrivacy";

vi.mock("../../componenti/PaginaModulo", () => ({ PaginaModulo: ({ children }: { children: React.ReactNode }) => <>{children}</> }));

describe("InformativaPrivacy", () => {
  it("mostra la versione e tutte le sezioni", () => {
    render(<InformativaPrivacy />, { wrapper: MemoryRouter });
    expect(screen.getByText(`Versione ${informativa.versione}`)).toBeInTheDocument();
    for (const { titolo } of informativa.sezioni) expect(screen.getByRole("heading", { name: titolo })).toBeInTheDocument();
  });

  it("ha la stessa versione che l'API registra con la presa visione", () => {
    expect(impostazioniApi).toContain(`"INFORMATIVA_VERSIONE") ?? "${informativa.versione}"`);
  });

  it("finché ci sono parti da completare resta segnata come bozza", () => {
    const testo = informativa.sezioni.flatMap((sezione) => Object.values(sezione).flat()).join("\n");
    if (testo.includes("[")) expect(informativa.bozza).toBe(true);
  });
});
