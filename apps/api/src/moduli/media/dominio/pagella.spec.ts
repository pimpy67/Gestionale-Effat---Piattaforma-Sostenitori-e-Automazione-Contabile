import { type DatiPagella, erroreData, errorePagella, totale } from "./pagella";

const OGGI = "2027-01-02";
const pagella = (dati: Partial<DatiPagella> = {}): DatiPagella => ({ anno: 2026, trimestre: 3, classe: "P1", posizione: 4, alunni: 37, commento: null, voti: [{ materia: "Matematica", voto: 92, massimo: 100 }], ...dati });

describe("data dei contenuti e dati della pagella (FR-FOTO-02)", () => {
  it("accetta oggi e i giorni passati, non il futuro né una data che non esiste", () => {
    expect(erroreData(OGGI, OGGI)).toBeNull();
    expect(erroreData("2025-04-25", OGGI)).toBeNull();
    expect(erroreData("2027-01-03", OGGI)).toMatch("futuro");
    expect(erroreData("2025-02-30", OGGI)).toMatch("non è valida");
    expect(erroreData("25/04/2025", OGGI)).toMatch("non è valida");
    expect(erroreData("0205-04-25", OGGI)).toMatch("controlla l'anno");
  });

  it("rifiuta un anno futuro, una posizione oltre gli alunni e un voto oltre il massimo", () => {
    expect(errorePagella(pagella(), OGGI)).toBeNull();
    expect(errorePagella(pagella({ posizione: null }), OGGI)).toBeNull();
    expect(errorePagella(pagella({ anno: 2028 }), OGGI)).toMatch("anno");
    expect(errorePagella(pagella({ posizione: 38 }), OGGI)).toMatch("posizione");
    expect(errorePagella(pagella({ voti: [{ materia: "Lettura", voto: 51, massimo: 50 }] }), OGGI)).toMatch("massimo");
  });

  it("il totale è la somma dei voti e dei massimi, e senza voti non c'è", () => {
    expect(totale([{ materia: "A", voto: 92, massimo: 100 }, { materia: "B", voto: 40, massimo: 50 }])).toEqual({ punti: 132, massimo: 150 });
    expect(totale([])).toBeNull();
  });
});
