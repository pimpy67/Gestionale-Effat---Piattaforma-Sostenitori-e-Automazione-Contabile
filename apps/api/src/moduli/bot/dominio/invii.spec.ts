import { generaCodice, normalizzaCodice, NOTA_PER_FAMIGLIA, NOTA_SENZA_CONSENSO, smistaTesti, titoloProposto } from "./invii";

const invio = { testo: " Va a scuola volentieri ", file: [{ testo: "Il primo giorno" }, {}] };

it("il titolo proposto ha il nome del bambino, mai quello di una famiglia (AMM-01)", () => {
  expect(titoloProposto("Adozione scolastica", "Grace")).toBe("La scuola di Grace");
  expect(titoloProposto("Bicicletta", "Grace")).toBe("Bicicletta per Grace");
  expect(titoloProposto("Casa", null)).toBe("Casa per una famiglia");
});

describe("testi di un invio del bot (FR-BOT-04, VOL-02 AC-06 e AC-07)", () => {
  it("senza informazioni sulla salute: la notizia al padrino, ogni didascalia alla sua foto", () => {
    expect(smistaTesti({ ...invio, salute: false }, { bambino: true, consensoSalute: false })).toEqual({ nota: null, notizia: "Va a scuola volentieri", didascalie: ["Il primo giorno", null], avviso: null });
  });

  it("con informazioni sulla salute tutti i testi vanno nel campo sanitario, anche le didascalie", () => {
    expect(smistaTesti({ ...invio, salute: true }, { bambino: true, consensoSalute: true })).toEqual({ nota: "Va a scuola volentieri\n\nIl primo giorno", notizia: null, didascalie: [null, null], avviso: null });
  });

  it("senza consenso, o per una famiglia, non si registra nessun testo e lo si dice", () => {
    const niente = { nota: null, notizia: null, didascalie: [null, null] };
    expect(smistaTesti({ ...invio, salute: true }, { bambino: true, consensoSalute: false })).toEqual({ ...niente, avviso: NOTA_SENZA_CONSENSO });
    expect(smistaTesti({ ...invio, salute: true }, { bambino: false, consensoSalute: true })).toEqual({ ...niente, avviso: NOTA_PER_FAMIGLIA });
    expect(smistaTesti({ salute: true, file: [{}] }, { bambino: true, consensoSalute: false }).avviso).toBeNull();
  });
});

describe("codice di collegamento (FR-BOT-02)", () => {
  it("8 caratteri che non si confondono; spazi, trattini e minuscole non contano", () => {
    const codice = generaCodice();
    expect(codice).toMatch(/^[A-HJKMNP-Z2-9]{8}$/);
    expect(normalizzaCodice(` ${codice.slice(0, 4).toLowerCase()}-${codice.slice(4)} `)).toBe(codice);
  });
});
