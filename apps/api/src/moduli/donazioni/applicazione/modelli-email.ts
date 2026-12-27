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

export function confermaDonazione(nome: string, importo: number, voci: string[], crediti: { importo: number; categoria: string; scade: Date }[], daConcordare: boolean, link: string): TestoEmail {
  const [primo] = crediti;
  const inizio = crediti.length > 1 ? "Alcune richieste che avevi scelto sono state sostenute da altre persone" : "Una richiesta che avevi scelto è stata sostenuta da un'altra persona";
  const conCredito = primo
    ? `\n\n${inizio} prima di te. La tua donazione non va persa. Hai:\n${elenco(crediti.map((c) => `un credito solidale di ${euro(c.importo)} (${c.categoria})`))}\n\nEntro il ${giorno(primo.scade)} puoi usare ogni credito per un'altra richiesta dello stesso tipo e dello stesso importo.`
    : "";
  const altre = daConcordare ? "\n\nUn rinnovo risultava già pagato, o l'adozione è stata chiusa: l'associazione ti contatterà per scegliere insieme la destinazione." : "";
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

export function creditoDisponibile(nome: string, importo: number, categoria: string, scade: Date, compatibili: number, inScadenza: boolean, link: string): TestoEmail {
  const scelta = compatibili
    ? `Oggi ${compatibili === 1 ? "c'è una richiesta" : `ci sono ${compatibili} richieste`} che puoi sostenere senza un nuovo pagamento. Scegli da qui:\n${link}`
    : `In questo momento non ci sono richieste dello stesso tipo e importo: appena ne arriva una la trovi qui:\n${link}`;
  return {
    modello: inScadenza ? "credito-in-scadenza" : "credito-settimanale",
    oggetto: inScadenza ? "Il tuo credito solidale sta per scadere" : "Hai un credito solidale da usare",
    testo: `Ciao ${nome},\n\nhai un credito solidale di ${euro(importo)} (${categoria}), valido fino al ${giorno(scade)}.\n\n${scelta}\n\nSe non lo usi, il tuo dono va al sostentamento dei bambini della casa famiglia Effatà.${FIRMA}`,
  };
}

export function preferitoSostenuto(nome: string, titoli: string[], link: string): TestoEmail {
  const una = titoli.length === 1;
  return {
    modello: "preferito-sostenuto",
    oggetto: una ? "Una richiesta che avevi salvato è stata sostenuta" : "Alcune richieste che avevi salvato sono state sostenute",
    testo: `Ciao${nome && ` ${nome}`},\n\nuna buona notizia: un'altra persona ha sostenuto ${una ? "una richiesta che avevi" : "alcune richieste che avevi"} nei preferiti:\n${elenco(titoli)}\n\nCi sono altre richieste che aspettano un aiuto. Le trovi qui:\n${link}${FIRMA}`,
  };
}

export function creditoUsato(nome: string, importo: number, voce: string, link: string): TestoEmail {
  return {
    modello: "credito-usato",
    oggetto: "Grazie: il tuo credito solidale è arrivato a destinazione",
    testo: `Ciao ${nome},\n\ngrazie! Con il tuo credito solidale di ${euro(importo)} hai sostenuto:\n- ${voce}\n\nPuoi seguire il tuo aiuto da qui:\n${link}\n\n${NON_FISCALE}${FIRMA}`,
  };
}

export function creditoScaduto(nome: string, importo: number): TestoEmail {
  return {
    modello: "credito-scaduto",
    oggetto: "Il tuo dono aiuta la casa famiglia Effatà",
    testo: `Ciao ${nome},\n\nil tuo credito solidale di ${euro(importo)} è scaduto. Il tuo dono non va perso: lo abbiamo destinato al sostentamento dei bambini della casa famiglia Effatà.\n\nGrazie di cuore per la tua generosità.${FIRMA}`,
  };
}

export function codiceFiscaleCambiato(nome: string): TestoEmail {
  return {
    modello: "codice-fiscale-cambiato",
    oggetto: "Hai cambiato il codice fiscale per la detrazione",
    testo: `Ciao ${nome},\n\nnella tua area riservata è cambiato il codice fiscale per la detrazione. Vale per le prossime donazioni: quelle già fatte non cambiano.\n\nSe non sei stato tu, rispondi subito a questa email.${FIRMA}`,
  };
}

// "entro": il giorno consigliato per pagare, finché non è passato.
export function promemoriaRinnovo(nome: string, bambino: string, anno: number, importo: number, entro: string | null, link: string): TestoEmail {
  return {
    modello: "promemoria-rinnovo",
    oggetto: `Rinnova l'adozione di ${bambino} per il ${anno}`,
    testo: `Ciao ${nome},\n\ngrazie per il sostegno che dai a ${bambino}. Per continuare anche nel ${anno} puoi rinnovare l'adozione, ${euro(importo)}${entro ? `, entro il ${entro}` : ""}, da qui:\n${link}\n\nSe hai già fatto il bonifico, carica la quietanza nelle tue donazioni. Se non puoi continuare, rispondi a questa email: ci aiuti a trovare per ${bambino} un altro sostenitore.${FIRMA}`,
  };
}

export function adozioneChiusa(nome: string, bambino: string, link: string): TestoEmail {
  return {
    modello: "adozione-chiusa",
    oggetto: `Grazie per quello che hai fatto per ${bambino}`,
    testo: `Ciao ${nome},\n\nla tua adozione di ${bambino} si è conclusa. Grazie di cuore: il tuo sostegno ha fatto la differenza.\n\nNella tua area riservata ritrovi foto e notizie fino a oggi. Se vuoi, puoi scoprire un'altra richiesta:\n${link}${FIRMA}`,
  };
}
