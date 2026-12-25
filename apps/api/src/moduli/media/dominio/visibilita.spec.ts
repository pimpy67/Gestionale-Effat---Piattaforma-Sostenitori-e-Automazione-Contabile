import { ChiGuarda, FotoDaVedere, puoVedere } from "./visibilita";

const TUTTI_I_CONSENSI = { padrino: true, pubblicazione: true };
const NESSUN_CONSENSO = { padrino: false, pubblicazione: false };
const PUBBLICA: FotoDaVedere = { visibilita: "pubblica", nascosta: false };
const RISERVATA: FotoDaVedere = { visibilita: "riservata", nascosta: false };
const NASCOSTA: FotoDaVedere = { visibilita: "pubblica", nascosta: true };

const sostenitore: ChiGuarda = { ruoli: ["sostenitore"], aggiornaSchede: false, padrinoDelBambino: false };
const padrino: ChiGuarda = { ruoli: ["sostenitore"], aggiornaSchede: false, padrinoDelBambino: true };
const ospite: ChiGuarda = { ruoli: ["ospite"], aggiornaSchede: false, padrinoDelBambino: false };
const volontario: ChiGuarda = { ruoli: ["volontario"], aggiornaSchede: false, padrinoDelBambino: false };
const volontarioAbilitato: ChiGuarda = { ruoli: ["volontario"], aggiornaSchede: true, padrinoDelBambino: false };
const amministratore: ChiGuarda = { ruoli: ["amministratore"], aggiornaSchede: false, padrinoDelBambino: false };

describe("visibilità delle foto (FR-FOTO-01, FR-CON-01)", () => {
  it("senza consenso della famiglia nessuno vede la foto, nemmeno l'amministratore", () => {
    for (const chi of [sostenitore, padrino, ospite, volontarioAbilitato, amministratore]) {
      expect(puoVedere(chi, PUBBLICA, NESSUN_CONSENSO)).toBe(false);
      expect(puoVedere(chi, RISERVATA, NESSUN_CONSENSO)).toBe(false);
    }
  });

  it("una foto pubblica la vedono gli utenti registrati e l'ospite", () => {
    expect(puoVedere(ospite, PUBBLICA, TUTTI_I_CONSENSI)).toBe(true);
    expect(puoVedere(sostenitore, PUBBLICA, TUTTI_I_CONSENSI)).toBe(true);
  });

  it("il volontario vede la foto pubblica solo con il permesso di aggiornare le schede", () => {
    expect(puoVedere(volontario, PUBBLICA, TUTTI_I_CONSENSI)).toBe(false);
    expect(puoVedere(volontarioAbilitato, PUBBLICA, TUTTI_I_CONSENSI)).toBe(true);
  });

  it("una foto riservata la vedono solo il padrino del bambino e l'amministratore", () => {
    expect(puoVedere(padrino, RISERVATA, TUTTI_I_CONSENSI)).toBe(true);
    expect(puoVedere(amministratore, RISERVATA, TUTTI_I_CONSENSI)).toBe(true);
    expect(puoVedere(sostenitore, RISERVATA, TUTTI_I_CONSENSI)).toBe(false);
    expect(puoVedere(ospite, RISERVATA, TUTTI_I_CONSENSI)).toBe(false);
    expect(puoVedere(volontarioAbilitato, RISERVATA, TUTTI_I_CONSENSI)).toBe(false);
  });

  it("una foto riservata richiede il consenso al padrino, non solo alla pubblicazione", () => {
    expect(puoVedere(padrino, RISERVATA, { padrino: false, pubblicazione: true })).toBe(false);
    expect(puoVedere(padrino, PUBBLICA, { padrino: false, pubblicazione: true })).toBe(true);
  });

  it("una foto nascosta la vede solo l'amministratore", () => {
    expect(puoVedere(amministratore, NASCOSTA, TUTTI_I_CONSENSI)).toBe(true);
    expect(puoVedere(padrino, { ...RISERVATA, nascosta: true }, TUTTI_I_CONSENSI)).toBe(false);
    expect(puoVedere(volontarioAbilitato, NASCOSTA, TUTTI_I_CONSENSI)).toBe(false);
    expect(puoVedere(ospite, NASCOSTA, TUTTI_I_CONSENSI)).toBe(false);
  });
});
