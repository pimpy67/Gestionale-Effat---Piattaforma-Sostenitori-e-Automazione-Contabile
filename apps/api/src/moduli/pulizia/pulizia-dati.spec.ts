import { mesiFa } from "./pulizia-dati";

describe("i mesi di conservazione (NFR-09)", () => {
  it.each([
    ["2026-12-29T03:30:00Z", 6, "2026-06-29T03:30:00.000Z"],
    ["2026-08-31T03:30:00Z", 6, "2026-02-28T03:30:00.000Z"],
    ["2028-02-29T03:30:00Z", 12, "2027-02-28T03:30:00.000Z"],
    ["2026-03-15T03:30:00Z", 120, "2016-03-15T03:30:00.000Z"],
  ])("da %s, %i mesi fa", (adesso, mesi, atteso) => expect(mesiFa(new Date(adesso), mesi).toISOString()).toBe(atteso));
});
