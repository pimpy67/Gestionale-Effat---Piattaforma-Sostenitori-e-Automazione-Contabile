import { randomInt } from "node:crypto";
import type { AzioneVolontario } from "../../../comune/sicurezza/identita";

// Regole degli invii del bot (FR-BOT-01, FR-BOT-04, FR-BOT-05).
export const TIPI_INVIO = ["richiesta_aiuto", "aiuto_consegnato", "aggiornamento"] as const;
export type TipoInvio = (typeof TIPI_INVIO)[number];

export const PERMESSO_PER_TIPO = {
  richiesta_aiuto: "prepara_richieste",
  aiuto_consegnato: "carica_prove",
  aggiornamento: "aggiorna_schede",
} as const satisfies Record<TipoInvio, AzioneVolontario>;

export const NOTA_SENZA_CONSENSO = "Il testo non è stato registrato: la famiglia non ha dato il consenso alle informazioni sulla salute.";
export const NOTA_PER_FAMIGLIA = "Il testo non è stato registrato: le informazioni sulla salute si registrano solo nella scheda di un bambino.";

export interface TestiSmistati {
  nota: string | null; // va nel campo sanitario
  notizia: string | null; // la legge il padrino
  didascalie: (string | null)[]; // una per file, nello stesso ordine
  avviso: string | null; // che cosa non è stato registrato, e perché
}

const pulito = (testo?: string) => testo?.trim() || null;

// "Contiene informazioni sulla salute?" vale per tutti i testi dell'invio: con "Sì" anche le didascalie vanno nel campo
// sanitario, altrimenti le leggerebbe il padrino. Senza consenso non si registra nessun testo (VOL-02 AC-07).
export function smistaTesti(invio: { testo?: string; salute?: boolean; file: { testo?: string }[] }, chi: { bambino: boolean; consensoSalute: boolean }): TestiSmistati {
  const testo = pulito(invio.testo);
  const didascalie = invio.file.map((f) => pulito(f.testo));
  if (!invio.salute) return { nota: null, notizia: testo, didascalie, avviso: null };
  const nota = [testo, ...didascalie].filter(Boolean).join("\n\n") || null;
  const avviso = !nota ? null : !chi.bambino ? NOTA_PER_FAMIGLIA : chi.consensoSalute ? null : NOTA_SENZA_CONSENSO;
  return { nota: avviso ? null : nota, notizia: null, didascalie: didascalie.map(() => null), avviso };
}

// Il titolo di partenza di una bozza, che l'amministratore può cambiare. Per una famiglia non c'è mai un nome (FR-VIS-01).
export function titoloProposto(categoria: string, bambino: string | null): string {
  if (!bambino) return `${categoria} per una famiglia`;
  return categoria === "Adozione scolastica" ? `La scuola di ${bambino}` : `${categoria} per ${bambino}`;
}

// Codice da scrivere nel bot dopo /collega: senza lettere e cifre che si confondono (0 e O, 1 e I e L).
const LETTERE = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";
export const generaCodice = () => Array.from({ length: 8 }, () => LETTERE[randomInt(LETTERE.length)]).join("");
export const normalizzaCodice = (codice: string) => codice.replace(/[\s-]/g, "").toUpperCase();
