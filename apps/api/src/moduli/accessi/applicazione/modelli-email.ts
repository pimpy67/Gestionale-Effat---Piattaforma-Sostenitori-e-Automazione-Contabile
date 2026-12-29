// Le email degli accessi: i testi sono in notifiche/dominio/modelli.ts, qui i valori da inserire.
import { email, type TestoEmail } from "../../notifiche/dominio/modelli";

export type { TestoEmail };

export const confermaEmail = (nome: string, link: string) => email("conferma-email", { nome, link });

// AC-05 di SOS-01: chi prova a registrarsi con un'email già registrata riceve lo stesso messaggio,
// e il titolare dell'indirizzo riceve questo avviso.
export const registrazioneGiaPresente = (nome: string, linkAccesso: string, linkPassword: string) => email("registrazione-gia-presente", { nome, linkAccesso, linkPassword });

export const recuperoPassword = (nome: string, link: string) => email("recupero-password", { nome, link });
export const confermaNuovaEmail = (nome: string, link: string) => email("conferma-nuova-email", { nome, link });
export const avvisoCambioEmail = (nome: string, nuovaEmail: string, link: string) => email("avviso-cambio-email", { nome, nuovaEmail, link });

// SOS-09 AC-05: la richiesta è arrivata, e che cosa resta per legge.
export const cancellazioneRichiesta = (nome: string) => email("cancellazione-richiesta", { nome });

export const accessoOspite = (link: string, giorni: number) => email("accesso-ospite", { link, giorni: String(giorni) });

export const MODELLO_PROMEMORIA_OSPITE = "promemoria-ospite";
export function promemoriaOspite(scadeIl: Date, urlApp: string): TestoEmail {
  const scadenza = scadeIl.toLocaleDateString("it-IT", { dateStyle: "long", timeZone: "Europe/Rome" });
  return email(MODELLO_PROMEMORIA_OSPITE, { scadenza, linkVetrina: `${urlApp}/vetrina`, linkRegistrazione: `${urlApp}/registrazione` });
}

export const ospiteGiaRegistrato = (nome: string, link: string) => email("ospite-gia-registrato", { nome, link });
