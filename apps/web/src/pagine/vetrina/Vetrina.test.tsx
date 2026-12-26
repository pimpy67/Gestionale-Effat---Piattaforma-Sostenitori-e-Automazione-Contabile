import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import type { ReactNode } from "react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { api } from "../../servizi/api";
import RichiestaInVetrina from "./RichiestaInVetrina";
import Vetrina from "./Vetrina";

vi.mock("../../componenti/PaginaGestione", () => ({ PaginaGestione: ({ children }: { children: ReactNode }) => <>{children}</> }));
vi.mock("@ionic/react", async (originale) => ({
  ...(await originale<object>()),
  useIonViewWillEnter: vi.fn(),
  IonButton: ({ children, href }: { children: ReactNode; href?: string }) => (href ? <a href={href}>{children}</a> : <button>{children}</button>),
}));
vi.mock("../../servizi/api", () => ({ api: { GET: vi.fn() } }));
const chi = vi.hoisted(() => ({ tipo: "ospite" }));
vi.mock("../../sessione/ContestoSessione", () => ({
  useSessione: () => ({ stato: { fase: "autenticato", profilo: { tipo: chi.tipo, scadeIl: "2027-01-05T10:00:00.000Z" } } }),
}));

const grace = {
  codice: "RIC-0042", sostenuta: false, nome: "Grace", eta: 7, titolo: "La scuola di Grace", storia: "Vuole studiare.", costoCentesimi: 18000,
  categoria: { id: "c1", nome: "Adozione scolastica" }, fotoIds: ["f1", "f2"],
};
const senzaConsenso = { ...grace, codice: "RIC-0043", nome: "Joseph", eta: 1, titolo: null, storia: null, fotoIds: [] };
const famiglia = { ...senzaConsenso, codice: "RIC-0044", nome: null, eta: null, sostenuta: true };
const categorie = [
  { id: "c1", nome: "Adozione scolastica", tipo: "richiesta_personale" },
  { id: "c2", nome: "Materassi", tipo: "voce_fissa" },
];
const ok = (data: unknown) => ({ data, response: new Response(null, { status: 200 }) }) as never;

function mostra(percorso: string, richiesta: object = grace) {
  vi.mocked(api.GET).mockImplementation(((rotta: string) =>
    Promise.resolve(
      ok(
        rotta === "/api/v1/categorie" ? categorie
        : rotta === "/api/v1/media/{id}" ? { url: "https://file.invalid/foto.jpg", scadeAlle: "2099-01-01T00:00:00.000Z" }
        : rotta === "/api/v1/richieste/vetrina/{codice}" ? richiesta
        : { items: [grace, senzaConsenso, famiglia], page: 1, pageSize: 20, totalItems: 3 },
      ),
    )) as never);
  render(
    <MemoryRouter initialEntries={[percorso]}>
      <Routes>
        <Route path="/vetrina" element={<Vetrina />} />
        <Route path="/vetrina/:codice" element={<RichiestaInVetrina />} />
      </Routes>
    </MemoryRouter>,
  );
}

describe("vetrina (SOS-03)", () => {
  beforeEach(() => {
    chi.tipo = "ospite";
  });
  afterEach(() => {
    cleanup();
    vi.clearAllMocks();
  });

  it("mostra le richieste, con Sostenuto al posto del costo e senza titolo dove manca il consenso", async () => {
    mostra("/vetrina");
    const schede = within(await screen.findByRole("list", { name: "Richieste di sostegno" })).getAllByRole("listitem");
    expect(schede[0]).toHaveTextContent(/La scuola di Grace.*Grace, 7 anni.*180,00/);
    expect(schede[1]).toHaveTextContent(/Un aiuto per Joseph.*Joseph, 1 anno/);
    expect(schede[2]).toHaveTextContent(/Un aiuto per una famiglia.*Sostenuto ✓/);
    expect(schede[2]).not.toHaveTextContent("180,00");
    expect(screen.getByRole("link", { name: /Adotta un giorno/ })).toHaveAttribute("href", "https://calendario.effataitalia.it");
  });

  it("filtra per tipo e costo; le voci fisse non sono un tipo di richiesta", async () => {
    mostra("/vetrina");
    await screen.findByRole("option", { name: "Adozione scolastica" });
    expect(screen.queryByRole("option", { name: "Materassi" })).not.toBeInTheDocument();
    fireEvent.change(screen.getByLabelText("Tipo di sostegno"), { target: { value: "c1" } });
    fireEvent.change(screen.getByLabelText("Costo"), { target: { value: "200" } });
    await vi.waitFor(() => expect(api.GET).toHaveBeenCalledWith("/api/v1/richieste/vetrina", { params: { query: { categoriaId: "c1", costoMax: 200, page: 1 } } }));
  });

  it("la richiesta si condivide su WhatsApp senza il nome del bambino, e la foto non si salva", async () => {
    mostra("/vetrina/RIC-0042");
    const href = (await screen.findByRole("link", { name: "Condividi su WhatsApp" })).getAttribute("href")!;
    expect(decodeURIComponent(href)).toContain("/vetrina/RIC-0042");
    expect(href).not.toContain("Grace");
    const foto = await screen.findByRole("img", { name: "Foto 1" });
    expect(fireEvent.contextMenu(foto)).toBe(false); // il menu "Salva immagine" non si apre
    expect(foto).toHaveAttribute("draggable", "false");
  });

  it("invita a registrarsi solo l'ospite (AC-09)", async () => {
    mostra("/vetrina/RIC-0042");
    expect(await screen.findByRole("link", { name: "Registrati per donare" })).toHaveAttribute("href", "/registrazione");
    cleanup();
    chi.tipo = "utente";
    mostra("/vetrina/RIC-0042");
    await screen.findByText("Vuole studiare.");
    expect(screen.queryByText("Registrati per donare")).not.toBeInTheDocument();
  });
});
