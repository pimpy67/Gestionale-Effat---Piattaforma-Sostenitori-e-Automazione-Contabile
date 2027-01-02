import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import type { ReactNode } from "react";
import { MemoryRouter } from "react-router-dom";
import { afterEach, describe, expect, it, vi } from "vitest";
import { api } from "../../../servizi/api";
import Oggi from "./Oggi";

vi.mock("../../../componenti/PaginaGestione", () => ({ PaginaGestione: ({ children }: { children: ReactNode }) => <>{children}</> }));
vi.mock("@ionic/react", async (originale) => ({
  ...(await originale<object>()),
  useIonViewWillEnter: vi.fn(),
  IonButton: ({ children, routerLink, onClick, "aria-label": nome }: { children: ReactNode; routerLink?: string; onClick?: () => void; "aria-label"?: string }) =>
    routerLink ? <a href={routerLink} aria-label={nome}>{children}</a> : <button onClick={onClick}>{children}</button>,
}));
vi.mock("../../../servizi/api", () => ({ api: { GET: vi.fn() } }));
vi.stubGlobal("matchMedia", () => ({ matches: false }));
afterEach(cleanup);

const riga = { tipo: null, id: null, titolo: "", dettaglio: null, data: null, importoCentesimi: null };
const voce = (nome: string, chi: string, prime: object[] = [], numero = prime.length) => ({ voce: nome, chi, numero, prime: prime.map((r) => ({ ...riga, ...r })) });
const PASSI = [
  { passo: "approvare", voci: [voce("bozze_da_approvare", "amministratore", [{ tipo: "richiesta", id: "r1", titolo: "La scuola di Joy", dettaglio: "Manca il modulo" }], 5)] },
  { passo: "incassare", voci: [voce("donazioni_da_confermare", "amministratore", [{ tipo: "persona", id: "p1", titolo: "Lia Prova", importoCentesimi: 18000 }]), voce("impegni_in_attesa", "sostenitore", [{ titolo: "Ugo" }])] },
  { passo: "rinnovare", voci: [voce("adozioni_non_rinnovate", "amministratore")] },
];
const mostra = (indirizzo = "/amministrazione/oggi", passi: object[] = PASSI) => {
  vi.mocked(api.GET).mockResolvedValue({ data: { passi }, response: new Response(null, { status: 200 }) } as never);
  render(<MemoryRouter initialEntries={[indirizzo]}><Oggi /></MemoryRouter>);
};
const dettaglio = () => within(screen.getByRole("region", { name: "Dettaglio" }));

describe("oggi (AMM-07)", () => {
  it("si apre su ciò che tocca all'amministratore, con la prima cosa già aperta", async () => {
    mostra();
    const elenco = within(await screen.findByRole("region", { name: "Tocca a te" }));
    expect(elenco.getByRole("button", { name: /La scuola di Joy/ })).toHaveAttribute("aria-current", "true");
    expect(elenco.queryByText("Ugo")).toBeNull();
    expect(elenco.getByRole("link", { name: "Apri: Richieste da approvare" })).toHaveAttribute("href", "/amministrazione/vista-insieme/bozze_da_approvare");
    expect(dettaglio().getByRole("link", { name: "Apri la scheda" })).toHaveAttribute("href", "/amministrazione/richieste/r1");
    expect(screen.getByRole("list", { name: "A chi tocca" })).toHaveTextContent("6 a te0 ai volontari1 ai sostenitori");
  });

  it("la riga scelta porta dove si fa il lavoro", async () => {
    mostra();
    fireEvent.click(await screen.findByRole("button", { name: /Lia Prova/ }));
    expect(dettaglio().getByRole("link", { name: "Vai a farlo" })).toHaveAttribute("href", "/amministrazione/donazioni?stato=dichiarata");
    expect(dettaglio().getByText("tocca a te")).toBeInTheDocument();
  });

  it("un passo mostra anche ciò che tocca agli altri; si sceglie, si lascia e arriva dall'indirizzo", async () => {
    mostra("/amministrazione/oggi?passo=incassare");
    const passo = await screen.findByRole("button", { name: /Ricevere la donazione/ });
    expect(passo).toHaveAttribute("aria-pressed", "true");
    fireEvent.click(screen.getByRole("button", { name: /Ugo/ }));
    expect(dettaglio().getByText("tocca ai sostenitori")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Tutti i passi" }));
    expect(screen.queryByRole("button", { name: /Ugo/ })).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: /Rinnovare/ }));
    expect(screen.getByText("Qui non c'è niente di fermo.")).toBeInTheDocument();
    expect(screen.queryByRole("region", { name: "Dettaglio" })).toBeNull();
  });
});
