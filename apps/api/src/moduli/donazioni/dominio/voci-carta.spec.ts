import { randomUUID } from "node:crypto";
import { leggiMetadati, scriviMetadati, type VoceCarta } from "./voci-carta";

const voce = (tipo: VoceCarta["tipo"], importo = 18000): VoceCarta => ({ tipo, id: randomUUID(), importo });

describe("voci di un pagamento con carta (SOS-04)", () => {
  it.each([1, 8, 9, 50])("%s voci tornano uguali, nei limiti di Stripe", (quante) => {
    const voci = Array.from({ length: quante }, (_, i) => voce((["richiesta", "categoria", "annualita"] as const)[i % 3]!, 100_000_000));
    const metadati = scriviMetadati("u1", voci);
    expect(Object.keys(metadati).length).toBeLessThanOrEqual(50);
    for (const valore of Object.values(metadati)) expect(valore.length).toBeLessThanOrEqual(500);
    expect(leggiMetadati(metadati)).toEqual({ utenteId: "u1", voci });
  });
  it("i pagamenti del calendario solidale e quelli illeggibili non sono nostri", () => {
    const buoni = scriviMetadati("u1", [voce("richiesta")]);
    expect(leggiMetadati({})).toBeNull();
    expect(leggiMetadati({ ...buoni, origine: "calendario" })).toBeNull();
    expect(leggiMetadati({ ...buoni, voci_0: "r:non-un-id:18000" })).toBeNull();
    expect(leggiMetadati({ origine: buoni.origine!, utente: "u1" })).toBeNull();
  });
});
