import { ConflictException, Injectable, Logger, NotFoundException } from "@nestjs/common";
import { CodaLavori } from "../../../comune/coda/coda-lavori";
import { ErroreValidazione } from "../../../comune/errori/errore-validazione";
import { Orologio } from "../../../comune/orologio/orologio";
import { oggiInItalia } from "../../famiglie/dominio/uscita";
import { RepositoryImpostazioni } from "../../impostazioni/dati/repository-impostazioni";
import { type DateRinnovo, giornoMese } from "../../impostazioni/dominio/impostazioni";
import { InvioEmail } from "../../notifiche/applicazione/invio-email";
import { RepositoryPreferenze } from "../../notifiche/dati/repository-preferenze";
import { type AdozioneCompleta, type FiltriAdozioni, RepositoryAdozioni } from "../dati/repository-adozioni";
import { annoDaRinnovare, entroQuando, erroreDataChiusura, promemoriaDovuto, ultimoAnnoScaduto } from "../dominio/rinnovi";
import { ImpostazioniDonazioni } from "./impostazioni-donazioni";
import * as modelli from "./modelli-email";
import { nomeDi } from "./servizio-donazioni";

// Adozioni: chiusura, riaffido e rinnovo annuale (AMM-03, FR-ADO-01..04).
// La stessa risposta per quello che non c'è e per quello che è di un altro (cap. 13.2).
const nonTrovata = () => new NotFoundException("Adozione non trovata.");

@Injectable()
export class ServizioAdozioni {
  private readonly logger = new Logger("Adozioni");

  constructor(
    private readonly repository: RepositoryAdozioni,
    private readonly email: InvioEmail,
    private readonly impostazioni: ImpostazioniDonazioni,
    private readonly regole: RepositoryImpostazioni,
    private readonly orologio: Orologio,
    private readonly coda: CodaLavori,
    private readonly preferenze: RepositoryPreferenze,
  ) {}

  elenca(filtri: FiltriAdozioni, pagina: number, dimensione: number) {
    return this.repository.elenca(filtri, pagina, dimensione);
  }

  async trova(id: string): Promise<AdozioneCompleta> {
    const adozione = await this.repository.trova(id);
    if (!adozione) throw nonTrovata();
    return adozione;
  }

  async chiudi(id: string, data: string, motivo: string, autoreId: string): Promise<AdozioneCompleta> {
    const adozione = await this.trova(id);
    if (adozione.stato === "chiusa") throw giaChiusa();
    const errore = erroreDataChiusura(data, adozione.inizio.toISOString().slice(0, 10), this.oggi());
    if (errore) throw new ErroreValidazione([{ campo: "data", messaggio: errore }]);
    if (!(await this.repository.chiudi(id, new Date(data), motivo.trim(), autoreId))) throw giaChiusa();
    await this.manda(adozione, modelli.adozioneChiusa(nomeDi(adozione), adozione.bambino.nome, `${this.impostazioni.urlApp}/vetrina`));
    return this.trova(id);
  }

  async sostegni(utenteId: string) {
    const [adozioni, interventi, inAttesa] = await Promise.all([this.repository.diUtente(utenteId), this.repository.interventiDi(utenteId), this.repository.inAttesaDi(utenteId)]);
    return { adozioni, interventi, inAttesa, bambinoDaTrovare: adozioni.length === 0 && (await this.repository.padrinoStorico(utenteId)) };
  }

  // L'annualità che il padrino può pagare: prima quella rimasta indietro, poi l'anno prossimo (FR-ADO-04).
  async annualitaDaPagare(id: string, utenteId: string): Promise<string> {
    const adozione = await this.trova(id);
    if (adozione.sostenitore.utente_id !== utenteId) throw nonTrovata();
    if (adozione.stato === "chiusa") throw giaChiusa();
    const { rinnovo } = await this.regole.leggi();
    const anno = annoRinnovabile(adozione, this.oggi(), rinnovo);
    if (anno === null) throw new ConflictException(`L'anno è già pagato: il rinnovo si apre il ${giornoMese(rinnovo.primo)}.`);
    return (await this.repository.apriAnnualita(adozione, anno)).id;
  }

  rinnovabile(adozione: AdozioneCompleta, date: DateRinnovo): number | null {
    return adozione.stato === "attiva" ? annoRinnovabile(adozione, this.oggi(), date) : null;
  }

  async avvia(): Promise<void> {
    await this.coda.pianifica("rinnovi-adozioni", "0 9 * * *", () => this.controlla());
  }

  // Ogni giorno: i due promemoria di fine anno, poi le annualità non pagate diventano "non rinnovate".
  async controlla(): Promise<void> {
    const oggi = this.oggi();
    const { rinnovo } = await this.regole.leggi();
    const anno = annoDaRinnovare(oggi, rinnovo);
    let promemoria = 0;
    for (const adozione of anno === null ? [] : await this.repository.attivePrimaDel(anno)) {
      const annualita = await this.repository.apriAnnualita(adozione, anno!);
      if (!adozione.sostenitore.utente_id) continue; // senza account non può rinnovare da qui
      if (!(await this.preferenze.accetta(adozione.sostenitore.utente_id, "promemoria"))) continue; // FR-COM-01
      const quale = annualita.stato === "in_attesa" ? promemoriaDovuto(oggi, annualita.promemoria_inviati, rinnovo) : null;
      if (!quale || !(await this.repository.segnaPromemoria(annualita.id, annualita.promemoria_inviati, quale))) continue;
      await this.manda(adozione, modelli.promemoriaRinnovo(nomeDi(adozione), adozione.bambino.nome, anno!, annualita.importo_centesimi, entroQuando(oggi, rinnovo), `${this.impostazioni.urlApp}/area-riservata`));
      promemoria++;
    }
    const nonRinnovate = await this.repository.segnaNonRinnovate(ultimoAnnoScaduto(oggi, rinnovo));
    if (promemoria + nonRinnovate > 0) this.logger.log(`Promemoria di rinnovo: ${promemoria}. Non rinnovate: ${nonRinnovate}.`);
  }

  private oggi = () => oggiInItalia(this.orologio.adesso());

  // A chi non ha un account il gestionale non scrive: lo segue l'associazione (FR-STO-02).
  private async manda(a: AdozioneCompleta, testo: modelli.TestoEmail): Promise<void> {
    if (a.sostenitore.utente_id && a.sostenitore.email) await this.email.invia({ indirizzo: a.sostenitore.email, destinatario: { sostenitoreId: a.sostenitore_id }, ...testo });
  }
}

const giaChiusa = () => new ConflictException("Questa adozione è già chiusa.");

function annoRinnovabile(adozione: AdozioneCompleta, oggi: string, date: DateRinnovo): number | null {
  const indietro = adozione.annualita.find((a) => a.stato !== "pagata");
  if (indietro) return indietro.anno;
  const anno = annoDaRinnovare(oggi, date);
  return anno !== null && !adozione.annualita.some((a) => a.anno === anno) ? anno : null;
}
