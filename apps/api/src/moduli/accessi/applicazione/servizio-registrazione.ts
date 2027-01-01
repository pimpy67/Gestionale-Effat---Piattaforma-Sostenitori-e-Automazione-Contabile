import { BadRequestException, Injectable } from "@nestjs/common";
import { ErroreValidazione } from "../../../comune/errori/errore-validazione";
import { dopo, GIORNO, Orologio } from "../../../comune/orologio/orologio";
import type { Identita } from "../../../comune/sicurezza/identita";
import { RepositoryImpostazioni } from "../../impostazioni/dati/repository-impostazioni";
import { InvioEmail } from "../../notifiche/applicazione/invio-email";
import { RepositoryOspiti } from "../dati/repository-ospiti";
import { RepositoryTokenMonouso } from "../dati/repository-sessioni";
import { RepositoryUtenti, UtenteCompleto } from "../dati/repository-utenti";
import { DURATA_CONFERMA_EMAIL, DURATA_LINK_OSPITE, ImpostazioniAccessi } from "./impostazioni-accessi";
import * as modelli from "./modelli-email";
import { PortaAccessi } from "./porta-accessi";
import { generaToken, impronta, normalizzaEmail } from "./segreti";
import { ServizioPassword } from "./servizio-password";
import { ServizioSessioni, SessioneAperta } from "./servizio-sessioni";

export interface DatiNuovaRegistrazione {
  nome: string;
  cognome: string;
  email: string;
  password: string;
  presaVisioneInformativa?: boolean;
  consensoNewsletter?: boolean;
  consensoPostSocial?: boolean;
  richiesta?: string; // quella da cui era partito: ci torna dopo la conferma (SOS-01 AC-02)
}

// Registrazione libera (FR-REG-01, SOS-01), conferma dell'email e accesso ospite (FR-REG-05).
// Ogni risposta è uguale che l'email sia registrata o no (FR-SEC-01).
@Injectable()
export class ServizioRegistrazione {
  constructor(
    private readonly utenti: RepositoryUtenti,
    private readonly ospiti: RepositoryOspiti,
    private readonly token: RepositoryTokenMonouso,
    private readonly password: ServizioPassword,
    private readonly sessioni: ServizioSessioni,
    private readonly email: InvioEmail,
    private readonly orologio: Orologio,
    private readonly impostazioni: ImpostazioniAccessi,
    private readonly regole: RepositoryImpostazioni,
    private readonly porta: PortaAccessi,
  ) {}

  async registra(dati: DatiNuovaRegistrazione, chiama?: Identita): Promise<void> {
    const email = normalizzaEmail(dati.email);
    const adesso = this.orologio.adesso();

    // Chi era ospite con la stessa email e la stessa versione dell'informativa non la rilegge (SOS-01 AC-08).
    const ospite = chiama?.tipo === "ospite" ? await this.ospiti.trovaPerId(chiama.id) : null;
    const ospiteCollegabile = ospite && !ospite.utente_id && ospite.email === email ? ospite : null;
    const informativaGiaLetta = ospiteCollegabile?.informativa_versione === this.impostazioni.versioneInformativa;
    if (!dati.presaVisioneInformativa && !informativaGiaLetta) {
      throw new ErroreValidazione([
        { campo: "presaVisioneInformativa", messaggio: "Per registrarti devi prendere visione dell'informativa privacy." },
      ]);
    }

    // La password si controlla sempre, anche se l'email esiste già: la risposta non deve cambiare.
    const hashPassword = await this.password.preparaHash(dati.password);

    const esistente = await this.utenti.trovaPerEmail(email);
    if (esistente) return this.avvisaTitolare(esistente, dati.richiesta);
    // A porta chiusa la risposta è la stessa, ma non nasce nulla e non parte nessuna email (FR-REG-07).
    if (!(await this.porta.puoEntrare(email))) return;

    const utente = await this.utenti.creaRegistrato({
      nome: dati.nome.trim(),
      cognome: dati.cognome.trim(),
      email,
      hashPassword,
      informativaVersione: this.impostazioni.versioneInformativa,
      consensi: { newsletter: !!dati.consensoNewsletter, postSocial: !!dati.consensoPostSocial },
      ospiteId: ospiteCollegabile?.id,
      adesso,
    });
    if (!utente) {
      // Registrata nel frattempo da un'altra richiesta: stesso comportamento dell'email esistente.
      const vincitore = await this.utenti.trovaPerEmail(email);
      if (vincitore) await this.avvisaTitolare(vincitore, dati.richiesta);
      return;
    }
    await this.inviaConferma(utente, dati.richiesta);
  }

  // Il link di conferma attiva l'account ed entra subito nell'area riservata (SOS-01 AC-02).
  async confermaEmail(token: string): Promise<SessioneAperta> {
    const adesso = this.orologio.adesso();
    const usato = await this.token.consuma(impronta(token), "conferma_email", adesso);
    const utente = usato?.utente_id ? await this.utenti.trovaPerId(usato.utente_id) : null;
    if (!utente || utente.stato !== "attivo") {
      throw new BadRequestException("Il link non è valido o è scaduto: chiedine uno nuovo.");
    }
    await this.utenti.confermaEmail(utente.id, adesso);
    await this.utenti.registraAccesso(utente.id, adesso);
    return this.sessioni.apriPerUtente((await this.utenti.trovaPerId(utente.id))!); // riletto: un padrino storico è diventato sostenitore
  }

  // Link scaduto: se ne chiede un altro (SOS-01 AC-06).
  async nuovoInvioConferma(emailInserita: string, richiesta?: string): Promise<void> {
    const utente = await this.utenti.trovaPerEmail(normalizzaEmail(emailInserita));
    if (!utente || utente.email_confermata_il || utente.stato !== "attivo") return;
    await this.inviaConferma(utente, richiesta);
  }

  // L'ospite lascia solo l'email e prende visione dell'informativa; riceve un link senza password.
  // Se era partito da una richiesta, il link lo riporta lì (SOS-03 AC-02).
  async richiediAccessoOspite(emailInserita: string, presaVisioneInformativa: boolean, richiesta?: string): Promise<void> {
    if (!presaVisioneInformativa) {
      throw new ErroreValidazione([
        { campo: "presaVisioneInformativa", messaggio: "Per entrare devi prendere visione dell'informativa privacy." },
      ]);
    }
    const email = normalizzaEmail(emailInserita);
    const adesso = this.orologio.adesso();

    const utente = await this.utenti.trovaPerEmail(email);
    if (utente) {
      const testo = modelli.ospiteGiaRegistrato(utente.nome, this.linkAccesso(richiesta));
      await this.email.invia({ indirizzo: email, destinatario: { utenteId: utente.id }, ...testo });
      return;
    }

    if (!(await this.porta.puoEntrare(email))) return;

    const versione = this.impostazioni.versioneInformativa;
    const giorni = (await this.regole.leggi()).ospiteDurata;
    const scadenza = dopo(adesso, giorni * GIORNO);
    const precedente = await this.ospiti.trovaUltimoNonRegistrato(email);
    const ospite = !precedente
      ? await this.ospiti.crea(email, versione, adesso, scadenza)
      : precedente.scade_il <= adesso
        ? await this.ospiti.rinnova(precedente.id, versione, adesso, scadenza)
        : precedente;

    const token = generaToken();
    await this.token.crea({ ospiteId: ospite.id }, "accesso_ospite", impronta(token), dopo(adesso, DURATA_LINK_OSPITE), adesso);
    const testo = modelli.accessoOspite(this.impostazioni.link("ospite", token) + (richiesta ? `&richiesta=${richiesta}` : ""), giorni);
    await this.email.invia({ indirizzo: email, destinatario: { ospiteId: ospite.id }, ...testo });
  }

  async entraComeOspite(token: string): Promise<SessioneAperta> {
    const adesso = this.orologio.adesso();
    const usato = await this.token.consuma(impronta(token), "accesso_ospite", adesso);
    const ospite = usato?.ospite_id ? await this.ospiti.trovaPerId(usato.ospite_id) : null;
    if (!ospite || ospite.utente_id || ospite.scade_il <= adesso) {
      throw new BadRequestException("Il link non è valido o è scaduto: chiedine uno nuovo.");
    }
    return this.sessioni.apriPerOspite(ospite);
  }

  private async inviaConferma(utente: UtenteCompleto, richiesta?: string): Promise<void> {
    const adesso = this.orologio.adesso();
    const token = generaToken();
    await this.token.crea({ utenteId: utente.id }, "conferma_email", impronta(token), dopo(adesso, DURATA_CONFERMA_EMAIL), adesso);
    const testo = modelli.confermaEmail(utente.nome, this.impostazioni.link("conferma-email", token) + (richiesta ? `&richiesta=${richiesta}` : ""));
    await this.email.invia({ indirizzo: utente.email, destinatario: { utenteId: utente.id }, ...testo });
  }

  private linkAccesso(richiesta?: string): string {
    return `${this.impostazioni.urlApp}/accesso${richiesta ? `?ritorno=/vetrina/${richiesta}` : ""}`;
  }

  private async avvisaTitolare(utente: UtenteCompleto, richiesta?: string): Promise<void> {
    const testo = modelli.registrazioneGiaPresente(
      utente.nome,
      this.linkAccesso(richiesta),
      `${this.impostazioni.urlApp}/password-dimenticata`,
    );
    await this.email.invia({ indirizzo: utente.email, destinatario: { utenteId: utente.id }, ...testo });
  }
}
