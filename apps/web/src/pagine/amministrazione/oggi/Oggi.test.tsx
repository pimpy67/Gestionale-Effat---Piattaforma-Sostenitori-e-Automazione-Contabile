import { cleanup, render, screen, within } from "@testing-library/react";
import type { ReactNode } from "react";
import { MemoryRouter } from "react-router-dom";
import { afterEach, describe, expect, it, vi } from "vitest";
import { api } from "../../../servizi/api";
import Oggi from "./Oggi";

vi.mock("../../../componenti/PaginaGestione", () => ({ PaginaGestione: ({ children }: { children: ReactNode }) => <>{children}</> }));
vi.mock("@ionic/react", async (originale) => ({
  ...(await originale<object>()),
  useIonViewWillEnter: vi.fn(),
  IonButton: ({ children, routerLink, "aria-label": nome }: { children: ReactNode; routerLink?: string; "aria-label"?: string }) => <a href={routerLink} aria-label={nome}>{children}</a>,
}));
vi.mock("../../../servizi/api", () => ({ api: { GET: vi.fn() } }));
afterEach(cleanup);

const riga = { tipo: null, id: null, titolo: "", dettaglio: null, data: null, importoCentesimi: null };
const voce = (nome: string, chi: string, prime: object[] = [], numero = prime.length) => ({ voce: nome, chi, numero, prime: prime.map((r) => ({ ...riga, ...r })) });
const mostra = (passi: object[]) => {
  vi.mocked(api.GET).mockResolvedValue({ data: { passi }, response: new Response(null, { status: 200 }) } as never);
  render(<MemoryRouter><Oggi /></MemoryRouter>);
};

describe("oggi (AMM-07)", () => {
  it("mette in cima ciò che tocca all'amministratore e porta dove si fa", async () => {
    mostra([
      { passo: "approvare", voci: [voce("bozze_da_approvare", "amministratore", [{ tipo: "richiesta", id: "r1", titolo: "La scuola di Joy", dettaglio: "Manca il modulo" }], 5)] },
      { passo: "incassare", voci: [voce("donazioni_da_confermare", "amministratore", [{ tipo: "persona", id: "p1", titolo: "Lia Prova", importoCentesimi: 18000 }]), voce("impegni_in_attesa", "sostenitore", [{ titolo: "Ugo" }])] },
    ]);
    const mie = within(await screen.findByRole("region", { name: "Tocca a te" }));
    expect(mie.getByRole("link", { name: "La scuola di Joy" })).toHaveAttribute("href", "/amministrazione/richieste/r1");
    expect(mie.getByText("Manca il modulo")).toBeInTheDocument();
    expect(mie.getByRole("link", { name: "Lia Prova" })).toHaveAttribute("href", "/amministrazione/donazioni?stato=dichiarata");
    expect(mie.queryByText("Ugo")).toBeNull();
    expect(screen.getByRole("list", { name: "A chi tocca" })).toHaveTextContent("6 a te0 ai volontari1 ai sostenitori");
  });

  it("ogni passo del flusso mostra tutte le voci; quelle vuote non si aprono", async () => {
    mostra([{ passo: "realizzare", voci: [voce("consegne_da_fare", "volontario", [{ titolo: "Materassi" }]), voce("prove_mancanti", "volontario")] }]);
    const flusso = within(await screen.findByRole("region", { name: "Il flusso del lavoro" }));
    expect(flusso.getByRole("link", { name: "Consegne da registrare" })).toHaveAttribute("href", "/amministrazione/consegna");
    expect(flusso.getByText("Aiuti con prove mancanti")).toBeInTheDocument();
    expect(flusso.queryByRole("link", { name: "Aiuti con prove mancanti" })).toBeNull();
    expect(screen.getByText("Niente aspetta una tua decisione.")).toBeInTheDocument();
  });
});
