import { ApiProperty, ApiPropertyOptional } from "@nestjs/swagger";
import type { CookieOptions, Request, Response } from "express";
import { PREFISSO_API } from "../../../comune/configura-app";
import type { Pagina } from "../../../comune/paginazione/paginazione";
import type { UtenteCompleto } from "../dati/repository-utenti";
import type { EsitoAccesso } from "../applicazione/servizio-accessi";
import type { Profilo } from "../applicazione/servizio-profilo";
import type { SessioneAperta } from "../applicazione/servizio-sessioni";

// ── Cookie del token di rinnovo (cap. 13.1): httpOnly, Secure, SameSite=Strict, solo per /auth.
export const COOKIE_RINNOVO = "effata_rinnovo";
const opzioniCookie: CookieOptions = { httpOnly: true, secure: true, sameSite: "strict", path: `/${PREFISSO_API}/auth` };

export function leggiCookieRinnovo(richiesta: Request): string | undefined {
  const valore = (richiesta.cookies as Record<string, unknown> | undefined)?.[COOKIE_RINNOVO];
  return typeof valore === "string" && valore ? valore : undefined;
}

export function scriviCookieRinnovo(risposta: Response, sessione: SessioneAperta): void {
  risposta.cookie(COOKIE_RINNOVO, sessione.tokenRinnovo, { ...opzioniCookie, expires: sessione.scadenzaSessione });
}

export function cancellaCookieRinnovo(risposta: Response): void {
  risposta.clearCookie(COOKIE_RINNOVO, opzioniCookie);
}

// ── Risposte

export class AperturaRisposta {
  @ApiProperty({ description: "false: per ora entrano solo gli amministratori e gli invitati" }) aperta!: boolean;
}

export class MessaggioRisposta {
  @ApiProperty({ example: "Controlla la tua email: ti abbiamo mandato un link." })
  messaggio: string;
}

export class SessioneRisposta {
  @ApiProperty({ description: "Token di accesso da tenere solo nella memoria dell'app; dura 15 minuti" })
  tokenAccesso: string;
  @ApiProperty()
  scadenzaAccesso: string;
  @ApiProperty({ description: "Fino a quando si può rinnovare senza rifare l'accesso" })
  scadenzaSessione: string;
}

export class EsitoAccessoRisposta {
  @ApiProperty({ enum: ["completato", "codice", "attivazione"] })
  passaggio: EsitoAccesso["passaggio"];
  @ApiPropertyOptional()
  tokenAccesso?: string;
  @ApiPropertyOptional()
  scadenzaAccesso?: string;
  @ApiPropertyOptional()
  scadenzaSessione?: string;
  @ApiPropertyOptional({ description: "Per il secondo passaggio: vale 5 minuti" })
  tokenVerifica?: string;
}

export class AttivazioneRisposta {
  @ApiProperty({ description: "Il segreto da inserire a mano nell'app di autenticazione" })
  segreto: string;
  @ApiProperty({ description: "Lo stesso segreto come indirizzo otpauth://, da mostrare come QR code" })
  indirizzoOtpauth: string;
}

export class UtenteRisposta {
  @ApiProperty() id: string;
  @ApiProperty() nome: string;
  @ApiProperty() cognome: string;
  @ApiProperty() email: string;
  @ApiProperty() stato: string;
  @ApiProperty({ type: [String] }) ruoli: string[];
  @ApiProperty({ type: [String] }) permessi: string[];
  @ApiProperty() emailConfermata: boolean;
  @ApiProperty() duePassaggiAttiva: boolean;
  @ApiProperty({ description: "Il suo account Telegram è collegato, quindi può usare il bot (FR-BOT-02)" }) telegramCollegato: boolean;
  @ApiPropertyOptional({ type: String, nullable: true }) ultimoAccessoIl: string | null;
  @ApiProperty() creatoIl: string;
}

export class PaginaUtentiRisposta {
  @ApiProperty({ type: [UtenteRisposta] }) items: UtenteRisposta[];
  @ApiProperty() page: number;
  @ApiProperty() pageSize: number;
  @ApiProperty() totalItems: number;
}

export class ProfiloRisposta {
  @ApiProperty({ enum: ["utente", "ospite"] }) tipo: "utente" | "ospite";
  @ApiProperty() id: string;
  @ApiProperty({ type: String, nullable: true, description: "null per chi è entrato con il link diretto (FR-REG-08)" }) email: string | null;
  @ApiPropertyOptional() nome?: string;
  @ApiPropertyOptional() cognome?: string;
  @ApiProperty({ type: [String] }) ruoli: string[];
  @ApiProperty({ type: [String] }) permessi: string[];
  @ApiPropertyOptional() duePassaggiAttiva?: boolean;
  @ApiPropertyOptional() telegramCollegato?: boolean;
  @ApiPropertyOptional({ description: "Solo per l'ospite: quando scade l'accesso" }) scadeIl?: string;
}

export class PreferenzeRisposta {
  @ApiProperty() novita: boolean;
  @ApiProperty() promemoria: boolean;
  @ApiProperty() newsletter: boolean;
}

export function vistaSessione(sessione: SessioneAperta): SessioneRisposta {
  return {
    tokenAccesso: sessione.tokenAccesso,
    scadenzaAccesso: sessione.scadenzaAccesso.toISOString(),
    scadenzaSessione: sessione.scadenzaSessione.toISOString(),
  };
}

export function vistaUtente(utente: UtenteCompleto): UtenteRisposta {
  return {
    id: utente.id,
    nome: utente.nome,
    cognome: utente.cognome,
    email: utente.email,
    stato: utente.stato,
    ruoli: utente.ruoli.map((r) => r.ruolo).sort(),
    permessi: utente.permessi.map((p) => p.azione).sort(),
    emailConfermata: !!utente.email_confermata_il,
    duePassaggiAttiva: !!utente.totp_attivato_il,
    telegramCollegato: utente.telegram_id !== null,
    ultimoAccessoIl: utente.ultimo_accesso_il?.toISOString() ?? null,
    creatoIl: utente.creato_il.toISOString(),
  };
}

export function vistaPaginaUtenti(pagina: Pagina<UtenteCompleto>): PaginaUtentiRisposta {
  return { ...pagina, items: pagina.items.map(vistaUtente) };
}

export function vistaProfilo(profilo: Profilo): ProfiloRisposta {
  if (profilo.tipo === "ospite") {
    const { ospite } = profilo;
    return { tipo: "ospite", id: ospite.id, email: ospite.email, ruoli: ["ospite"], permessi: [], scadeIl: ospite.scade_il.toISOString() };
  }
  const utente = vistaUtente(profilo.utente);
  return {
    tipo: "utente",
    id: utente.id,
    email: utente.email,
    nome: utente.nome,
    cognome: utente.cognome,
    ruoli: utente.ruoli,
    permessi: utente.permessi,
    duePassaggiAttiva: utente.duePassaggiAttiva,
    telegramCollegato: utente.telegramCollegato,
  };
}
