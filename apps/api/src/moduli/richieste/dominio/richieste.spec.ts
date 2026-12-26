import { parole } from "../../../comune/ricerca";
import { anniCompiuti } from "../../famiglie/dominio/eta";
import { erroreBambino, erroreCategoria, unSoloBeneficiario, erroreFoto, erroreModifica, mancaPerApprovare } from "./richieste";

describe("richieste di sostegno (AMM-01, FR-CAT-01)", () => {
  it("vanno bene solo le categorie delle richieste personali", () => {
    expect(erroreCategoria({ tipo: "richiesta_personale" })).toBeNull();
    expect(erroreCategoria({ tipo: "voce_fissa" })).toMatch("non è per le richieste personali");
    expect(erroreCategoria(null)).toMatch("non esiste");
  });

  it("niente richieste per chi non è più nel programma", () => {
    expect(erroreBambino({ stato: "attivo" })).toBeNull();
    expect(erroreBambino({ stato: "uscito" })).toMatch("non è più nel programma");
    expect(erroreBambino(null)).toMatch("non esiste");
  });

  it("il beneficiario è uno solo: un bambino oppure una famiglia", () => {
    expect(unSoloBeneficiario({ bambinoId: "b" })).toBe(true);
    expect(unSoloBeneficiario({ famigliaId: "f" })).toBe(true);
    expect(unSoloBeneficiario({})).toBe(false);
    expect(unSoloBeneficiario({ bambinoId: "b", famigliaId: "f" })).toBe(false);
  });

  it("la ricerca ignora gli spazi in più", () => {
    expect(parole("  Grace   Lira ")).toEqual(["Grace", "Lira"]);
    expect(parole(" ")).toEqual([]);
  });
});

describe("foto di una richiesta (FR-FOTO-01, FR-CON-01)", () => {
  it("solo foto pubblicabili, e solo con il consenso alla pubblicazione", () => {
    expect(erroreFoto(["b", "a"], ["a", "b", "c"], true)).toBeNull();
    expect(erroreFoto(["a", "x"], ["a", "b"], true)).toMatch("solo le foto pubbliche");
    expect(erroreFoto(["a"], ["a"], false)).toMatch("Manca il consenso");
  });

  it("le foto si possono sempre togliere tutte", () => {
    expect(erroreFoto([], [], false)).toBeNull();
  });
});

describe("approvazione di una richiesta (AMM-01 AC-01, AC-02)", () => {
  const pronta = { storia: "Vuole studiare.", moduloCaricato: true, bambino: { stato: "attivo", codice: "BAM-0215" } };

  it("con modulo, storia e scheda confermata non manca niente; per una famiglia il bambino non serve", () => {
    expect(mancaPerApprovare(pronta)).toEqual([]);
    expect(mancaPerApprovare({ ...pronta, bambino: null })).toEqual([]);
  });

  it("dice tutto quello che manca, insieme", () => {
    expect(mancaPerApprovare({ storia: " ", moduloCaricato: false, bambino: { stato: "attivo", codice: null } })).toEqual([
      expect.stringMatching("modulo di consenso"),
      expect.stringMatching("storia"),
      expect.stringMatching("da confermare"),
    ]);
    expect(mancaPerApprovare({ ...pronta, bambino: { stato: "uscito", codice: "BAM-0215" } })).toEqual(["Il bambino non è più nel programma."]);
  });
});

describe("modifica di una richiesta (AMM-01 AC-04, FR-INT-04)", () => {
  it("costo e categoria fino al primo pagamento, testi e foto anche dopo", () => {
    for (const stato of ["bozza", "aperta"] as const) expect(erroreModifica(stato, { costoOCategoria: true })).toBeNull();
    expect(erroreModifica("sostenuta", { costoOCategoria: true })).toMatch("già ricevuto un pagamento");
    expect(erroreModifica("sostenuta")).toBeNull();
  });

  it("la storia può essere vuota solo in bozza; una richiesta chiusa non si tocca", () => {
    expect(erroreModifica("bozza", { storiaVuota: true, costoOCategoria: true })).toBeNull();
    expect(erroreModifica("aperta", { storiaVuota: true })).toMatch("storia non può restare vuota");
    expect(erroreModifica("chiusa")).toMatch("chiusa");
  });
});

describe("età (il volontario non vede la data di nascita)", () => {
  it("conta gli anni compiuti, dal giorno del compleanno", () => {
    expect(anniCompiuti("2016-03-14", "2026-03-13")).toBe(9);
    expect(anniCompiuti("2016-03-14", "2026-03-14")).toBe(10);
  });
});
