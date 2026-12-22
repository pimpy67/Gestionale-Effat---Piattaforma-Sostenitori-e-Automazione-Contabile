import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { fetchConSessione } from "./api";
import { impostaSessione, type DatiSessione } from "./sessione";

const tra = (m: number) => new Date(Date.now() + m * 60_000).toISOString();
const sessione = (token: string): DatiSessione => ({ tokenAccesso: token, scadenzaAccesso: tra(15), scadenzaSessione: tra(60) });
const json = (stato: number, corpo: unknown) =>
  new Response(JSON.stringify(corpo), { status: stato, headers: { "Content-Type": "application/json" } });
const richiesta = () => new Request("http://localhost/api/v1/me", { method: "PATCH", body: JSON.stringify({ nome: "Laura" }) });

describe("fetchConSessione", () => {
  const fetchFinto = vi.fn<typeof fetch>();

  beforeEach(() => vi.stubGlobal("fetch", fetchFinto));
  afterEach(() => {
    impostaSessione(null);
    fetchFinto.mockReset();
    vi.unstubAllGlobals();
  });

  it("aggiunge il token di accesso", async () => {
    impostaSessione(sessione("a1"));
    fetchFinto.mockResolvedValue(json(200, {}));
    await fetchConSessione(richiesta());
    const inviata = fetchFinto.mock.calls[0][0] as Request;
    expect(inviata.headers.get("Authorization")).toBe("Bearer a1");
  });

  it("con il token scaduto rinnova una volta e ripete la richiesta, corpo compreso", async () => {
    impostaSessione(sessione("scaduto"));
    fetchFinto
      .mockResolvedValueOnce(json(401, { title: "Token scaduto" }))
      .mockResolvedValueOnce(json(200, sessione("nuovo")))
      .mockResolvedValueOnce(json(200, { ok: true }));

    const esito = await fetchConSessione(richiesta());

    expect(esito.status).toBe(200);
    const [prima, rinnovo, ripetuta] = fetchFinto.mock.calls.map(([r]) => r as Request);
    expect(prima.headers.get("Authorization")).toBe("Bearer scaduto");
    expect(new URL(rinnovo.url).pathname).toBe("/api/v1/auth/rinnovo");
    expect(ripetuta.headers.get("Authorization")).toBe("Bearer nuovo");
    expect(await ripetuta.text()).toBe(JSON.stringify({ nome: "Laura" }));
  });

  it("senza sessione non prova a rinnovare (es. password sbagliata all'accesso)", async () => {
    fetchFinto.mockResolvedValue(json(401, { title: "Credenziali non valide" }));
    const esito = await fetchConSessione(richiesta());
    expect(esito.status).toBe(401);
    expect(fetchFinto).toHaveBeenCalledTimes(1);
  });

  it("se il rinnovo fallisce restituisce il 401 originale", async () => {
    impostaSessione(sessione("scaduto"));
    fetchFinto.mockResolvedValueOnce(json(401, { title: "Token scaduto" })).mockResolvedValueOnce(json(401, { title: "Sessione chiusa" }));
    const esito = await fetchConSessione(richiesta());
    expect(esito.status).toBe(401);
    expect(fetchFinto).toHaveBeenCalledTimes(2);
  });
});
