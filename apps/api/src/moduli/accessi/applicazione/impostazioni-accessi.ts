import { Injectable } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import type { Ruolo } from "@prisma/client";
import { GIORNO, MINUTO, ORA } from "../../../comune/orologio/orologio";

// Le durate e le soglie del cap. 13.1 e di FR-SEC-01, in un posto solo.
export const DURATA_TOKEN_ACCESSO = 15 * MINUTO;
export const DURATA_SESSIONE_LUNGA = 30 * GIORNO; // simpatizzanti, sostenitori, soci e ospiti
export const DURATA_SESSIONE_BREVE = 12 * ORA; // amministratori e volontari
export const DURATA_TOKEN_DUE_PASSAGGI = 5 * MINUTO;
export const DURATA_CONFERMA_EMAIL = 24 * ORA;
export const DURATA_RECUPERO_PASSWORD = 1 * ORA;
export const DURATA_LINK_OSPITE = 24 * ORA;
export const DURATA_CODICE_TELEGRAM = 10 * MINUTO; // FR-BOT-02
export const SOGLIA_TENTATIVI = 5;
export const DURATA_BLOCCO = 15 * MINUTO;
export const LUNGHEZZA_MINIMA_PASSWORD = 12;
export const LUNGHEZZA_MASSIMA_PASSWORD = 128;

// Ruoli con la verifica in due passaggi obbligatoria e la sessione di 12 ore (FR-SEC-01, cap. 13.1).
export const RUOLI_PROTETTI: readonly Ruolo[] = ["amministratore", "volontario"];

export function haRuoloProtetto(ruoli: readonly Ruolo[]): boolean {
  return ruoli.some((ruolo) => RUOLI_PROTETTI.includes(ruolo));
}

// Valori letti dalle variabili d'ambiente, già controllate all'avvio (cap. 13.5).
@Injectable()
export class ImpostazioniAccessi {
  readonly urlApp: string;
  readonly versioneInformativa: string;
  readonly durataOspite: number;
  readonly promemoriaOspite: number; // dopo quanto tempo dall'inizio dell'accesso
  readonly chiaveTotp: string;

  constructor(config: ConfigService) {
    this.urlApp = String(config.getOrThrow("APP_URL")).replace(/\/+$/, "");
    this.versioneInformativa = config.get<string>("INFORMATIVA_VERSIONE") ?? "2026-1";
    this.durataOspite = Number(config.get("OSPITE_DURATA_GIORNI") ?? 7) * GIORNO;
    this.promemoriaOspite = Number(config.get("OSPITE_PROMEMORIA_GIORNO") ?? 5) * GIORNO;
    this.chiaveTotp = config.getOrThrow<string>("TOTP_CHIAVE");
  }

  link(percorso: string, token: string): string {
    return `${this.urlApp}/${percorso}?token=${encodeURIComponent(token)}`;
  }
}
