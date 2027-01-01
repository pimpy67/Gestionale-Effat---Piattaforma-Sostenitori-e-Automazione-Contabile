import { randomUUID } from "node:crypto";
import { Injectable, UnauthorizedException } from "@nestjs/common";
import { JwtService } from "@nestjs/jwt";
import type { Ospite, Ruolo } from "@prisma/client";
import { dopo, Orologio } from "../../../comune/orologio/orologio";
import { ContenutoTokenAccesso, Identita, PUBBLICO_ACCESSO } from "../../../comune/sicurezza/identita";
import { RepositoryOspiti } from "../dati/repository-ospiti";
import { RepositorySessioni, Titolare } from "../dati/repository-sessioni";
import { RepositoryUtenti, UtenteCompleto } from "../dati/repository-utenti";
import { DURATA_SESSIONE_BREVE, DURATA_SESSIONE_LUNGA, DURATA_TOKEN_ACCESSO, haRuoloProtetto } from "./impostazioni-accessi";
import { PortaAccessi } from "./porta-accessi";
import { generaToken, impronta } from "./segreti";

// Quello che riceve l'app dopo un accesso o un rinnovo: il token di accesso resta nella memoria
// dell'app, il token di rinnovo va nel cookie protetto (lo mette il controller).
export interface SessioneAperta {
  tokenAccesso: string;
  scadenzaAccesso: Date;
  tokenRinnovo: string;
  scadenzaSessione: Date;
}

const MESSAGGIO_SESSIONE_NON_VALIDA = "La sessione non è più valida: accedi di nuovo.";

// Token di accesso brevi e token di rinnovo monouso, ruotati a ogni rinnovo (cap. 13.1).
@Injectable()
export class ServizioSessioni {
  constructor(
    private readonly jwt: JwtService,
    private readonly orologio: Orologio,
    private readonly sessioni: RepositorySessioni,
    private readonly utenti: RepositoryUtenti,
    private readonly ospiti: RepositoryOspiti,
    private readonly porta: PortaAccessi,
  ) {}

  async apriPerUtente(utente: UtenteCompleto): Promise<SessioneAperta> {
    const ruoli = utente.ruoli.map((r) => r.ruolo);
    await this.porta.controlla(utente.email, ruoli); // ogni accesso passa di qui (FR-REG-07)
    const durata = haRuoloProtetto(ruoli) ? DURATA_SESSIONE_BREVE : DURATA_SESSIONE_LUNGA;
    const scadenza = dopo(this.orologio.adesso(), durata);
    await this.sessioni.riponiCarrello({ utenteId: utente.id }, this.orologio.adesso());
    return this.apri({ utenteId: utente.id }, { id: utente.id, tipo: "utente", ruoli }, randomUUID(), scadenza);
  }

  // La sessione dell'ospite non va oltre i 7 giorni del suo accesso (cap. 13.1).
  async apriPerOspite(ospite: Ospite): Promise<SessioneAperta> {
    if (!ospite.link_vetrina_id) await this.porta.controlla(ospite.email!); // il link diretto lo crea l'amministratore (FR-REG-08)
    const massimo = dopo(this.orologio.adesso(), DURATA_SESSIONE_LUNGA);
    const scadenza = ospite.scade_il < massimo ? ospite.scade_il : massimo;
    await this.sessioni.riponiCarrello({ ospiteId: ospite.id }, this.orologio.adesso());
    return this.apri({ ospiteId: ospite.id }, { id: ospite.id, tipo: "ospite", ruoli: ["ospite"] }, randomUUID(), scadenza);
  }

  // Rinnovo: il token usato non vale più e ne nasce uno nuovo nella stessa famiglia, con la stessa
  // scadenza. Il riuso di un token già usato vuol dire che è stato rubato: si chiudono tutte le sessioni.
  async rinnova(tokenRinnovo: string | undefined): Promise<SessioneAperta> {
    if (!tokenRinnovo) throw new UnauthorizedException(MESSAGGIO_SESSIONE_NON_VALIDA);
    const adesso = this.orologio.adesso();
    const sessione = await this.sessioni.trovaPerImpronta(impronta(tokenRinnovo));
    if (!sessione) throw new UnauthorizedException(MESSAGGIO_SESSIONE_NON_VALIDA);

    const titolare: Titolare = sessione.utente_id ? { utenteId: sessione.utente_id } : { ospiteId: sessione.ospite_id! };
    if (sessione.usato_il || sessione.revocato_il) {
      if (sessione.usato_il && !sessione.revocato_il) await this.sessioni.revocaTutte(titolare, adesso);
      throw new UnauthorizedException(MESSAGGIO_SESSIONE_NON_VALIDA);
    }
    if (sessione.scade_il <= adesso) throw new UnauthorizedException(MESSAGGIO_SESSIONE_NON_VALIDA);
    if (!(await this.sessioni.consuma(sessione.id, adesso))) {
      await this.sessioni.revocaTutte(titolare, adesso);
      throw new UnauthorizedException(MESSAGGIO_SESSIONE_NON_VALIDA);
    }

    // Ruoli riletti dal database: un ruolo tolto o aggiunto vale dal primo rinnovo.
    const identita = await this.identitaAttuale(titolare);
    if (!identita) {
      await this.sessioni.revocaFamiglia(sessione.famiglia, adesso);
      throw new UnauthorizedException(MESSAGGIO_SESSIONE_NON_VALIDA);
    }
    return this.apri(titolare, identita, sessione.famiglia, sessione.scade_il);
  }

  async chiudi(tokenRinnovo: string | undefined): Promise<void> {
    if (!tokenRinnovo) return;
    const sessione = await this.sessioni.trovaPerImpronta(impronta(tokenRinnovo));
    if (sessione) await this.sessioni.chiudi(sessione, this.orologio.adesso());
  }

  // Cambio della password, disattivazione o revoca di un ruolo: tutte le sessioni si chiudono (cap. 13.1).
  async chiudiTutte(titolare: Titolare): Promise<void> {
    await this.sessioni.revocaTutte(titolare, this.orologio.adesso());
  }

  private async identitaAttuale(titolare: Titolare): Promise<Identita | null> {
    const adesso = this.orologio.adesso();
    if ("utenteId" in titolare) {
      const utente = await this.utenti.trovaPerId(titolare.utenteId);
      if (!utente || utente.stato !== "attivo") return null;
      const ruoli = utente.ruoli.map((r) => r.ruolo);
      return (await this.porta.puoEntrare(utente.email, ruoli)) ? { id: utente.id, tipo: "utente", ruoli } : null;
    }
    const ospite = await this.ospiti.trovaPerId(titolare.ospiteId);
    if (!ospite || ospite.utente_id || ospite.scade_il <= adesso) return null;
    if (!ospite.link_vetrina_id && !(await this.porta.puoEntrare(ospite.email!))) return null;
    return { id: ospite.id, tipo: "ospite", ruoli: ["ospite"] };
  }

  private async apri(titolare: Titolare, identita: Identita, famiglia: string, scadenzaSessione: Date): Promise<SessioneAperta> {
    const tokenRinnovo = generaToken();
    await this.sessioni.crea(titolare, impronta(tokenRinnovo), famiglia, scadenzaSessione);
    const { token, scadenza } = await this.emettiAccesso(identita);
    return { tokenAccesso: token, scadenzaAccesso: scadenza, tokenRinnovo, scadenzaSessione };
  }

  private async emettiAccesso(identita: Identita): Promise<{ token: string; scadenza: Date }> {
    const scadenza = dopo(this.orologio.adesso(), DURATA_TOKEN_ACCESSO);
    const contenuto: ContenutoTokenAccesso = { sub: identita.id, tipo: identita.tipo, ruoli: identita.ruoli as Ruolo[] };
    const token = await this.jwt.signAsync(contenuto, {
      audience: PUBBLICO_ACCESSO,
      expiresIn: Math.floor(DURATA_TOKEN_ACCESSO / 1000),
    });
    return { token, scadenza };
  }
}
