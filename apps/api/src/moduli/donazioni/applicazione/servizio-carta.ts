import { BadRequestException, ConflictException, ForbiddenException, Injectable, Logger, NotFoundException, ServiceUnavailableException } from "@nestjs/common";
import { CodaLavori } from "../../../comune/coda/coda-lavori";
import { dopo, GIORNO, MINUTO, Orologio } from "../../../comune/orologio/orologio";
import type { Identita } from "../../../comune/sicurezza/identita";
import { InvioEmail } from "../../notifiche/applicazione/invio-email";
import { type DonazioneConSostenitore, RepositoryDonazioni, type VoceDaPagare } from "../dati/repository-donazioni";
import { leggiMetadati, scriviMetadati } from "../dominio/voci-carta";
import { AvvisiPreferiti } from "./avvisi-preferiti";
import { ImpostazioniDonazioni } from "./impostazioni-donazioni";
import { FirmaNonValida, Pagamenti, PagamentiNonDisponibili, type SessionePagamento } from "./pagamenti";
import { ringraziamento } from "./servizio-donazioni";

const DURATA_PAGINA = 60 * MINUTO; // oltre, chi non ha pagato ricomincia: meno richieste pagate due volte
const GIORNI_CONTROLLO = 3;
const MINIMO_CENTESIMI = 50; // sotto, Stripe rifiuta il pagamento

// Donare con carta o Satispay (SOS-04). La conferma arriva da tre strade: la notifica di Stripe, il ritorno
// di chi ha pagato e il controllo periodico. Ognuna passa da "registra", che scrive la donazione una volta sola.
@Injectable()
export class ServizioCarta {
  private readonly logger = new Logger("Carta");

  constructor(
    private readonly repository: RepositoryDonazioni,
    private readonly pagamenti: Pagamenti,
    private readonly email: InvioEmail,
    private readonly impostazioni: ImpostazioniDonazioni,
    private readonly orologio: Orologio,
    private readonly avvisi: AvvisiPreferiti,
    private readonly coda: CodaLavori,
  ) {}

  // Apre la pagina di Stripe: nel gestionale non cambia niente finché il pagamento non riesce (AC-02).
  async paga(utenteId: string, daPagare: VoceDaPagare[]): Promise<string> {
    const pronte = await this.repository.preparaCarta(utenteId, daPagare);
    if (pronte === "non_disponibile") throw new ConflictException("Una delle voci non è più disponibile: aggiorna la pagina.");
    if (pronte === "gia_in_attesa") throw new ConflictException("Hai già un bonifico in attesa per questa voce: se non l'hai fatto, annullalo dalle tue donazioni e poi paga con la carta.");
    if (pronte.voci.reduce((somma, v) => somma + v.importo, 0) < MINIMO_CENTESIMI) throw new BadRequestException("Con la carta si dona da 0,50 euro in su.");
    return this.conStripe(() =>
      this.pagamenti.crea({
        email: pronte.email,
        righe: pronte.voci.map(({ nome, importo }) => ({ nome, importoCentesimi: importo })),
        metadati: scriviMetadati(utenteId, pronte.voci),
        scade: dopo(this.orologio.adesso(), DURATA_PAGINA),
        urlRitorno: `${this.impostazioni.urlApp}/pagamento?sessione={CHECKOUT_SESSION_ID}`, // il codice lo mette Stripe
        urlAnnulla: `${this.impostazioni.urlApp}/${daPagare.some((v) => "annualitaId" in v) ? "area-riservata" : "dona?pagamento=annullato"}`,
      }),
    );
  }

  // Chi torna dalla pagina di Stripe vede subito la donazione, anche se la notifica non è ancora arrivata.
  async verifica(sessioneId: string, chi: Identita): Promise<string | null> {
    const sessione = await this.conStripe(() => this.pagamenti.leggi(sessioneId));
    const letti = sessione && leggiMetadati(sessione.metadati);
    if (!letti) throw new NotFoundException("Pagamento non trovato.");
    if (letti.utenteId !== chi.id) throw new ForbiddenException("Questo pagamento non è tuo.");
    return (await this.registra(sessione!))?.id ?? null;
  }

  async notifica(corpo: Buffer, firma: string): Promise<void> {
    let notizia;
    try {
      notizia = this.pagamenti.daNotifica(corpo, firma);
    } catch (errore) {
      if (errore instanceof FirmaNonValida) throw new BadRequestException("Firma non valida.");
      if (errore instanceof PagamentiNonDisponibili) throw nonDisponibile();
      throw errore;
    }
    if (!notizia || !leggiMetadati(notizia.metadati)) return; // altri eventi, o il calendario solidale
    const { id } = notizia;
    const sessione = await this.conStripe(() => this.pagamenti.leggi(id));
    if (sessione) await this.registra(sessione);
  }

  async avvia(): Promise<void> {
    await this.coda.pianifica("controllo-pagamenti", "*/15 * * * *", () => this.controlla());
  }

  // Le conferme mai arrivate si recuperano chiedendo a Stripe (AC-04).
  async controlla(): Promise<number> {
    let recuperate = 0;
    for (const sessione of await this.pagamenti.concluseDal(dopo(this.orologio.adesso(), -GIORNI_CONTROLLO * GIORNO))) {
      if (!sessione.pagata || !leggiMetadati(sessione.metadati)) continue;
      if (sessione.pagamentoId && (await this.repository.idPerPagamento(sessione.pagamentoId))) continue;
      try {
        if (await this.registra(sessione)) recuperate++;
      } catch (errore) {
        this.logger.error(`Pagamento ${sessione.pagamentoId} non registrato: ${(errore as Error).message}`); // gli altri vanno avanti
      }
    }
    if (recuperate) this.logger.log(`Pagamenti recuperati: ${recuperate}.`);
    return recuperate;
  }

  private async registra(sessione: SessionePagamento): Promise<DonazioneConSostenitore | null> {
    const letti = leggiMetadati(sessione.metadati);
    if (!sessione.pagata || !sessione.pagamentoId || !letti) return null;
    const adesso = this.orologio.adesso();
    const { nuova, donazione } = await this.repository.registraCarta(
      letti.utenteId,
      letti.voci,
      { pagamentoId: sessione.pagamentoId, importoCentesimi: sessione.importoCentesimi, metodo: sessione.metodo, giorno: sessione.pagataIl ?? adesso },
      adesso,
    );
    if (nuova) {
      await this.email.invia(ringraziamento(donazione, this.impostazioni.urlApp));
      await this.avvisi.sostenute(donazione.quote.map((q) => q.richiesta_id), donazione.sostenitore_id);
    }
    return donazione;
  }

  private async conStripe<T>(lavoro: () => Promise<T>): Promise<T> {
    try {
      return await lavoro();
    } catch (errore) {
      if (errore instanceof PagamentiNonDisponibili) throw nonDisponibile();
      throw errore;
    }
  }
}

const nonDisponibile = () => new ServiceUnavailableException("Il pagamento con carta non è disponibile, riprova tra poco. Quello che hai scelto resta nel carrello.");
