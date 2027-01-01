import { describe, expect, it } from "vitest";
import { aCapo } from "./disegnaCartolina";

const misura = (t: string) => t.length;

describe("testo della cartolina (FR-CAT-03)", () => {
  it("va a capo fra le parole", () => expect(aCapo("tanti auguri  di cuore", 12, misura)).toEqual(["tanti auguri", "di cuore"]));
  it("spezza una parola che non ci sta", () => expect(aCapo("ciao abcdefghij", 4, misura)).toEqual(["ciao", "abcd", "efgh", "ij"]));
  it("senza testo non c'è nessuna riga", () => expect(aCapo("  ", 4, misura)).toEqual([]));
});
