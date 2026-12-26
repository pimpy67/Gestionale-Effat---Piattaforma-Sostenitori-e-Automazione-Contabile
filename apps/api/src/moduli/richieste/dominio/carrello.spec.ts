import { erroreImporto, leggiVoce } from "./carrello";

describe("carrello (SOS-03)", () => {
  it("l'importo di una voce fissa è un multiplo del listino, o libero (AC-08)", () => {
    expect(erroreImporto(1000, 3000)).toBeNull();
    expect(erroreImporto(1000, 2500)).toMatch("prezzo");
    expect(erroreImporto(null, 2500)).toBeNull();
    expect(erroreImporto(null, undefined)).toMatch("importo");
  });

  it("riconosce una richiesta, una voce fissa e niente altro", () => {
    expect(leggiVoce("RIC-0042")).toEqual({ codice: "RIC-0042" });
    expect(leggiVoce("0197a2b4-7d61-7e61-82ff-8803012c800b")).toEqual({ categoriaId: "0197a2b4-7d61-7e61-82ff-8803012c800b" });
    for (const strano of ["", "RIC-1", "materassi", "RIC-0042 "]) expect(leggiVoce(strano)).toBeNull();
  });
});
