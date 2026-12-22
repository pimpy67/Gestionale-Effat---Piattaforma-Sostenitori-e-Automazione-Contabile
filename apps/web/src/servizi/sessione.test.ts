import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ascolta, esci, impostaSessione, rinnova, tokenAccesso, type DatiSessione } from "./sessione";

function sessione(token: string, minuti = 15): DatiSessione {
  const tra = (m: number) => new Date(Date.now() + m * 60_000).toISOString();
  return { tokenAccesso: token, scadenzaAccesso: tra(minuti), scadenzaSessione: tra(60 * 24) };
}

const risposta = (stato: number, corpo?: unknown) =>
  new Response(corpo === undefined ? null : JSON.stringify(corpo), {
    status: stato,
    headers: { "Content-Type": "application/json" },
  });

describe("sessione", () => {
  const fetchFinto = vi.fn<typeof fetch>();

  beforeEach(() => {
    vi.stubGlobal("fetch", fetchFinto);
  });
  afterEach(() => {
    impostaSessione(null);
    fetchFinto.mockReset();
    vi.unstubAllGlobals();
    vi.useRealTimers();
  });

  it("tiene il token di accesso solo in memoria", () => {
    impostaSessione(sessione("a1"));
    expect(tokenAccesso()).toBe("a1");
    expect(localStorage.length).toBe(0);
    expect(sessionStorage.length).toBe(0);
  });

  it("fa un solo rinnovo anche se richiesto più volte insieme (token di rinnovo monouso)", async () => {
    fetchFinto.mockResolvedValue(risposta(200, sessione("nuovo")));
    const esiti = await Promise.all([rinnova(), rinnova(), rinnova()]);
    expect(esiti).toEqual([true, true, true]);
    expect(fetchFinto).toHaveBeenCalledTimes(1);
    expect(tokenAccesso()).toBe("nuovo");
  });

  it("chiude la sessione se il rinnovo viene rifiutato", async () => {
    impostaSessione(sessione("vecchio"));
    fetchFinto.mockResolvedValue(risposta(401, { title: "Non autenticato" }));
    expect(await rinnova()).toBe(false);
    expect(tokenAccesso()).toBeNull();
  });

  it("senza rete lascia la sessione com'è", async () => {
    impostaSessione(sessione("attuale"));
    fetchFinto.mockRejectedValue(new TypeError("rete assente"));
    expect(await rinnova()).toBe(false);
    expect(tokenAccesso()).toBe("attuale");
  });

  it("rinnova da solo un minuto prima della scadenza del token", async () => {
    vi.useFakeTimers();
    fetchFinto.mockResolvedValue(risposta(200, sessione("rinnovato")));
    impostaSessione(sessione("a1", 15));
    await vi.advanceTimersByTimeAsync(13 * 60_000);
    expect(fetchFinto).not.toHaveBeenCalled();
    await vi.advanceTimersByTimeAsync(60_000);
    expect(fetchFinto).toHaveBeenCalledTimes(1);
    expect(tokenAccesso()).toBe("rinnovato");
  });

  it("avvisa chi ascolta con la sessione nuova e quella precedente", () => {
    const visti: Array<[string | undefined, string | undefined]> = [];
    const smetti = ascolta((nuova, precedente) => visti.push([nuova?.tokenAccesso, precedente?.tokenAccesso]));
    impostaSessione(sessione("a1"));
    impostaSessione(sessione("a2"));
    smetti();
    impostaSessione(null);
    expect(visti).toEqual([
      ["a1", undefined],
      ["a2", "a1"],
    ]);
  });

  it("all'uscita chiude la sessione anche se l'API non risponde", async () => {
    impostaSessione(sessione("a1"));
    fetchFinto.mockRejectedValue(new TypeError("rete assente"));
    await expect(esci()).rejects.toThrow();
    expect(tokenAccesso()).toBeNull();
  });
});
