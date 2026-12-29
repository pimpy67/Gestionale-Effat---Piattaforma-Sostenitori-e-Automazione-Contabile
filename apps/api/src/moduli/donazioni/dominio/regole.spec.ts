import { GIORNO } from "../../../comune/orologio/orologio";
import { causaleStandard, MASSIMO_CAUSALE } from "./causale";
import { carattereDiControllo, detrazioneCambiata, erroreCodiceFiscale, siglaCognome, siglaNome } from "./codice-fiscale";
import { avvisoCredito, scadenzaCredito } from "./crediti";
import { differenza, erroreDataBonifico } from "./impegni";

// Codici di persone inventate, costruiti qui.
const codice = (primi15: string) => primi15 + carattereDiControllo(primi15);

describe("codice fiscale (SOS-02 AC-03)", () => {
  it("accetta l'esempio pubblico RSSMRA85T10A562S", () => {
    expect(erroreCodiceFiscale("RSSMRA85T10A562S", "Mario", "Rossi")).toBeNull();
  });
  it.each([["RSSMRA85T10A562T", "Mario"], ["RSSMRA85T10A562", "Mario"], ["", "Mario"], ["RSSMRA85T10A562S", "Luca"]])("rifiuta %s per %s", (cf, nome) => {
    expect(erroreCodiceFiscale(cf, nome, "Rossi")).not.toBeNull();
  });
  it("sigle: nomi corti, quattro consonanti, accenti e apostrofi", () => {
    expect(siglaCognome("Fo")).toBe("FOX");
    expect(siglaCognome("D'Alò")).toBe("DLA");
    expect(siglaNome("Gianfranco")).toBe("GFR");
    expect(siglaNome("Anna")).toBe("NNA");
  });
  it("accetta le omocodie", () => {
    expect(erroreCodiceFiscale(codice("RSSMRA85T10A56N"), "Mario", "Rossi")).toBeNull();
  });
});

describe("causale standard (FR-SOS-01)", () => {
  const mario = { nome: "Mario", cognome: "Rossi", codiceFiscale: "RSSMRA85T10A562S" };
  const adozione = { adozione: true, codiceBambino: "BAM-0102", codiceRichiesta: "RIC-0001", categoria: "Adozione scolastica" };
  const voce = (categoria: string) => ({ adozione: false, codiceBambino: null, codiceRichiesta: null, categoria });
  it("adozione e voce fissa, come negli esempi del PRD", () => {
    expect(causaleStandard(mario, false, [adozione])).toBe("EROGAZIONE LIBERALE - CF RSSMRA85T10A562S - ADOZIONE BAM-0102");
    expect(causaleStandard(mario, false, [voce("Animali – capra")])).toBe("EROGAZIONE LIBERALE - CF RSSMRA85T10A562S - ANIMALI CAPRA");
  });
  it("con un avente diritto diverso c'è il nome; senza codice fiscale non resta un buco", () => {
    expect(causaleStandard(mario, true, [adozione])).toContain("- MARIO ROSSI -");
    expect(causaleStandard({ ...mario, codiceFiscale: null }, false, [voce("Più scarpe")])).toBe("EROGAZIONE LIBERALE - PIU SCARPE");
  });
  it("non supera mai 140 caratteri e dice quante voci mancano", () => {
    const lunga = causaleStandard(mario, true, Array.from({ length: 20 }, () => adozione));
    expect(lunga.length).toBeLessThanOrEqual(MASSIMO_CAUSALE);
    expect(lunga).toMatch(/E ALTRE \d+$/);
    expect(causaleStandard(mario, true, [voce("a".repeat(120)), voce("b".repeat(120))]).length).toBeLessThanOrEqual(MASSIMO_CAUSALE);
  });
});

describe("impegno con bonifico (SOS-05)", () => {
  it("la data non è futura né vecchissima", () => {
    expect(erroreDataBonifico("2027-01-10", "2027-01-10")).toBeNull();
    expect(erroreDataBonifico("2027-01-11", "2027-01-10")).toMatch(/futuro/);
    expect(erroreDataBonifico("2025-01-10", "2027-01-10")).toMatch(/anno/);
  });
  it("la differenza va in cassa oppure si segnala", () => {
    expect(differenza(20000, 18000)).toEqual({ inCassa: 2000, mancanti: 0 });
    expect(differenza(10000, 18000)).toEqual({ inCassa: 0, mancanti: 8000 });
  });
});

describe("credito solidale (FR-CAR-03)", () => {
  const creatoIl = new Date("2027-01-01T10:00:00Z");
  const credito = { creatoIl, scadeIl: scadenzaCredito(creatoIl, 1), ultimoAvvisoIl: null as Date | null };
  const giorno = (n: number) => new Date(creatoIl.getTime() + n * GIORNO);
  it("scade dopo un mese di calendario", () => {
    expect(credito.scadeIl.toISOString()).toBe("2027-02-01T10:00:00.000Z");
    expect(scadenzaCredito(new Date("2027-01-31T10:00:00Z"), 1).toISOString()).toBe("2027-02-28T10:00:00.000Z");
  });
  it("un'email a settimana, poi un solo avviso di scadenza", () => {
    expect(avvisoCredito(credito, giorno(6))).toBeNull();
    expect(avvisoCredito(credito, giorno(7))).toBe("settimanale");
    expect(avvisoCredito({ ...credito, ultimoAvvisoIl: giorno(7) }, giorno(13))).toBeNull();
    expect(avvisoCredito({ ...credito, ultimoAvvisoIl: giorno(21) }, giorno(28))).toBe("scadenza");
    expect(avvisoCredito({ ...credito, ultimoAvvisoIl: giorno(28) }, giorno(30))).toBeNull();
  });
});

describe("avviso del codice fiscale cambiato (FR-SEC-02)", () => {
  it.each([
    ["prima compilazione", null, null, "A", null, false],
    ["nessun cambio", "A", null, "A", null, false],
    ["codice sostituito", "A", null, "B", null, true],
    ["detrazione passata a un'altra persona", "A", null, "A", "C", true],
    ["detrazione tornata a chi dona", "A", "C", "A", null, true],
    ["prima compilazione per un'altra persona", null, null, null, "C", false],
  ])("%s", (_caso, cf, avente, cfDopo, aventeDopo, atteso) => {
    expect(detrazioneCambiata({ codice_fiscale: cf, avente_diritto_cf: avente }, { codice_fiscale: cfDopo, avente_diritto_cf: aventeDopo })).toBe(atteso);
  });
});
