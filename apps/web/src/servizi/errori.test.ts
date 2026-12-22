import { describe, expect, it } from "vitest";
import { leggiErrore } from "./errori";

describe("leggiErrore", () => {
  it("legge il messaggio e il primo errore di ogni campo", () => {
    const corpo = {
      title: "Dati non validi",
      status: 400,
      detail: "Alcuni campi non sono corretti.",
      errors: [
        { campo: "password", messaggio: "La password deve avere almeno 12 caratteri." },
        { campo: "password", messaggio: "La password è troppo comune." },
        { campo: "email", messaggio: "L'email non è valida." },
      ],
    };
    expect(leggiErrore(corpo)).toEqual({
      messaggio: "Alcuni campi non sono corretti.",
      campi: { password: "La password deve avere almeno 12 caratteri.", email: "L'email non è valida." },
    });
  });

  it("senza un corpo leggibile non inventa messaggi", () => {
    expect(leggiErrore(undefined)).toEqual({ messaggio: null, campi: {} });
    expect(leggiErrore("Bad Gateway")).toEqual({ messaggio: null, campi: {} });
    expect(leggiErrore({ detail: "  ", errors: [{ campo: 3 }] })).toEqual({ messaggio: null, campi: {} });
  });
});
