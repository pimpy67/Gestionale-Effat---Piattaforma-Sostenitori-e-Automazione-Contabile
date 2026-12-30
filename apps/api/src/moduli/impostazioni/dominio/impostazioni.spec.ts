import { annoDaRinnovare, annoDelPrimoPagamento, entroQuando, promemoriaDovuto, ultimoAnnoScaduto } from "../../donazioni/dominio/rinnovi";
import { componiImpostazioni, DEFINIZIONI, erroreValore, erroriInsieme, giornoMese, PREDEFINITE, riassunto } from "./impostazioni";

const con = (valori: Record<string, string>) => componiImpostazioni(new Map(Object.entries(valori)));

describe("impostazioni (FR-IMP-01)", () => {
  it("i valori predefiniti sono quelli del PRD e stanno insieme", () => {
    expect(PREDEFINITE).toEqual({
      accessiAperti: false, invitati: [], bonificoPromemoria: 7, bonificoDecadenza: 30, rinnovo: { primo: "11-01", secondo: "12-01", entro: "12-10", termine: "02-01" }, creditoMesi: 1,
      giorniSostenute: 30, giorniSenzaSostenitori: 30, ospiteDurata: 7, ospitePromemoria: 5, mesiSenzaAggiornamenti: 6, giorniPresaInCarico: 30,
      cognomeAlVolontario: false, scuolaAlSostenitore: true, storiaAlSostenitore: "riassunto", emailBozze: true,
    });
    expect(erroriInsieme(PREDEFINITE)).toEqual([]);
    for (const d of DEFINIZIONI) expect([d.chiave, erroreValore(d.chiave, d.predefinito)]).toEqual([d.chiave, null]);
  });

  it.each([
    ["bonifico.decadenza", "2"], ["bonifico.decadenza", "181"], ["bonifico.decadenza", "10.5"], ["bonifico.decadenza", "-7"], ["bonifico.decadenza", ""], ["bonifico.decadenza", "1e2"],
    ["rinnovo.entro", "02-29"], ["rinnovo.entro", "11-31"], ["rinnovo.entro", "1-1"], ["rinnovo.entro", "13-01"],
    ["sostenitore.storia", "tutto"], ["avvisi.bozze", "true"],
    ["sostenitore.cognome", "si"], ["volontario.salute", "si"], ["bot.token", "x"], // protetti: AMM-08 AC-02
  ])("%s non può essere %j", (chiave, valore) => {
    expect(erroreValore(chiave, valore)).not.toBeNull();
  });

  it("un valore salvato che non è più valido torna a quello predefinito", () => {
    expect(con({ "bonifico.decadenza": "9999", "ospite.durata": "10" })).toMatchObject({ bonificoDecadenza: 30, ospiteDurata: 10 });
  });

  it.each([
    [{ "bonifico.promemoria": "30" }, "bonifico.promemoria"],
    [{ "ospite.durata": "5" }, "ospite.promemoria"],
    [{ "rinnovo.secondo_promemoria": "10-31" }, "rinnovo.secondo_promemoria"],
    [{ "rinnovo.entro": "11-30" }, "rinnovo.entro"],
    [{ "rinnovo.termine": "07-01" }, "rinnovo.termine"],
    [{ "rinnovo.primo_promemoria": "06-30" }, "rinnovo.primo_promemoria"],
  ])("%j: errore su %s", (valori, campo) => {
    expect(erroriInsieme(con(valori)).map((e) => e.campo)).toEqual([campo]);
  });

  it("date di rinnovo cambiate: ottobre invece di novembre, fino al 15 marzo", () => {
    const { rinnovo } = con({ "rinnovo.primo_promemoria": "10-15", "rinnovo.secondo_promemoria": "11-15", "rinnovo.entro": "12-01", "rinnovo.termine": "03-15" });
    expect(["2026-10-14", "2026-10-15", "2027-03-14", "2027-03-15"].map((g) => annoDaRinnovare(g, rinnovo))).toEqual([null, 2027, 2027, null]);
    expect(["2026-10-15", "2026-11-14", "2026-11-15", "2027-03-01"].map((g) => promemoriaDovuto(g, 0, rinnovo))).toEqual([1, 1, 2, 2]);
    expect([entroQuando("2026-11-20", rinnovo), entroQuando("2026-12-02", rinnovo)]).toEqual(["1° dicembre", null]);
    expect([annoDelPrimoPagamento("2026-10-14", rinnovo), annoDelPrimoPagamento("2026-10-15", rinnovo)]).toEqual([2026, 2027]);
    expect([ultimoAnnoScaduto("2027-03-14", rinnovo), ultimoAnnoScaduto("2027-03-15", rinnovo)]).toEqual([2026, 2027]);
  });

  it("giorno e mese in italiano", () => {
    expect([giornoMese("11-01"), giornoMese("12-10")]).toEqual(["1° novembre", "10 dicembre"]);
  });

  it("il riassunto si ferma a una frase, o almeno a una parola intera", () => {
    expect(riassunto(" Breve. ")).toBe("Breve.");
    expect(riassunto("Grace va a scuola. Le piace leggere e scrivere ogni giorno.", 30)).toBe("Grace va a scuola.");
    expect(riassunto("Grace va a scuola tutti i giorni a piedi", 30)).toBe("Grace va a scuola tutti i…");
  });
});

describe("porta chiusa (FR-REG-07)", () => {
  it("parte chiusa e senza invitati", () => {
    expect(PREDEFINITE).toMatchObject({ accessiAperti: false, invitati: [] });
  });
  it("l'elenco accetta righe, virgole e maiuscole, e scarta i doppioni", () => {
    expect(componiImpostazioni(new Map([["accessi.invitati", " Anna@esempio.invalid\nluca@esempio.invalid, anna@esempio.invalid;"]])).invitati).toEqual(["anna@esempio.invalid", "luca@esempio.invalid"]);
  });
  it("rifiuta un'email sbagliata e più di 50 persone", () => {
    expect(erroreValore("accessi.invitati", "")).toBeNull();
    expect(erroreValore("accessi.invitati", "anna@esempio.invalid luca")).toContain("luca");
    expect(erroreValore("accessi.invitati", Array.from({ length: 51 }, (_, n) => `p${n}@esempio.invalid`).join("\n"))).toContain("50");
  });
});
