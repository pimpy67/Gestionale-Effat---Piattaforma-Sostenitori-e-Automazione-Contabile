import { messaggioDoppione, possibiliDoppioni } from "./doppioni";

describe("possibili doppioni (AMM-02 AC-03)", () => {
  it("maiuscole, accenti e spazi non contano; un nome diverso sì", () => {
    const nati = [{ nome: "Grace" }, { nome: " grâce" }, { nome: "Grace  Mary" }, { nome: "Joseph" }];
    expect(possibiliDoppioni("GRACE ", nati)).toEqual([{ nome: "Grace" }, { nome: " grâce" }]);
    expect(possibiliDoppioni("grace mary", nati)).toEqual([{ nome: "Grace  Mary" }]);
    expect(possibiliDoppioni("Akello", nati)).toEqual([]);
  });

  it("il messaggio dice chi c'è già e in quale famiglia", () => {
    const famiglia = { codice: "FAM-0045", genitore_tutore: "Mariam" };
    expect(
      messaggioDoppione([
        { nome: "Grace", cognome: "Akello", codice: "BAM-0102", famiglia },
        { nome: "Grace", cognome: null, codice: null, famiglia },
      ]),
    ).toBe(
      "Possibile doppione: stesso nome e stessa data di nascita di Grace Akello (BAM-0102), famiglia FAM-0045 di Mariam; Grace (da confermare), famiglia FAM-0045 di Mariam.",
    );
  });
});
