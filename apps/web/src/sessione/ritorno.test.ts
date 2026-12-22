import { describe, expect, it } from "vitest";
import { conRitorno, percorsoRitorno } from "./ritorno";

describe("percorsoRitorno", () => {
  it("accetta un percorso dell'app", () => {
    expect(percorsoRitorno("/richieste/42?da=vetrina")).toBe("/richieste/42?da=vetrina");
  });

  it.each([null, "", "https://sito-esterno.example", "//sito-esterno.example", "/\\sito-esterno.example", "richieste"])(
    "rifiuta %j e usa l'area riservata",
    (valore) => {
      expect(percorsoRitorno(valore)).toBe("/area-riservata");
    },
  );

  it("codifica il percorso di ritorno nell'indirizzo", () => {
    expect(conRitorno("/accesso", "/richieste/42?da=vetrina")).toBe("/accesso?ritorno=%2Frichieste%2F42%3Fda%3Dvetrina");
  });
});
