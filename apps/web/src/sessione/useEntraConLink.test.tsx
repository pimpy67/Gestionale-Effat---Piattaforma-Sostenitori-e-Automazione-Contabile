import { renderHook, waitFor } from "@testing-library/react";
import { StrictMode, type ReactNode } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { DatiSessione } from "../servizi/sessione";
import type { StatoSessione } from "./ContestoSessione";
import { useEntraConLink } from "./useEntraConLink";

let statoFinto: StatoSessione = { fase: "anonimo" };
const entra = vi.fn();
vi.mock("./ContestoSessione", () => ({ useSessione: () => ({ stato: statoFinto, entra }) }));

const sessione: DatiSessione = { tokenAccesso: "a1", scadenzaAccesso: "2027-01-01T00:15:00Z", scadenzaSessione: "2027-01-08T00:00:00Z" };
const risposta = (stato: number, corpo: unknown) => ({
  data: stato < 400 ? (corpo as DatiSessione) : undefined,
  error: stato < 400 ? undefined : corpo,
  response: new Response(null, { status: stato }),
});
const conStrictMode = ({ children }: { children: ReactNode }) => <StrictMode>{children}</StrictMode>;

describe("useEntraConLink", () => {
  beforeEach(() => {
    statoFinto = { fase: "anonimo" };
    entra.mockReset();
  });

  it("usa il link monouso una sola volta, anche con gli effetti ripetuti dello StrictMode", async () => {
    const chiamata = vi.fn().mockResolvedValue(risposta(200, sessione));
    renderHook(() => useEntraConLink("t1", chiamata), { wrapper: conStrictMode });
    await waitFor(() => expect(entra).toHaveBeenCalledWith(sessione));
    expect(chiamata).toHaveBeenCalledTimes(1);
  });

  it("è pronto solo quando il profilo della nuova sessione è caricato", async () => {
    const chiamata = vi.fn().mockResolvedValue(risposta(200, sessione));
    const { result, rerender } = renderHook(() => useEntraConLink("t1", chiamata));
    await waitFor(() => expect(entra).toHaveBeenCalled());
    expect(result.current.pronto).toBe(false);

    statoFinto = { fase: "autenticato", profilo: { tipo: "ospite", id: "o1", email: "paolo@example.org", ruoli: ["ospite"], permessi: [] } };
    rerender();
    expect(result.current.pronto).toBe(true);
  });

  it("con il link scaduto mostra il messaggio dell'API e non entra", async () => {
    const chiamata = vi.fn().mockResolvedValue(risposta(400, { detail: "Il link non è valido o è scaduto: chiedine uno nuovo." }));
    const { result } = renderHook(() => useEntraConLink("vecchio", chiamata));
    await waitFor(() => expect(result.current.errore).toBe("Il link non è valido o è scaduto: chiedine uno nuovo."));
    expect(entra).not.toHaveBeenCalled();
    expect(result.current.pronto).toBe(false);
  });

  it("senza token non chiama l'API", () => {
    const chiamata = vi.fn();
    renderHook(() => useEntraConLink(null, chiamata));
    expect(chiamata).not.toHaveBeenCalled();
  });
});
