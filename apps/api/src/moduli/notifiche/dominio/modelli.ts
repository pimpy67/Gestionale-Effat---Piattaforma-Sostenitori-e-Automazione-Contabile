// I testi delle email (FR-RING-01, FR-IMP-01). Brevi e chiari anche per chi ha più di 60 anni (NFR-10).
// L'amministratore li può riscrivere: le parole fra doppie graffe le sostituisce il gestionale.
export interface TestoModello {
  oggetto: string;
  testo: string;
}
interface DefinizioneModello extends TestoModello {
  quando: string;
  obbligatorie: readonly string[]; // senza queste l'email non servirebbe: il link, l'IBAN, la nota fiscale
}

const FIRMA = "\n\nUn caro saluto,\nEffatà Italia ODV";
const CREDITO = `Ciao {{nome}},\n\nhai un credito solidale di {{importo}} ({{categoria}}), valido fino al {{scadenza}}.\n\n{{scelta}}\n{{link}}\n\nSe non lo usi, il tuo dono va al sostentamento dei bambini della casa famiglia Effatà.${FIRMA}`;

export const MODELLI = {
  "conferma-donazione": {
    quando: "Quando una donazione è stata registrata, con carta o con bonifico",
    oggetto: "Grazie per la tua donazione a Effatà",
    testo: `Ciao {{nome}},\n\ngrazie di cuore: abbiamo registrato la tua donazione di {{importo}}.\n\n{{sostegni}}\n\n{{crediti}}\n\n{{daConcordare}}\n\nPuoi seguirla da qui:\n{{link}}\n\n{{notaFiscale}}${FIRMA}`,
    obbligatorie: ["importo", "sostegni", "crediti", "daConcordare", "link", "notaFiscale"],
  },
  "istruzioni-bonifico": {
    quando: "Quando una persona sceglie di donare con bonifico",
    oggetto: "I dati per il tuo bonifico a Effatà",
    testo: `Ciao {{nome}},\n\ngrazie! Hai scelto di sostenere:\n{{voci}}\n\nEcco i dati per il bonifico:\n\nIntestatario: {{intestatario}}\nIBAN: {{iban}}\nImporto: {{importo}}\nCausale: {{causale}}\n\nSe puoi, usa il bonifico istantaneo: costa come quello normale e arriva subito.\n\nDopo il bonifico carica la quietanza della tua banca da qui, entro il {{entro}}:\n{{link}}\n\nLa donazione si conclude con la quietanza: fino ad allora un'altra persona può sostenere la stessa richiesta.${FIRMA}`,
    obbligatorie: ["intestatario", "iban", "importo", "causale", "entro", "link"],
  },
  "promemoria-quietanza": {
    quando: "Quando dopo alcuni giorni manca la quietanza del bonifico",
    oggetto: "Hai fatto il bonifico? Manca la quietanza",
    testo: `Ciao {{nome}},\n\nhai scelto di donare {{importo}} con bonifico (causale: {{causale}}), ma non abbiamo ancora la quietanza.\n\nSe hai già fatto il bonifico, caricala da qui:\n{{link}}\n\nSenza quietanza la donazione si annulla il {{entro}} e quello che avevi scelto torna nei tuoi preferiti.${FIRMA}`,
    obbligatorie: ["causale", "link", "entro"],
  },
  "impegno-decaduto": {
    quando: "Quando la donazione si annulla perché la quietanza non è arrivata",
    oggetto: "La tua donazione non è stata completata",
    testo: `Ciao {{nome}},\n\nnon abbiamo ricevuto la quietanza del bonifico di {{importo}}, quindi la donazione è stata annullata. Quello che avevi scelto è di nuovo nei tuoi preferiti:\n{{link}}\n\nSe invece il bonifico lo hai fatto, rispondi a questa email: lo cerchiamo insieme.${FIRMA}`,
    obbligatorie: ["importo"],
  },
  "credito-settimanale": {
    quando: "Ogni settimana, a chi ha un credito solidale da usare",
    oggetto: "Hai un credito solidale da usare",
    testo: CREDITO,
    obbligatorie: ["importo", "scadenza", "scelta", "link"],
  },
  "credito-in-scadenza": {
    quando: "Pochi giorni prima che un credito solidale scada",
    oggetto: "Il tuo credito solidale sta per scadere",
    testo: CREDITO,
    obbligatorie: ["importo", "scadenza", "scelta", "link"],
  },
  "credito-usato": {
    quando: "Quando una persona usa il suo credito solidale",
    oggetto: "Grazie: il tuo credito solidale è arrivato a destinazione",
    testo: `Ciao {{nome}},\n\ngrazie! Con il tuo credito solidale di {{importo}} hai sostenuto:\n- {{voce}}\n\nPuoi seguire il tuo aiuto da qui:\n{{link}}\n\n{{notaFiscale}}${FIRMA}`,
    obbligatorie: ["importo", "voce", "notaFiscale"],
  },
  "credito-scaduto": {
    quando: "Quando un credito solidale scade",
    oggetto: "Il tuo dono aiuta la casa famiglia Effatà",
    testo: `Ciao {{nome}},\n\nil tuo credito solidale di {{importo}} è scaduto. Il tuo dono non va perso: lo abbiamo destinato al sostentamento dei bambini della casa famiglia Effatà.\n\nGrazie di cuore per la tua generosità.${FIRMA}`,
    obbligatorie: ["importo"],
  },
  "preferito-sostenuto": {
    quando: "Quando un'altra persona sostiene una richiesta salvata nei preferiti",
    oggetto: "Una buona notizia dai tuoi preferiti",
    testo: `Ciao {{nome}},\n\nuna buona notizia: un'altra persona ha sostenuto quello che avevi salvato nei preferiti:\n{{richieste}}\n\nCi sono altre richieste che aspettano un aiuto. Le trovi qui:\n{{link}}${FIRMA}`,
    obbligatorie: ["richieste"],
  },
  "promemoria-rinnovo": {
    quando: "A fine anno, per rinnovare l'adozione",
    oggetto: "Rinnova l'adozione di {{bambino}} per il {{anno}}",
    testo: `Ciao {{nome}},\n\ngrazie per il sostegno che dai a {{bambino}}. Per continuare anche nel {{anno}} puoi rinnovare l'adozione, {{importo}}, da qui:\n{{link}}\n\n{{entro}}\n\nSe hai già fatto il bonifico, carica la quietanza nelle tue donazioni. Se non puoi continuare, rispondi a questa email: ci aiuti a trovare per {{bambino}} un altro sostenitore.${FIRMA}`,
    obbligatorie: ["bambino", "anno", "importo", "link"],
  },
  "adozione-chiusa": {
    quando: "Quando un'adozione si chiude",
    oggetto: "Grazie per quello che hai fatto per {{bambino}}",
    testo: `Ciao {{nome}},\n\nla tua adozione di {{bambino}} si è conclusa. Grazie di cuore: il tuo sostegno ha fatto la differenza.\n\nNella tua area riservata ritrovi foto e notizie fino a oggi. Se vuoi, puoi scoprire un'altra richiesta:\n{{link}}${FIRMA}`,
    obbligatorie: ["bambino"],
  },
  "accesso-ospite": {
    quando: "Quando una persona chiede di entrare come ospite",
    oggetto: "Il tuo link per vedere i progetti di Effatà",
    testo: `Ciao,\n\necco il link per entrare e vedere i bambini, le famiglie e i progetti che puoi sostenere:\n\n{{link}}\n\nIl link vale 24 ore e si usa una volta sola; dopo l'accesso puoi tornare per {{giorni}} giorni dallo stesso dispositivo.${FIRMA}`,
    obbligatorie: ["link"],
  },
  "promemoria-ospite": {
    quando: "Quando l'accesso di un ospite sta per finire",
    oggetto: "Il tuo accesso a Effatà sta per scadere",
    testo: `Ciao,\n\npuoi vedere i bambini, le famiglie e i progetti di Effatà fino al {{scadenza}}:\n\n{{linkVetrina}}\n\nSe vuoi donare, registrati: ritrovi quello che hai messo nel carrello e nei preferiti.\n\n{{linkRegistrazione}}\n\nDopo quella data puoi chiedere un nuovo link con la stessa email.${FIRMA}`,
    obbligatorie: ["scadenza", "linkRegistrazione"],
  },
  "ospite-gia-registrato": {
    quando: "Quando chiede di entrare come ospite una persona che ha già un account",
    oggetto: "Hai già un account Effatà",
    testo: `Ciao {{nome}},\n\nhai chiesto un accesso da ospite, ma con questo indirizzo hai già un account. Puoi entrare da qui:\n\n{{link}}${FIRMA}`,
    obbligatorie: ["link"],
  },
  "conferma-email": {
    quando: "Dopo la registrazione, per attivare l'account",
    oggetto: "Conferma la tua email per entrare in Effatà",
    testo: `Ciao {{nome}},\n\ngrazie per la registrazione. Per attivare il tuo account apri questo link entro 24 ore:\n\n{{link}}\n\nSe non hai chiesto tu la registrazione, ignora questa email.${FIRMA}`,
    obbligatorie: ["link"],
  },
  "registrazione-gia-presente": {
    quando: "Quando qualcuno prova a registrarsi con un'email che ha già un account",
    oggetto: "Hai già un account Effatà",
    testo: `Ciao {{nome}},\n\nqualcuno ha provato a registrarsi con questo indirizzo, che ha già un account.\n\nSe eri tu, puoi accedere da qui:\n{{linkAccesso}}\n\nSe non ricordi la password, puoi sceglierne una nuova da qui:\n{{linkPassword}}\n\nSe non eri tu, ignora questa email: il tuo account è al sicuro.${FIRMA}`,
    obbligatorie: ["linkAccesso", "linkPassword"],
  },
  "recupero-password": {
    quando: "Quando una persona chiede di cambiare la password dimenticata",
    oggetto: "Scegli una nuova password",
    testo: `Ciao {{nome}},\n\nper scegliere una nuova password apri questo link entro un'ora:\n\n{{link}}\n\nIl link si può usare una volta sola. Se non hai chiesto tu il cambio, ignora questa email.${FIRMA}`,
    obbligatorie: ["link"],
  },
  "conferma-nuova-email": {
    quando: "Quando una persona cambia email, al nuovo indirizzo",
    oggetto: "Conferma la tua nuova email",
    testo: `Ciao {{nome}},\n\nhai chiesto di usare questo indirizzo per il tuo account Effatà. Per confermare apri questo link entro 24 ore:\n\n{{link}}\n\nFino ad allora entri con l'email di prima. Se non l'hai chiesto tu, ignora questa email.${FIRMA}`,
    obbligatorie: ["link"],
  },
  "avviso-cambio-email": {
    quando: "Quando una persona cambia email, al vecchio indirizzo",
    oggetto: "Hai chiesto di cambiare email",
    testo: `Ciao {{nome}},\n\nper il tuo account Effatà è stato chiesto di passare a questo indirizzo: {{nuovaEmail}}\n\nIl cambio vale solo dopo la conferma dalla nuova email.\n\nSe non sei stato tu, cambia subito la password dal tuo profilo e rispondi a questa email:\n{{link}}${FIRMA}`,
    obbligatorie: ["nuovaEmail", "link"],
  },
  "codice-fiscale-cambiato": {
    quando: "Quando una persona cambia il codice fiscale per la detrazione",
    oggetto: "Hai cambiato il codice fiscale per la detrazione",
    testo: `Ciao {{nome}},\n\nnella tua area riservata è cambiato il codice fiscale per la detrazione. Vale per le prossime donazioni: quelle già fatte non cambiano.\n\nSe non sei stato tu, rispondi subito a questa email.${FIRMA}`,
    obbligatorie: [],
  },
  "cancellazione-richiesta": {
    quando: "Quando una persona chiede di cancellare il suo account",
    oggetto: "Abbiamo ricevuto la tua richiesta di cancellazione",
    testo: `Ciao {{nome}},\n\nabbiamo ricevuto la richiesta di cancellare il tuo account: la gestisce una persona dell'associazione, che ti risponderà via email.\n\nSe hai fatto donazioni, i loro dati restano conservati per 10 anni, perché lo chiedono gli obblighi fiscali. Gli altri dati vengono cancellati.\n\nSe non l'hai chiesto tu, o hai cambiato idea, rispondi a questa email.${FIRMA}`,
    obbligatorie: [],
  },
  "copia-non-riuscita": {
    quando: "Quando la copia di sicurezza della notte non riesce, agli amministratori",
    oggetto: "Attenzione: la copia di sicurezza non è riuscita",
    testo: `Ciao {{nome}},\n\nquesta notte la copia di sicurezza del gestionale non è riuscita, nemmeno al secondo tentativo.\n\n{{motivo}}\n\nIl gestionale funziona e i dati non sono persi, ma finché la copia non riesce manca una protezione. Avvisa chi si occupa della parte tecnica. La prossima copia parte la notte seguente.`,
    obbligatorie: ["motivo"],
  },
  "server-quasi-pieno": {
    quando: "Quando disco o memoria del server sono oltre l'80% da una settimana, agli amministratori",
    oggetto: "Il server del gestionale è quasi pieno",
    testo: `Ciao {{nome}},\n\n{{risorsa}} del server del gestionale è oltre l'80% da almeno una settimana: ora è al {{percento}}%.\n\nIl gestionale funziona, ma conviene passare a un server più grande prima che rallenti o si fermi. Avvisa chi si occupa della parte tecnica.`,
    obbligatorie: ["risorsa", "percento"],
  },
  "bozze-da-approvare": {
    quando: "Ogni mattina agli amministratori, se ci sono bozze da approvare",
    oggetto: "Richieste da approvare: {{numero}}",
    testo: `Ciao {{nome}},\n\nqueste richieste di sostegno aspettano la tua approvazione:\n{{bozze}}\n\nLe trovi qui:\n{{link}}\n\nPuoi spegnere questa email dalle impostazioni del gestionale.`,
    obbligatorie: ["link"],
  },
} as const satisfies Record<string, DefinizioneModello>;
export type Modello = keyof typeof MODELLI;

export interface TestoEmail extends TestoModello {
  modello: Modello;
  valori: Record<string, string>; // per ricomporre l'email con il testo riscritto dall'amministratore
}

const PAROLA = /\{\{\s*([^{}]*?)\s*\}\}/g;
export const parole = ({ oggetto, testo }: TestoModello): string[] => [...new Set([...`${oggetto}\n${testo}`.matchAll(PAROLA)].map((m) => m[1]!))];

// Una parola senza valore sparisce, con la riga vuota che lascerebbe.
export function componi({ oggetto, testo }: TestoModello, valori: Record<string, string>): TestoModello {
  const riempi = (t: string) => t.replace(PAROLA, (_, parola: string) => valori[parola] ?? "").replace(/ +,/g, ",");
  return { oggetto: riempi(oggetto).replace(/\s+/g, " ").trim(), testo: riempi(testo).replace(/\n{3,}/g, "\n\n").trim() };
}

export const email = (modello: Modello, valori: Record<string, string>): TestoEmail => ({ modello, ...componi(MODELLI[modello], valori), valori });

export function erroriModello(modello: Modello, nuovo: TestoModello): { campo: "oggetto" | "testo"; messaggio: string }[] {
  const [ammesse, scritte] = [parole(MODELLI[modello]), { oggetto: parole({ oggetto: nuovo.oggetto, testo: "" }), testo: parole({ oggetto: "", testo: nuovo.testo }) }];
  const errori: { campo: "oggetto" | "testo"; messaggio: string }[] = [];
  for (const campo of ["oggetto", "testo"] as const) {
    const sconosciute = scritte[campo].filter((p) => !ammesse.includes(p));
    if (sconosciute.length) errori.push({ campo, messaggio: `Il gestionale non conosce ${sconosciute.map((p) => `{{${p}}}`).join(", ")}.` });
    else if (/\{\{|\}\}/.test(nuovo[campo].replace(PAROLA, ""))) errori.push({ campo, messaggio: "Controlla le doppie graffe: ne manca una." });
  }
  const mancanti = MODELLI[modello].obbligatorie.filter((p) => !scritte.testo.includes(p));
  if (mancanti.length) errori.push({ campo: "testo", messaggio: `Nel testo deve restare ${mancanti.map((p) => `{{${p}}}`).join(", ")}.` });
  return errori;
}
