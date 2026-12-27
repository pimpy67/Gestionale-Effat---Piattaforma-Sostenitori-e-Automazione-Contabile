import { ConflictException, Injectable } from "@nestjs/common";
import { type CampoNonValido, ErroreValidazione } from "../../../comune/errori/errore-validazione";
import { type DatiFiscali, RepositorySostenitori } from "../dati/repository-sostenitori";
import { erroreCodiceFiscale, normalizzaCodiceFiscale } from "../dominio/codice-fiscale";

export interface ModificaDatiFiscali {
  codiceFiscale?: string;
  telefono?: string | null;
  aventeDiritto?: { nome: string; cognome: string; codiceFiscale: string } | null; // null = sono io
  opposizioneAgenziaEntrate?: boolean;
}

// I dati per la certificazione (SOS-02, FR-FIS-01): facoltativi, ma se ci sono devono essere giusti.
@Injectable()
export class ServizioDatiFiscali {
  constructor(private readonly repository: RepositorySostenitori) {}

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
    if (!(await this.repository.salva(utenteId, dati))) throw new ConflictException("Il codice fiscale è già registrato: per cambiarlo scrivi all'associazione.");
    return this.repository.persona(utenteId);
  }
}
