import { cleanup, render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { afterEach, describe, expect, it, vi } from "vitest";
import { api } from "../../../servizi/api";
import { PercorsoRichiesta } from "./PercorsoRichiesta";

vi.mock("@ionic/react", async (originale) => ({ ...(await originale<object>()), useIonViewWillEnter: vi.fn() }));
vi.mock("../../../servizi/api", () => ({ api: { GET: vi.fn() } }));
afterEach(cleanup);

const TAPPE = ["preparata", "approvata", "sostenuta", "confermata", "consegnata", "raccontata"];
const mostra = (stati: string[], dati: object = {}) => {
  const tappe = TAPPE.map((tappa, i) => ({ tappa, stato: stati[i], il: stati[i] === "fatta" ? "2026-12-07T10:00:00.000Z" : null }));
  vi.mocked(api.GET).mockResolvedValue({ data: { tappe, impegni: 0, interventoId: null, prove: 0, proveFatte: 0, bambinoAdottato: null, ...dati }, response: new Response(null, { status: 200 }) } as never);
  render(<MemoryRouter><PercorsoRichiesta id="r1" versione="1" /></MemoryRouter>);
};

describe("percorso della richiesta (AMM-01)", () => {
  it("dopo il pagamento si conferma il bonifico e si caricano le prove", async () => {
    mostra(["fatta", "fatta", "fatta", "adesso", "adesso", "dopo"], { interventoId: "i1", prove: 3, proveFatte: 1 });
    expect(await screen.findByRole("link", { name: "Controlla il conto e conferma" })).toHaveAttribute("href", "/amministrazione/donazioni?stato=dichiarata");
    expect(screen.getByRole("link", { name: "Prove caricate: 1 di 3" })).toHaveAttribute("href", "/amministrazione/interventi/i1");
    expect(screen.getAllByText("7 dicembre 2026")).toHaveLength(3);
  });

  it("un bonifico promesso si segue fra gli impegni", async () => {
    mostra(["fatta", "fatta", "adesso", "dopo", "dopo", "dopo"], { impegni: 1 });
    expect(await screen.findByRole("link", { name: "Un bonifico promesso: manca la quietanza" })).toHaveAttribute("href", "/amministrazione/donazioni?stato=impegno");
  });

  it("per un'adozione restano le notizie al padrino", async () => {
    mostra(["fatta", "fatta", "fatta", "fatta", "fatta", "adesso"], { bambinoAdottato: "BAM-0001" });
    expect(await screen.findByText("Adozione iniziata")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Carica una foto o una notizia" })).toHaveAttribute("href", "/amministrazione/bambini/BAM-0001");
  });
});
