import { leggiOrdinamento, ParametriPaginazione, salto } from "./paginazione";

describe("Paginazione (cap. 11.3)", () => {
  const ammessi = ["creatoIl", "cognome"] as const;
  const predefinito = { campo: "creatoIl" as const, direzione: "desc" as const };

  it("usa l'ordinamento predefinito se sort manca", () => {
    expect(leggiOrdinamento(undefined, ammessi, predefinito)).toEqual(predefinito);
  });

  it("legge il campo crescente e, con il meno davanti, decrescente", () => {
    expect(leggiOrdinamento("cognome", ammessi, predefinito)).toEqual({ campo: "cognome", direzione: "asc" });
    expect(leggiOrdinamento("-cognome", ammessi, predefinito)).toEqual({ campo: "cognome", direzione: "desc" });
  });

  it("rifiuta i campi non ammessi", () => {
    expect(leggiOrdinamento("hash_password", ammessi, predefinito)).toBeNull();
  });

  it("calcola quante righe saltare; predefiniti pagina 1 e 20 righe", () => {
    const parametri = new ParametriPaginazione();
    expect(parametri.page).toBe(1);
    expect(parametri.pageSize).toBe(20);
    expect(salto(Object.assign(parametri, { page: 3, pageSize: 20 }))).toBe(40);
  });
});
