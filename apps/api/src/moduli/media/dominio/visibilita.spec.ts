import { ChiGuarda, ConsensiFamiglia, FotoDaVedere, livelliVisibili, puoVedere } from "./visibilita";

const TUTTI_I_CONSENSI = { padrino: true, pubblicazione: true };
const NESSUN_CONSENSO = { padrino: false, pubblicazione: false };
const PUBBLICA: FotoDaVedere = { visibilita: "pubblica", nascosta: false, sua: false };
const RISERVATA: FotoDaVedere = { visibilita: "riservata", nascosta: false, sua: false };
const NASCOSTA: FotoDaVedere = { visibilita: "pubblica", nascosta: true, sua: false };

const sostenitore: ChiGuarda = { ruoli: ["sostenitore"], aggiornaSchede: false, preparaRichieste: false, padrinoDelBambino: false };
const padrino: ChiGuarda = { ruoli: ["sostenitore"], aggiornaSchede: false, preparaRichieste: false, padrinoDelBambino: true };
const ospite: ChiGuarda = { ruoli: ["ospite"], aggiornaSchede: false, preparaRichieste: false, padrinoDelBambino: false };
const volontario: ChiGuarda = { ruoli: ["volontario"], aggiornaSchede: false, preparaRichieste: false, padrinoDelBambino: false };
const volontarioAbilitato: ChiGuarda = { ruoli: ["volontario"], aggiornaSchede: true, preparaRichieste: false, padrinoDelBambino: false };
const amministratore: ChiGuarda = { ruoli: ["amministratore"], aggiornaSchede: false, preparaRichieste: false, padrinoDelBambino: false };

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

  it("chi prepara le richieste vede le foto pubbliche, mai le riservate o le nascoste", () => {
    const prepara = { ...volontario, preparaRichieste: true };
    expect(puoVedere(prepara, PUBBLICA, TUTTI_I_CONSENSI)).toBe(true);
    expect(puoVedere(prepara, PUBBLICA, NESSUN_CONSENSO)).toBe(false);
    expect(puoVedere(prepara, RISERVATA, TUTTI_I_CONSENSI)).toBe(false);
    expect(puoVedere(prepara, NASCOSTA, TUTTI_I_CONSENSI)).toBe(false);
  });

  it("una foto riservata la vedono solo il padrino del bambino e l'amministratore", () => {
    expect(puoVedere(padrino, RISERVATA, TUTTI_I_CONSENSI)).toBe(true);
    expect(puoVedere(amministratore, RISERVATA, TUTTI_I_CONSENSI)).toBe(true);
    expect(puoVedere(sostenitore, RISERVATA, TUTTI_I_CONSENSI)).toBe(false);
    expect(puoVedere(ospite, RISERVATA, TUTTI_I_CONSENSI)).toBe(false);
    expect(puoVedere(volontarioAbilitato, RISERVATA, TUTTI_I_CONSENSI)).toBe(false);
  });

  it("il volontario riapre le foto che ha caricato lui, se il consenso c'è e nessuno le ha nascoste", () => {
    const sua = { ...RISERVATA, sua: true };
    expect(puoVedere(volontario, sua, TUTTI_I_CONSENSI)).toBe(true);
    expect(puoVedere(volontario, { ...PUBBLICA, sua: true }, TUTTI_I_CONSENSI)).toBe(true);
    expect(puoVedere(volontario, sua, { padrino: false, pubblicazione: true })).toBe(false);
    expect(puoVedere(volontario, { ...sua, nascosta: true }, TUTTI_I_CONSENSI)).toBe(false);
    // Chi non è più volontario non riapre niente.
    expect(puoVedere(sostenitore, sua, TUTTI_I_CONSENSI)).toBe(false);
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

// Il filtro del database deve dire le stesse cose di puoVedere, per ogni combinazione.
describe("livelli visibili coerenti con puoVedere", () => {
  const ruoli = [["ospite"], ["sostenitore"], ["volontario"], ["amministratore"]];
  const consensiPossibili: ConsensiFamiglia[] = [NESSUN_CONSENSO, TUTTI_I_CONSENSI, { padrino: true, pubblicazione: false }, { padrino: false, pubblicazione: true }];
  for (const r of ruoli)
    for (const aggiorna of [false, true])
     for (const preparaRichieste of [false, true])
      for (const padrinoDelBambino of [false, true])
        for (const consensi of consensiPossibili)
          for (const visibilita of ["pubblica", "riservata"] as const)
            for (const nascosta of [false, true])
             for (const sua of [false, true]) {
              const chi: ChiGuarda = { ruoli: r, aggiornaSchede: aggiorna, preparaRichieste, padrinoDelBambino };
              const foto = { visibilita, nascosta, sua };
              it(`${r.join(",")} aggiorna=${aggiorna} prepara=${preparaRichieste} padrino=${padrinoDelBambino} ${JSON.stringify(consensi)} ${visibilita} nascosta=${nascosta} sua=${sua}`, () => {
                const livelli = livelliVisibili(chi, consensi);
                const dalDatabase = livelli.some((l) => l.visibilita === visibilita && (l.nascosta === "qualsiasi" || l.nascosta === nascosta) && (!l.soloSue || sua));
                expect(dalDatabase).toBe(puoVedere(chi, foto, consensi));
              });
            }
});
