// Testi delle email degli accessi. Brevi e chiari anche per chi ha più di 60 anni (NFR-10).
// Con Brevo (M3) diventeranno modelli modificabili dall'amministratore (FR-IMP-01).

export interface TestoEmail {
  modello: string;
  oggetto: string;
  testo: string;
}

const FIRMA = "\n\nUn caro saluto,\nEffatà Italia ODV";

export function confermaEmail(nome: string, link: string): TestoEmail {
  return {
    modello: "conferma-email",
    oggetto: "Conferma la tua email per entrare in Effatà",
    testo: `Ciao ${nome},\n\ngrazie per la registrazione. Per attivare il tuo account apri questo link entro 24 ore:\n\n${link}\n\nSe non hai chiesto tu la registrazione, ignora questa email.${FIRMA}`,
  };
}

// AC-05 di SOS-01: chi prova a registrarsi con un'email già registrata riceve lo stesso messaggio,
// e il titolare dell'indirizzo riceve questo avviso.
export function registrazioneGiaPresente(nome: string, linkAccesso: string, linkRecupero: string): TestoEmail {
  return {
    modello: "registrazione-gia-presente",
    oggetto: "Hai già un account Effatà",
    testo: `Ciao ${nome},\n\nqualcuno ha provato a registrarsi con questo indirizzo, che ha già un account.\n\nSe eri tu, puoi accedere da qui:\n${linkAccesso}\n\nSe non ricordi la password, puoi sceglierne una nuova da qui:\n${linkRecupero}\n\nSe non eri tu, ignora questa email: il tuo account è al sicuro.${FIRMA}`,
  };
}

export function recuperoPassword(nome: string, link: string): TestoEmail {
  return {
    modello: "recupero-password",
    oggetto: "Scegli una nuova password",
    testo: `Ciao ${nome},\n\nper scegliere una nuova password apri questo link entro un'ora:\n\n${link}\n\nIl link si può usare una volta sola. Se non hai chiesto tu il cambio, ignora questa email.${FIRMA}`,
  };
}

export function confermaNuovaEmail(nome: string, link: string): TestoEmail {
  return {
    modello: "conferma-nuova-email",
    oggetto: "Conferma la tua nuova email",
    testo: `Ciao ${nome},\n\nhai chiesto di usare questo indirizzo per il tuo account Effatà. Per confermare apri questo link entro 24 ore:\n\n${link}\n\nFino ad allora entri con l'email di prima. Se non l'hai chiesto tu, ignora questa email.${FIRMA}`,
  };
}

export function avvisoCambioEmail(nome: string, nuova: string, linkProfilo: string): TestoEmail {
  return {
    modello: "avviso-cambio-email",
    oggetto: "Hai chiesto di cambiare email",
    testo: `Ciao ${nome},\n\nper il tuo account Effatà è stato chiesto di passare a questo indirizzo: ${nuova}\n\nIl cambio vale solo dopo la conferma dalla nuova email.\n\nSe non sei stato tu, cambia subito la password dal tuo profilo e rispondi a questa email:\n${linkProfilo}${FIRMA}`,
  };
}

// SOS-09 AC-05: la richiesta è arrivata, e che cosa resta per legge.
export function cancellazioneRichiesta(nome: string): TestoEmail {
  return {
    modello: "cancellazione-richiesta",
    oggetto: "Abbiamo ricevuto la tua richiesta di cancellazione",
    testo: `Ciao ${nome},\n\nabbiamo ricevuto la richiesta di cancellare il tuo account: la gestisce una persona dell'associazione, che ti risponderà via email.\n\nSe hai fatto donazioni, i loro dati restano conservati per 10 anni, perché lo chiedono gli obblighi fiscali. Gli altri dati vengono cancellati.\n\nSe non l'hai chiesto tu, o hai cambiato idea, rispondi a questa email.${FIRMA}`,
  };
}

export function accessoOspite(link: string, giorni: number): TestoEmail {
  return {
    modello: "accesso-ospite",
    oggetto: "Il tuo link per vedere i progetti di Effatà",
    testo: `Ciao,\n\necco il link per entrare e vedere i bambini, le famiglie e i progetti che puoi sostenere:\n\n${link}\n\nIl link vale 24 ore e si usa una volta sola; dopo l'accesso puoi tornare per ${giorni} giorni dallo stesso dispositivo.${FIRMA}`,
  };
}

export const MODELLO_PROMEMORIA_OSPITE = "promemoria-ospite";

export function promemoriaOspite(scadeIl: Date, urlApp: string): TestoEmail {
  const giorno = scadeIl.toLocaleDateString("it-IT", { dateStyle: "long", timeZone: "Europe/Rome" });
  return {
    modello: MODELLO_PROMEMORIA_OSPITE,
    oggetto: "Il tuo accesso a Effatà sta per scadere",
    testo: `Ciao,\n\npuoi vedere i bambini, le famiglie e i progetti di Effatà fino al ${giorno}:\n\n${urlApp}/vetrina\n\nSe vuoi donare, registrati: ritrovi quello che hai messo nel carrello e nei preferiti.\n\n${urlApp}/registrazione\n\nDopo quella data puoi chiedere un nuovo link con la stessa email.${FIRMA}`,
  };
}

export function ospiteGiaRegistrato(nome: string, linkAccesso: string): TestoEmail {
  return {
    modello: "ospite-gia-registrato",
    oggetto: "Hai già un account Effatà",
    testo: `Ciao ${nome},\n\nhai chiesto un accesso da ospite, ma con questo indirizzo hai già un account. Puoi entrare da qui:\n\n${linkAccesso}${FIRMA}`,
  };
}
