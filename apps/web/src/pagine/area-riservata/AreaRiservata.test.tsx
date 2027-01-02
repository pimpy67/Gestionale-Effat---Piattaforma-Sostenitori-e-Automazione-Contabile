import { cleanup, render, screen } from "@testing-library/react";
import type { ReactNode } from "react";
import { MemoryRouter } from "react-router-dom";
import { afterEach, describe, expect, it, vi } from "vitest";
import AreaRiservata from "./AreaRiservata";

const sessione = vi.hoisted(() => ({ stato: {} as Record<string, unknown>, esci: vi.fn() }));
vi.mock("../../sessione/ContestoSessione", () => ({ useSessione: () => sessione }));
vi.mock("../donazioni/Sostegni", () => ({ Sostegni: () => <p>i miei sostegni</p> }));
vi.mock("../vetrina/RichiamoCarrello", () => ({ RichiamoCarrello: () => null }));
vi.mock("../vetrina/ElencoNotizie", () => ({ ElencoNotizie: () => null }));
vi.mock("@ionic/react", async (originale) => ({
  ...(await originale<object>()),
  IonButton: ({ children, routerLink }: { children: ReactNode; routerLink?: string }) => (routerLink ? <a href={routerLink}>{children}</a> : <button>{children}</button>),
}));

function mostra(ruoli: string[], indirizzo = "/area-riservata") {
  sessione.stato = { fase: "autenticato", profilo: { tipo: "utente", nome: "Anna", email: "anna@esempio.invalid", ruoli, permessi: [] } };
  render(
    <MemoryRouter initialEntries={[indirizzo]}>
      <AreaRiservata />
    </MemoryRouter>,
  );
  return { sostegni: screen.queryByText("i miei sostegni") !== null, menu: screen.queryByRole("navigation", { name: "Menu di gestione" }) !== null };
}

describe("area riservata (SOS-07, FR-REG-04)", () => {
  afterEach(cleanup);

  it("chi gestisce e sostiene la vede come un sostenitore, con il pulsante per la gestione", () => {
    expect(mostra(["amministratore", "sostenitore"])).toEqual({ sostegni: true, menu: false });
    expect(screen.getByRole("link", { name: "Vai alla gestione" })).toHaveAttribute("href", "/amministrazione/oggi");
    cleanup();
    mostra(["volontario", "sostenitore"]); // "Oggi" è dell'amministratore: il volontario trova il suo menu
    expect(screen.getByRole("link", { name: "Vai alla gestione" })).toHaveAttribute("href", "/area-riservata?gestione=1");
  });

  it("dalla gestione si torna all'area di sostenitore", () => {
    expect(mostra(["amministratore", "sostenitore"], "/area-riservata?gestione=1")).toEqual({ sostegni: false, menu: true });
    expect(screen.getByRole("link", { name: "La tua area di sostenitore" })).toHaveAttribute("href", "/area-riservata");
  });

  it("chi gestisce soltanto trova subito la gestione; chi sostiene soltanto non la trova mai", () => {
    expect(mostra(["amministratore"])).toEqual({ sostegni: false, menu: true });
    expect(screen.queryByText("Vai alla gestione")).toBeNull();
    cleanup();
    expect(mostra(["sostenitore"], "/area-riservata?gestione=1")).toEqual({ sostegni: true, menu: false });
    expect(screen.queryByText("Vai alla gestione")).toBeNull();
  });
});
