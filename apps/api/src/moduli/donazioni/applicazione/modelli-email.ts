// Le email delle donazioni (FR-RING-01, FR-CAR-03): i testi sono in notifiche/dominio/modelli.ts, qui i valori da inserire.
import { email, type TestoEmail } from "../../notifiche/dominio/modelli";

export type { TestoEmail };

const NON_FISCALE = "Questa email non vale ai fini fiscali: la certificazione per la detrazione la manda l'associazione entro marzo dell'anno prossimo, a chi ha indicato il codice fiscale.";

export const euro = (centesimi: number) => new Intl.NumberFormat("it-IT", { style: "currency", currency: "EUR" }).format(centesimi / 100);
export const giorno = (data: Date) => data.toLocaleDateString("it-IT", { dateStyle: "long", timeZone: "Europe/Rome" });
const elenco = (righe: string[]) => righe.map((r) => `- ${r}`).join("\n");

export interface Conto {
  iban: string;
  intestatario: string;
}

export function istruzioniBonifico(nome: string, conto: Conto, importo: number, causale: string, voci: string[], decade: Date, link: string): TestoEmail {
  return email("istruzioni-bonifico", { nome, voci: elenco(voci), ...conto, importo: euro(importo), causale, entro: giorno(decade), link });
}

export function confermaDonazione(nome: string, importo: number, voci: string[], crediti: { importo: number; categoria: string; scade: Date }[], daConcordare: boolean, link: string): TestoEmail {
  const [primo] = crediti;
  const inizio = crediti.length > 1 ? "Alcune richieste che avevi scelto sono state sostenute da altre persone" : "Una richiesta che avevi scelto è stata sostenuta da un'altra persona";
  return email("conferma-donazione", {
    nome,
    importo: euro(importo),
    sostegni: voci.length ? `Hai sostenuto:\n${elenco(voci)}` : "",
    crediti: primo
      ? `${inizio} prima di te. La tua donazione non va persa. Hai:\n${elenco(crediti.map((c) => `un credito solidale di ${euro(c.importo)} (${c.categoria})`))}\n\nEntro il ${giorno(primo.scade)} puoi usare ogni credito per un'altra richiesta dello stesso tipo e dello stesso importo.`
      : "",
    daConcordare: daConcordare ? "Un rinnovo risultava già pagato, o l'adozione è stata chiusa: l'associazione ti contatterà per scegliere insieme la destinazione." : "",
    link,
    notaFiscale: NON_FISCALE,
  });
}

export function promemoriaQuietanza(nome: string, importo: number, causale: string, decade: Date, link: string): TestoEmail {
  return email("promemoria-quietanza", { nome, importo: euro(importo), causale, entro: giorno(decade), link });
}

export const impegnoDecaduto = (nome: string, importo: number, link: string) => email("impegno-decaduto", { nome, importo: euro(importo), link });

export function creditoDisponibile(nome: string, importo: number, categoria: string, scade: Date, compatibili: number, inScadenza: boolean, link: string): TestoEmail {
  const scelta = compatibili
    ? `Oggi ${compatibili === 1 ? "c'è una richiesta" : `ci sono ${compatibili} richieste`} che puoi sostenere senza un nuovo pagamento. Scegli da qui:`
    : "In questo momento non ci sono richieste dello stesso tipo e importo: appena ne arriva una la trovi qui:";
  return email(inScadenza ? "credito-in-scadenza" : "credito-settimanale", { nome, importo: euro(importo), categoria, scadenza: giorno(scade), scelta, link });
}

export const preferitoSostenuto = (nome: string, titoli: string[], link: string) => email("preferito-sostenuto", { nome, richieste: elenco(titoli), link });
export const creditoUsato = (nome: string, importo: number, voce: string, link: string) => email("credito-usato", { nome, importo: euro(importo), voce, link, notaFiscale: NON_FISCALE });
export const creditoScaduto = (nome: string, importo: number) => email("credito-scaduto", { nome, importo: euro(importo) });
export const codiceFiscaleCambiato = (nome: string) => email("codice-fiscale-cambiato", { nome });

// "entro": il giorno consigliato per pagare, finché non è passato.
export function promemoriaRinnovo(nome: string, bambino: string, anno: number, importo: number, entro: string | null, link: string): TestoEmail {
  return email("promemoria-rinnovo", { nome, bambino, anno: String(anno), importo: euro(importo), entro: entro ? `Se puoi, fallo entro il ${entro}.` : "", link });
}

export const adozioneChiusa = (nome: string, bambino: string, link: string) => email("adozione-chiusa", { nome, bambino, link });
