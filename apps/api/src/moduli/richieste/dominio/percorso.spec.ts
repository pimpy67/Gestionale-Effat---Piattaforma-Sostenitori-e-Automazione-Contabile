import { calcolaPercorso, type SituazioneRichiesta } from "./percorso";

const giorno = (g: number) => new Date(Date.UTC(2026, 0, g));
const bozza: SituazioneRichiesta = { stato: "bozza", creata: giorno(1), daCompletare: false, approvata: null, sostenuta: null, donazioni: [], intervento: null, adozione: null };
const sostenuta: SituazioneRichiesta = { ...bozza, stato: "sostenuta", approvata: giorno(2), sostenuta: giorno(3), donazioni: [{ stato: "dichiarata", confermata: null }], intervento: { id: "i", rendicontato: null, prove: 2, fatte: 0 } };
const stati = (r: SituazioneRichiesta) => Object.fromEntries(calcolaPercorso(r).map((t) => [t.tappa, t.stato]));

describe("percorso di una richiesta (AMM-01)", () => {
  it("una bozza completa aspetta l'approvazione; una da completare aspetta il volontario", () => {
    expect(stati(bozza)).toEqual({ preparata: "fatta", approvata: "adesso", sostenuta: "dopo", confermata: "dopo", consegnata: "dopo", raccontata: "dopo" });
    expect(stati({ ...bozza, daCompletare: true })).toMatchObject({ preparata: "adesso", approvata: "dopo" });
  });

  it("aperta: aspetta un sostenitore, anche con un bonifico solo promesso", () => {
    const aperta = { ...bozza, stato: "aperta" as const, approvata: giorno(2) };
    expect(stati(aperta)).toMatchObject({ approvata: "fatta", sostenuta: "adesso", confermata: "dopo" });
    expect(stati({ ...aperta, donazioni: [{ stato: "impegno", confermata: null }] })).toMatchObject({ sostenuta: "adesso", confermata: "dopo" });
  });

  it("sostenuta: la conferma e la consegna vanno avanti insieme", () => {
    expect(stati(sostenuta)).toMatchObject({ sostenuta: "fatta", confermata: "adesso", consegnata: "adesso", raccontata: "dopo" });
  });

  it("tutto fatto solo con ogni donazione confermata e tutte le prove", () => {
    const donazioni = [{ stato: "confermata" as const, confermata: giorno(5) }, { stato: "confermata" as const, confermata: giorno(4) }];
    const fine = calcolaPercorso({ ...sostenuta, donazioni, intervento: { id: "i", rendicontato: giorno(9), prove: 2, fatte: 2 } });
    expect(fine.every((t) => t.stato === "fatta")).toBe(true);
    expect(fine.find((t) => t.tappa === "confermata")?.il).toEqual(giorno(5));
    expect(stati({ ...sostenuta, donazioni: [donazioni[0]!, { stato: "dichiarata", confermata: null }] }).confermata).toBe("adesso");
  });

  it("un'adozione non ha consegne: dopo il pagamento restano le notizie per il padrino (FR-ADO-06)", () => {
    const adozione = { ...sostenuta, intervento: null, adozione: { bambino: "BAM-0001", inizio: giorno(3), ultimaNotizia: null } };
    expect(stati(adozione)).toMatchObject({ consegnata: "fatta", raccontata: "adesso" });
    expect(stati({ ...adozione, adozione: { ...adozione.adozione, ultimaNotizia: giorno(8) } }).raccontata).toBe("fatta");
  });

  it("chiusa senza sostegno: le tappe rimaste non arriveranno più", () => {
    expect(stati({ ...bozza, stato: "chiusa", approvata: giorno(2) })).toMatchObject({ approvata: "fatta", sostenuta: "saltata", raccontata: "saltata" });
  });
});
