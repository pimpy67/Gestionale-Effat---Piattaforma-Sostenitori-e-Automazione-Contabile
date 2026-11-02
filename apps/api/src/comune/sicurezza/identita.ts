import type { Ruolo } from "@prisma/client";

// Chi sta chiamando l'API, letto dal token di accesso (cap. 13.1): solo id, tipo e ruoli.
// Email, codice fiscale e permessi dettagliati non stanno nel token.
export interface Identita {
  id: string;
  tipo: "utente" | "ospite";
  ruoli: Ruolo[];
}

// Contenuto del token di accesso firmato dal server.
export interface ContenutoTokenAccesso {
  sub: string;
  tipo: Identita["tipo"];
  ruoli: Ruolo[];
}

// "aud" distingue il token di accesso dal token breve della verifica in due passaggi.
export const PUBBLICO_ACCESSO = "accesso";
export const PUBBLICO_DUE_PASSAGGI = "due-passaggi";

// Azioni che l'amministratore può abilitare a un volontario (FR-RUO-01). I dati sensibili
// non sono fra queste e non si possono concedere (FR-RUO-02, AMM-08 AC-02).
export const AZIONI_VOLONTARIO = ["prepara_richieste", "carica_prove", "aggiorna_schede", "pubblica_social"] as const;
export type AzioneVolontario = (typeof AZIONI_VOLONTARIO)[number];

// Porta per leggere i permessi del volontario a ogni richiesta, così una revoca vale subito.
export abstract class FontePermessi {
  abstract haPermesso(utenteId: string, azione: AzioneVolontario): Promise<boolean>;
}
