import { aggiorna, type StatoServer, workerAttivo } from "./stato-server";

const ORA = 3_600_000;
const inizio = new Date("2027-01-04T10:00:00Z");
const dopoOre = (n: number) => new Date(inizio.getTime() + n * ORA);

// Una misura ogni ora: restituisce le ore in cui parte un avviso.
function segui(ore: number, disco: (ora: number) => number, memoria = 50) {
  let stato: StatoServer | null = null;
  const avvisi: string[] = [];
  for (let ora = 0; ora <= ore; ora++) {
    const esito = aggiorna(stato, { disco: disco(ora), memoria }, dopoOre(ora));
    stato = esito.stato;
    avvisi.push(...esito.daAvvisare.map((r) => `${r} ${ora}`));
  }
  return avvisi;
}

describe("disco e memoria oltre l'80% per una settimana (cap. 15)", () => {
  it("avvisa dopo sette giorni pieni, poi una volta a settimana", () => expect(segui(24 * 15, () => 85)).toEqual(["disco 168", "disco 336"]));
  it("l'80% esatto va ancora bene", () => expect(segui(24 * 8, () => 80)).toEqual([]));
  it("se torna sotto la soglia si ricomincia da capo", () => expect(segui(24 * 10, (ora) => (ora === 100 ? 60 : 90))).toEqual([]));
  it("disco e memoria si seguono separatamente", () => expect(segui(24 * 7, () => 10, 95)).toEqual(["memoria 168"]));
});

describe("worker fermo", () => {
  const { stato } = aggiorna(null, { disco: 1, memoria: 1 }, inizio);
  it.each([[0, true], [2, true], [3, false], [48, false]])("ultima misura %i ore fa: attivo %s", (ore, atteso) => expect(workerAttivo(stato, dopoOre(ore))).toBe(atteso));
  it("mai partito", () => expect(workerAttivo(null, inizio)).toBe(false));
});
