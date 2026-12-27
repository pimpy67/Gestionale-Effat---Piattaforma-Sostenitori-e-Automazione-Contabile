import { Injectable } from "@nestjs/common";
import { type CampoNonValido, ErroreValidazione } from "../../../comune/errori/errore-validazione";
import { InvioEmail } from "../../notifiche/applicazione/invio-email";
import { emailDi, type DatiFiscali, RepositorySostenitori } from "../dati/repository-sostenitori";
import { detrazioneCambiata, erroreCodiceFiscale, normalizzaCodiceFiscale } from "../dominio/codice-fiscale";
import { codiceFiscaleCambiato } from "./modelli-email";

export interface ModificaDatiFiscali {
  codiceFiscale?: string;
  telefono?: string | null;
  aventeDiritto?: { nome: string; cognome: string; codiceFiscale: string } | null; // null = sono io
  opposizioneAgenziaEntrate?: boolean;
}

// I dati per la certificazione (SOS-02, FR-FIS-01): facoltativi, ma se ci sono devono essere giusti.
// Il codice fiscale lo cambia chi dona, con un'email di avviso; vale per le donazioni nuove (FR-SEC-02).
@Injectable()
export class ServizioDatiFiscali {
  constructor(
    private readonly repository: RepositorySostenitori,
    private readonly email: InvioEmail,
  ) {}

  leggi(utenteId: string) {
    return this.repository.persona(utenteId);
  }

  async salva(utenteId: string, modifica: ModificaDatiFiscali) {
    const { nome, cognome, sostenitore } = await this.repository.persona(utenteId);
    const errori: CampoNonValido[] = [];
    const dati: DatiFiscali = { telefono: modifica.telefono?.trim() || (modifica.telefono === undefined ? undefined : null), opposizione_agenzia_entrate: modifica.opposizioneAgenziaEntrate };
    if (modifica.codiceFiscale) {
      dati.codice_fiscale = normalizzaCodiceFiscale(modifica.codiceFiscale);
      const errore = erroreCodiceFiscale(dati.codice_fiscale, sostenitore?.nome ?? nome, sostenitore?.cognome ?? cognome);
      if (errore) errori.push({ campo: "codiceFiscale", messaggio: errore });
    }
    if (modifica.aventeDiritto === null) Object.assign(dati, { avente_diritto_nome: null, avente_diritto_cognome: null, avente_diritto_cf: null });
    else if (modifica.aventeDiritto) {
      const { nome: n, cognome: c, codiceFiscale } = modifica.aventeDiritto;
      const cf = normalizzaCodiceFiscale(codiceFiscale);
      const errore = erroreCodiceFiscale(cf, n, c);
      if (errore) errori.push({ campo: "aventeDiritto.codiceFiscale", messaggio: errore });
      Object.assign(dati, { avente_diritto_nome: n.trim(), avente_diritto_cognome: c.trim(), avente_diritto_cf: cf });
    }
    if (errori.length) throw new ErroreValidazione(errori);
    const { prima, dopo } = await this.repository.salva(utenteId, dati);
    if (detrazioneCambiata(prima, dopo)) await this.email.invia({ indirizzo: emailDi(dopo), destinatario: { sostenitoreId: dopo.id }, ...codiceFiscaleCambiato(dopo.nome ?? nome) });
    return this.repository.persona(utenteId);
  }
}
