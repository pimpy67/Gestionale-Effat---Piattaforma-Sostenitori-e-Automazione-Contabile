import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import type { ReactNode } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { api } from "../../../servizi/api";
import { ElencoNotizie } from "../../vetrina/ElencoNotizie";
import Notizie from "./Notizie";

vi.mock("../../../componenti/PaginaGestione", () => ({ PaginaGestione: ({ children }: { children: ReactNode }) => <>{children}</> }));
vi.mock("../../../componenti/CampoTesto", () => ({
  CampoTesto: ({ etichetta, valore, cambia }: { etichetta: string; valore: string; cambia: (v: string) => void }) => (
    <label>
      {etichetta}
      <input value={valore} onChange={(e) => cambia(e.target.value)} />
    </label>
  ),
}));
vi.mock("@ionic/react", async (originale) => ({
  ...(await originale<object>()),
  IonAlert: ({ isOpen, buttons }: { isOpen: boolean; buttons: { text: string; handler?: () => void }[] }) =>
    isOpen ? <>{buttons.map((b) => <button key={b.text} onClick={b.handler}>{`conferma: ${b.text}`}</button>)}</> : null,
}));
vi.mock("../../../servizi/api", () => ({ api: { GET: vi.fn(), POST: vi.fn(), PATCH: vi.fn(), DELETE: vi.fn() } }));

const natale = { id: "n1", titolo: "Campagna di Natale", testo: "Materassi per 20 famiglie", link: "https://effataitalia.it/natale", pubblicataIl: "2026-12-01T10:00:00.000Z", fineIl: "2020-01-06" };
const ok = (data: unknown) => ({ data, response: new Response(null, { status: 200 }) }) as never;

describe("notizie (FR-INF-01)", () => {
  beforeEach(() => {
    vi.mocked(api.GET).mockResolvedValue(ok([natale]));
  });
  afterEach(() => {
    cleanup();
    vi.clearAllMocks();
  });

  it("pubblica una notizia; collegamento e data vuoti partono come null", async () => {
    vi.mocked(api.POST).mockResolvedValue(ok(natale));
    render(<Notizie />);
    fireEvent.click(await screen.findByText("Nuova notizia"));
    const form = within(screen.getByRole("form", { name: "Nuova notizia" }));
    fireEvent.change(form.getByLabelText("Titolo"), { target: { value: "Festa" } });
    fireEvent.change(form.getByLabelText("Testo"), { target: { value: "Vi aspettiamo" } });
    fireEvent.submit(screen.getByRole("form", { name: "Nuova notizia" }));
    await vi.waitFor(() => expect(screen.queryByRole("form")).not.toBeInTheDocument());
    expect(api.POST).toHaveBeenCalledWith("/api/v1/notizie", { body: { titolo: "Festa", testo: "Vi aspettiamo", link: null, fineIl: null } });
  });

  it("dice quando una notizia non si vede più, e chiede conferma prima di cancellarla", async () => {
    vi.mocked(api.DELETE).mockResolvedValue(ok(undefined));
    render(<Notizie />);
    const riga = within(await screen.findByRole("article", { name: "Campagna di Natale" }));
    expect(riga.getByText(/Non si vede più dal/)).toBeInTheDocument();
    fireEvent.click(riga.getByText("Cancella"));
    expect(api.DELETE).not.toHaveBeenCalled();
    fireEvent.click(screen.getByText("conferma: Cancella"));
    await vi.waitFor(() => expect(api.DELETE).toHaveBeenCalledWith("/api/v1/notizie/{id}", { params: { path: { id: "n1" } } }));
  });

  it("nella vetrina mostra le notizie, e niente se non ce ne sono", async () => {
    render(<ElencoNotizie />);
    expect(await screen.findByRole("link", { name: /Leggi/ })).toHaveAttribute("href", "https://effataitalia.it/natale");
    cleanup();
    vi.mocked(api.GET).mockResolvedValue(ok([]));
    const { container } = render(<ElencoNotizie />);
    await vi.waitFor(() => expect(api.GET).toHaveBeenCalledTimes(2));
    expect(container).toBeEmptyDOMElement();
  });
});
