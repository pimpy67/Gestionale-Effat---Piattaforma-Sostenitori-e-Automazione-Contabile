import { Injectable, UnauthorizedException } from "@nestjs/common";
import type { Ospite } from "@prisma/client";
import { Orologio } from "../../../comune/orologio/orologio";
import type { Identita } from "../../../comune/sicurezza/identita";
import { RepositoryOspiti } from "../dati/repository-ospiti";
import { RepositoryUtenti, UtenteCompleto } from "../dati/repository-utenti";

export type Profilo = { tipo: "utente"; utente: UtenteCompleto } | { tipo: "ospite"; ospite: Ospite };

// Il profilo arriva da GET /me, non dal token (cap. 13.1): nome, ruoli e permessi sempre aggiornati.
@Injectable()
export class ServizioProfilo {
  constructor(
    private readonly utenti: RepositoryUtenti,
    private readonly ospiti: RepositoryOspiti,
    private readonly orologio: Orologio,
  ) {}

  async profilo(identita: Identita): Promise<Profilo> {
    if (identita.tipo === "ospite") {
      const ospite = await this.ospiti.trovaPerId(identita.id);
      if (!ospite || ospite.utente_id || ospite.scade_il <= this.orologio.adesso()) {
        throw new UnauthorizedException("L'accesso da ospite è scaduto: chiedi un nuovo link.");
      }
      return { tipo: "ospite", ospite };
    }
    const utente = await this.utenti.trovaPerId(identita.id);
    if (!utente || utente.stato !== "attivo") throw new UnauthorizedException("Devi accedere per continuare.");
    return { tipo: "utente", utente };
  }

  async aggiorna(utenteId: string, dati: { nome?: string; cognome?: string }): Promise<UtenteCompleto> {
    return this.utenti.aggiornaProfilo(utenteId, {
      ...(dati.nome !== undefined ? { nome: dati.nome.trim() } : {}),
      ...(dati.cognome !== undefined ? { cognome: dati.cognome.trim() } : {}),
    });
  }
}
