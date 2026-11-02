import { ConflictException, Injectable, NotFoundException } from "@nestjs/common";
import type { Ruolo } from "@prisma/client";
import { ErroreValidazione } from "../../../comune/errori/errore-validazione";
import { leggiOrdinamento, Pagina, ParametriPaginazione, salto } from "../../../comune/paginazione/paginazione";
import type { AzioneVolontario } from "../../../comune/sicurezza/identita";
import { CampoOrdinamentoUtenti, FiltriUtenti, RepositoryUtenti, UtenteCompleto } from "../dati/repository-utenti";
import { ServizioSessioni } from "./servizio-sessioni";

// Ruoli che l'amministratore assegna a mano. Simpatizzante e sostenitore nascono da soli
// (registrazione e prima donazione, FR-REG-04); l'ospite non è un utente.
export const RUOLI_ASSEGNABILI = ["volontario", "amministratore", "socio"] as const satisfies readonly Ruolo[];
export type RuoloAssegnabile = (typeof RUOLI_ASSEGNABILI)[number];

export const CAMPI_ORDINAMENTO_UTENTI = ["creatoIl", "cognome", "email", "ultimoAccessoIl"] as const satisfies readonly CampoOrdinamentoUtenti[];

export interface ModificaUtente {
  ruoli?: RuoloAssegnabile[];
  permessi?: AzioneVolontario[];
}

const ordinati = (valori: readonly string[]) => [...valori].sort().join(", ") || "nessuno";

// Ruoli e permessi dei volontari (AMM-08, FR-RUO-01), disattivazione (FR-REG-02).
@Injectable()
export class ServizioUtenti {
  constructor(
    private readonly utenti: RepositoryUtenti,
    private readonly sessioni: ServizioSessioni,
  ) {}

  async elenco(filtri: FiltriUtenti, paginazione: ParametriPaginazione): Promise<Pagina<UtenteCompleto>> {
    const ordinamento = leggiOrdinamento(paginazione.sort, CAMPI_ORDINAMENTO_UTENTI, { campo: "creatoIl", direzione: "desc" });
    if (!ordinamento) {
      throw new ErroreValidazione([{ campo: "sort", messaggio: `Si può ordinare per: ${CAMPI_ORDINAMENTO_UTENTI.join(", ")}.` }]);
    }
    const { righe, totale } = await this.utenti.elenco(filtri, ordinamento, salto(paginazione), paginazione.pageSize);
    return { items: righe, page: paginazione.page, pageSize: paginazione.pageSize, totalItems: totale };
  }

  async dettaglio(id: string): Promise<UtenteCompleto> {
    const utente = await this.utenti.trovaPerId(id);
    if (!utente) throw new NotFoundException("Utente non trovato.");
    return utente;
  }

  async modifica(autoreId: string, id: string, modifica: ModificaUtente): Promise<UtenteCompleto> {
    const utente = await this.dettaglio(id);
    const ruoliAttuali = utente.ruoli.map((r) => r.ruolo);
    const assegnabiliAttuali = ruoliAttuali.filter((r): r is RuoloAssegnabile => (RUOLI_ASSEGNABILI as readonly Ruolo[]).includes(r));
    const permessiAttuali = utente.permessi.map((p) => p.azione);

    const desiderati = modifica.ruoli ? [...new Set(modifica.ruoli)] : assegnabiliAttuali;
    const aggiungi = desiderati.filter((r) => !assegnabiliAttuali.includes(r));
    const togli = assegnabiliAttuali.filter((r) => !desiderati.includes(r));

    // Deve restare almeno un amministratore attivo (AMM-08 AC-04).
    if (togli.includes("amministratore") && utente.stato === "attivo" && (await this.utenti.contaAmministratoriAttivi()) <= 1) {
      throw new ConflictException("Deve restare almeno un amministratore: prima nominane un altro.");
    }

    // I permessi valgono solo per i volontari; togliendo il ruolo si tolgono anche i permessi.
    const saraVolontario = desiderati.includes("volontario");
    let permessi = modifica.permessi ? [...new Set(modifica.permessi)] : undefined;
    if (permessi?.length && !saraVolontario) {
      throw new ErroreValidazione([{ campo: "permessi", messaggio: "Le azioni si possono abilitare solo a un volontario." }]);
    }
    if (!saraVolontario && permessiAttuali.length) permessi = [];

    const traccia: { autoreId: string; campo: string; prima: string; dopo: string }[] = [];
    if (aggiungi.length || togli.length) {
      const dopo = [...ruoliAttuali.filter((r) => !togli.includes(r as RuoloAssegnabile)), ...aggiungi];
      traccia.push({ autoreId, campo: "ruoli", prima: ordinati(ruoliAttuali), dopo: ordinati(dopo) });
    }
    if (permessi && ordinati(permessi) !== ordinati(permessiAttuali)) {
      traccia.push({ autoreId, campo: "permessi", prima: ordinati(permessiAttuali), dopo: ordinati(permessi) });
    }
    if (!traccia.length) return utente;

    await this.utenti.impostaRuoliEPermessi(id, { ruoli: { aggiungi, togli }, permessi }, traccia);
    // La revoca di un ruolo chiude tutte le sessioni (cap. 13.1); un permesso tolto vale già dalla richiesta successiva.
    if (togli.length) await this.sessioni.chiudiTutte({ utenteId: id });
    return this.dettaglio(id);
  }

  async disattiva(autoreId: string, id: string): Promise<UtenteCompleto> {
    const utente = await this.dettaglio(id);
    if (utente.stato !== "attivo") throw new ConflictException("L'account non è attivo.");
    if (utente.ruoli.some((r) => r.ruolo === "amministratore") && (await this.utenti.contaAmministratoriAttivi()) <= 1) {
      throw new ConflictException("Non puoi disattivare l'unico amministratore.");
    }
    await this.utenti.cambiaStato(id, "disattivato", { autoreId, campo: "stato", prima: utente.stato, dopo: "disattivato" });
    await this.sessioni.chiudiTutte({ utenteId: id });
    return this.dettaglio(id);
  }

  async riattiva(autoreId: string, id: string): Promise<UtenteCompleto> {
    const utente = await this.dettaglio(id);
    if (utente.stato !== "disattivato") throw new ConflictException("Si può riattivare solo un account disattivato.");
    await this.utenti.cambiaStato(id, "attivo", { autoreId, campo: "stato", prima: utente.stato, dopo: "attivo" });
    return this.dettaglio(id);
  }
}
