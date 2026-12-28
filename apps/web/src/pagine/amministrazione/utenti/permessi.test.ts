import { describe, expect, it } from "vitest";
import { alterna, confermaNecessaria, daInviare, scelteDi, sonoUguali, type Utente } from "./permessi";

const utente: Utente = {
  id: "u1",
  nome: "Vera",
  cognome: "Esempio",
  email: "vera@example.org",
  stato: "attivo",
  ruoli: ["simpatizzante", "volontario"],
  permessi: ["carica_prove"],
  emailConfermata: true,
  duePassaggiAttiva: false, telegramCollegato: false,
  ultimoAccessoIl: null,
  creatoIl: "2026-12-01T10:00:00.000Z",
};

describe("scelte sui ruoli e sui permessi", () => {
  it("lascia fuori i ruoli che nascono da soli", () => {
    expect(scelteDi(utente)).toEqual({ ruoli: ["volontario"], permessi: ["carica_prove"] });
  });

  it("aggiunge una voce una volta sola e la toglie", () => {
    expect(alterna(["a"], "a", true)).toEqual(["a"]);
    expect(alterna(["a", "b"], "a", false)).toEqual(["b"]);
  });

  it("senza il ruolo di volontario non manda azioni", () => {
    expect(daInviare({ ruoli: ["socio"], permessi: ["carica_prove"] })).toEqual({ ruoli: ["socio"], permessi: [] });
  });

  it("riconosce quando non è cambiato niente, anche in un altro ordine", () => {
    expect(sonoUguali({ ruoli: ["volontario", "socio"], permessi: [] }, { ruoli: ["socio", "volontario"], permessi: [] })).toBe(true);
    expect(sonoUguali({ ruoli: ["volontario"], permessi: [] }, { ruoli: ["volontario"], permessi: ["carica_prove"] })).toBe(false);
  });

  it("chiede conferma solo quando cambia il ruolo di amministratore", () => {
    const volontario = { ruoli: ["volontario" as const], permessi: [] };
    const amministratore = { ruoli: ["amministratore" as const], permessi: [] };
    expect(confermaNecessaria(volontario, { ruoli: [], permessi: [] }, false)).toBeNull();
    expect(confermaNecessaria(volontario, amministratore, false)).toBe("nominaAmministratore");
    expect(confermaNecessaria(amministratore, volontario, false)).toBe("togliAmministratore");
    expect(confermaNecessaria(amministratore, volontario, true)).toBe("togliAmministratoreASe");
  });
});
