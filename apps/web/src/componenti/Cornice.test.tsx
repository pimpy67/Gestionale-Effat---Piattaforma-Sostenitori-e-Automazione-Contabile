import { cleanup, render, screen, within } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import "../traduzioni";
import { Cornice } from "./Cornice";

const sessione = vi.hoisted(() => ({ stato: { fase: "anonimo" } as Record<string, unknown> }));
vi.mock("../sessione/ContestoSessione", () => ({ useSessione: () => sessione }));

const entra = (ruoli: string[], permessi: string[] = []) => (sessione.stato = { fase: "autenticato", profilo: { tipo: "utente", ruoli, permessi } });
const mostra = (indirizzo: string) =>
  render(
    <MemoryRouter initialEntries={[indirizzo]}>
      <Cornice>pagina</Cornice>
    </MemoryRouter>,
  );
const voci = () => within(screen.getByRole("navigation", { name: "Menu di gestione" })).getAllByRole("link").map((v) => v.textContent);

describe("cornice delle pagine (AMM-08)", () => {
  beforeEach(() => (sessione.stato = { fase: "anonimo" }));
  afterEach(cleanup);

  it("l'amministratore ha tutte le voci e vede dove si trova", () => {
    entra(["amministratore"]);
    mostra("/amministrazione/richieste/1");
    expect(voci()).toHaveLength(18);
    expect(screen.getByRole("link", { name: "Richieste di sostegno" })).toHaveAttribute("aria-current", "page");
  });

  it("sopra le pagine di lavoro i sette passi dicono dove si è; il volontario non li ha", () => {
    entra(["amministratore"]);
    const { container, unmount } = mostra("/amministrazione/donazioni");
    const passi = within(screen.getByRole("navigation", { name: "I passi del lavoro" }));
    expect(passi.getAllByRole("link")).toHaveLength(7);
    expect(passi.getByRole("link", { name: "Ricevere la donazione" })).toHaveAttribute("aria-current", "step");
    expect(passi.getByRole("link", { name: "Rinnovare" })).toHaveAttribute("href", "/amministrazione/oggi?passo=rinnovare");
    expect(container.firstChild).toHaveAttribute("data-sezione", "donazioni");
    unmount();
    entra(["volontario"]);
    mostra("/amministrazione/bambini");
    expect(screen.queryByRole("navigation", { name: "I passi del lavoro" })).not.toBeInTheDocument();
  });

  it("il volontario vede solo ciò che può aprire", () => {
    entra(["volontario"]);
    const { unmount } = mostra("/amministrazione/bambini");
    expect(voci()).toEqual(["Cose da fare", "Schede dei bambini", "Vista d'insieme"]);
    unmount();
    entra(["volontario"], ["prepara_richieste"]);
    mostra("/amministrazione/bambini");
    expect(voci()).toEqual(["Cose da fare", "Schede dei bambini", "Richieste di sostegno", "Vista d'insieme", "Categorie"]);
  });

  it("il sostenitore ha vetrina e carrello, mai il menu di gestione", () => {
    entra(["sostenitore"]);
    mostra("/amministrazione/richieste");
    expect(screen.queryByRole("navigation", { name: "Menu di gestione" })).not.toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Carrello" })).toBeInTheDocument();
  });

  it("chi gestisce e sostiene vede la sua area come un sostenitore, e la gestione solo se la apre", () => {
    entra(["amministratore", "sostenitore"]);
    const { unmount } = mostra("/area-riservata");
    expect(screen.queryByRole("navigation", { name: "Menu di gestione" })).not.toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Carrello" })).toBeInTheDocument();
    unmount();
    const gestione = mostra("/area-riservata?gestione=1");
    expect(voci()).toHaveLength(18);
    expect(screen.getByRole("link", { name: "La tua area di sostenitore" })).toHaveAttribute("href", "/area-riservata");
    gestione.unmount();
    entra(["amministratore"]);
    mostra("/area-riservata");
    expect(voci()).toHaveLength(18);
    expect(screen.queryByRole("link", { name: "La tua area di sostenitore" })).not.toBeInTheDocument();
  });

  it("chi non è entrato vede solo Accedi", () => {
    mostra("/");
    expect(within(screen.getByRole("navigation", { name: "Menu" })).getAllByRole("link").map((v) => v.textContent)).toEqual(["Accedi"]);
  });
});
