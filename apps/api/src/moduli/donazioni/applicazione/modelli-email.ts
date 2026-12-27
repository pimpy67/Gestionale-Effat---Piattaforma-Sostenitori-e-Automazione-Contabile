// Testi delle email delle donazioni (FR-RING-01, FR-CAR-03). Brevi e chiari, come quelli degli accessi (NFR-10).
import type { TestoEmail } from "../../accessi/applicazione/modelli-email";

const FIRMA = "\n\nUn caro saluto,\nEffatà Italia ODV";
const NON_FISCALE = "Questa email non vale ai fini fiscali: la certificazione per la detrazione la manda l'associazione entro marzo dell'anno prossimo, a chi ha indicato il codice fiscale.";

export const euro = (centesimi: number) => new Intl.NumberFormat("it-IT", { style: "currency", currency: "EUR" }).format(centesimi / 100);
export const giorno = (data: Date) => data.toLocaleDateString("it-IT", { dateStyle: "long", timeZone: "Europe/Rome" });
const elenco = (righe: string[]) => righe.map((r) => `- ${r}`).join("\n");

export interface Conto {
  iban: string;
  intestatario: string;
}

export function istruzioniBonifico(nome: string, conto: Conto, importo: number, causale: string, voci: string[], decade: Date, link: string): TestoEmail {
  return {
    modello: "istruzioni-bonifico",
    oggetto: "I dati per il tuo bonifico a Effatà",
    testo: `Ciao ${nome},\n\ngrazie! Hai scelto di sostenere:\n${elenco(voci)}\n\nEcco i dati per il bonifico:\n\nIntestatario: ${conto.intestatario}\nIBAN: ${conto.iban}\nImporto: ${euro(importo)}\nCausale: ${causale}\n\nSe puoi, usa il bonifico istantaneo: costa come quello normale e arriva subito.\n\nDopo il bonifico carica la quietanza della tua banca da qui, entro il ${giorno(decade)}:\n${link}\n\nLa donazione si conclude con la quietanza: fino ad allora un'altra persona può sostenere la stessa richiesta.${FIRMA}`,
  };
}

export function confermaDonazione(nome: string, importo: number, voci: string[], credito: { importo: number; scade: Date } | null, daConcordare: boolean, link: string): TestoEmail {
  const conCredito = credito
    ? `\n\nUna richiesta che avevi scelto è stata sostenuta da un'altra persona prima di te. La tua donazione non va persa: hai un credito solidale di ${euro(credito.importo)}, da usare entro il ${giorno(credito.scade)} per un'altra richiesta dello stesso tipo e dello stesso importo.`
    : "";
  const altre = daConcordare ? "\n\nAnche un'altra richiesta era già stata sostenuta: l'associazione ti contatterà per scegliere insieme la destinazione." : "";
  return {
    modello: "conferma-donazione",
    oggetto: "Grazie per la tua donazione a Effatà",
    testo: `Ciao ${nome},\n\ngrazie di cuore: abbiamo registrato la tua donazione di ${euro(importo)}.${voci.length ? `\n\nHai sostenuto:\n${elenco(voci)}` : ""}${conCredito}${altre}\n\nPuoi seguirla da qui:\n${link}\n\n${NON_FISCALE}${FIRMA}`,
  };
}

export function promemoriaQuietanza(nome: string, importo: number, causale: string, decade: Date, link: string): TestoEmail {
  return {
    modello: "promemoria-quietanza",
    oggetto: "Hai fatto il bonifico? Manca la quietanza",
    testo: `Ciao ${nome},\n\nhai scelto di donare ${euro(importo)} con bonifico (causale: ${causale}), ma non abbiamo ancora la quietanza.\n\nSe hai già fatto il bonifico, caricala da qui:\n${link}\n\nSenza quietanza la donazione si annulla il ${giorno(decade)} e quello che avevi scelto torna nei tuoi preferiti.${FIRMA}`,
  };
}

export function impegnoDecaduto(nome: string, importo: number, link: string): TestoEmail {
  return {
    modello: "impegno-decaduto",
    oggetto: "La tua donazione non è stata completata",
    testo: `Ciao ${nome},\n\nnon abbiamo ricevuto la quietanza del bonifico di ${euro(importo)}, quindi la donazione è stata annullata. Quello che avevi scelto è di nuovo nei tuoi preferiti:\n${link}\n\nSe invece il bonifico lo hai fatto, rispondi a questa email: lo cerchiamo insieme.${FIRMA}`,
  };
}
