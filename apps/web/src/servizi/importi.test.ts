import { describe, expect, it } from "vitest";
import { inCentesimi, perCampo } from "./importi";

describe("importi in centesimi", () => {
  it.each([
    ["30", 3000],
    ["30,50", 3050],
    ["30.50", 3050],
    ["30,5", 3050],
    ["1.500", 150000],
    ["1.500,25", 150025],
    ["€ 180", 18000],
    ["0,29", 29],
    ["0", 0],
  ])("legge %s", (testo, atteso) => expect(inCentesimi(testo)).toBe(atteso));

  it("campo vuoto vuol dire importo libero", () => expect(inCentesimi("  ")).toBeNull());

  it.each(["abc", "-5", "3,555", "1,500.00", "99999999999"])("rifiuta %s", (testo) => expect(inCentesimi(testo)).toBeUndefined());

  it("scrive il valore per il campo e lo rilegge uguale", () => {
    expect(perCampo(3050)).toBe("30,50");
    expect(perCampo(null)).toBe("");
    expect(inCentesimi(perCampo(123456789))).toBe(123456789);
  });
});
