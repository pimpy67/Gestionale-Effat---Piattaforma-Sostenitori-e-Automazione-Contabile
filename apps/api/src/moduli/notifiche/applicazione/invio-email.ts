// Porte del modulo notifiche (cap. 10.3, 14.2): chi manda un'email conosce queste
// interfacce, non il fornitore (Brevo sul server, Mailpit o il log in sviluppo).

// A chi è indirizzata l'email: uno e uno solo fra utente, sostenitore e ospite (cap. 12.2).
export type DestinatarioEmail = { utenteId: string } | { sostenitoreId: string } | { ospiteId: string };

export interface EmailDaInviare {
  indirizzo: string;
  destinatario: DestinatarioEmail;
  modello: string; // es. "conferma-email": resta nel registro delle email inviate
  oggetto: string;
  testo: string;
  valori?: Record<string, string>; // con questi l'email si ricompone nel testo scritto dall'amministratore (FR-IMP-01)
}

// Usata dai moduli di business: registra l'email e la mette in coda.
export abstract class InvioEmail {
  abstract invia(email: EmailDaInviare): Promise<void>;
}

// Adattatore verso il fornitore delle email (infrastruttura).
export abstract class Postino {
  abstract consegna(email: Omit<EmailDaInviare, "destinatario">): Promise<void>;
}
