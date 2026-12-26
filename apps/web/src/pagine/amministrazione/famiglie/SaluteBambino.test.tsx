import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { api } from "../../../servizi/api";
import { SaluteBambino } from "./SaluteBambino";

vi.mock("../../../servizi/api", () => ({ api: { GET: vi.fn(), POST: vi.fn(), DELETE: vi.fn() } }));

const ok = (data: unknown, status = 200) => ({ data, response: new Response(null, { status }) }) as never;
const nota = { id: "s1", testo: "Operazione prevista a marzo.", creatoIl: "2026-12-20T10:00:00.000Z" };

async function apri(dati: object) {
  vi.mocked(api.GET).mockResolvedValue(ok(dati));
  render(<SaluteBambino codice="BAM-0215" />);
  fireEvent.click(screen.getByText("Mostra"));
  await screen.findByText("Nascondi");
}

beforeEach(() => {
  vi.resetAllMocks();
});
afterEach(cleanup);

describe("informazioni sulla salute (FR-RUO-02, FR-CON-01)", () => {
  it("non legge nulla finché non si preme Mostra, e Nascondi toglie i testi", async () => {
    render(<SaluteBambino codice="BAM-0215" />);
    expect(api.GET).not.toHaveBeenCalled();
    cleanup();
    await apri({ consenso: true, note: [nota] });
    expect(screen.getByText(nota.testo)).toBeInTheDocument();
    fireEvent.click(screen.getByText("Nascondi"));
    expect(screen.queryByText(nota.testo)).not.toBeInTheDocument();
  });

  it("aggiunge una nota senza rileggere l'elenco", async () => {
    await apri({ consenso: true, note: [] });
    vi.mocked(api.POST).mockResolvedValue(ok(nota, 201));
    fireEvent.change(screen.getByLabelText("Nuova nota"), { target: { value: ` ${nota.testo} ` } });
    fireEvent.click(screen.getByText("Salva la nota"));
    expect(await screen.findByText(nota.testo)).toBeInTheDocument();
    expect(api.POST).toHaveBeenCalledWith("/api/v1/bambini/{codice}/dati-sanitari", { params: { path: { codice: "BAM-0215" } }, body: { testo: nota.testo } });
    expect(api.GET).toHaveBeenCalledOnce();
  });

  it("senza consenso le note sono bloccate: si possono solo cancellare, dopo una conferma", async () => {
    await apri({ consenso: false, note: [{ ...nota, testo: null }] });
    expect(screen.getByText("Testo bloccato")).toBeInTheDocument();
    expect(screen.queryByLabelText("Nuova nota")).not.toBeInTheDocument();
    vi.mocked(api.DELETE).mockResolvedValue(ok(undefined, 204));
    fireEvent.click(screen.getByText("Cancella"));
    expect(api.DELETE).not.toHaveBeenCalled();
    fireEvent.click(screen.getByText("Cancella per sempre"));
    await waitFor(() => expect(screen.queryByText("Testo bloccato")).not.toBeInTheDocument());
    expect(api.DELETE).toHaveBeenCalledOnce();
  });
});
