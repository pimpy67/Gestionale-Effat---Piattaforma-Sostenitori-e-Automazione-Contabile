// Un test per ogni acceptance criteria negativo del capitolo 5 del PRD (cap. 11.4 e 14.3).
// chi: a nome di chi si chiama. Le parole fra graffe sono riempite da dati-di-prova.cjs.
// testo: una parola che deve comparire nell'errore, così un rifiuto per un altro motivo non passa per buono.
const LUNGA = "una frase lunga che ricordo bene";
const registrazione = (altro) => ({ nome: "Prova", cognome: "Postman", email: "nuova@esempio.invalid", password: LUNGA, presaVisioneInformativa: true, ...altro });

// Su interventi e bambini altrui la risposta è 404, "non trovato": così non si scopre nemmeno che esistono.
exports.casi = [
  { ac: "AMM-01 AC-02", nome: "senza modulo di consenso non si approva", chi: "amministratore", metodo: "POST", rotta: "/richieste/{{bozzaSenzaConsenso}}/approvazione", stato: 422, testo: "consenso" },
  { ac: "AMM-01 AC-03", nome: "il volontario non pubblica", chi: "volontario", metodo: "POST", rotta: "/richieste/{{bozzaSenzaConsenso}}/approvazione", stato: 403 },
  { ac: "AMM-01 AC-03", nome: "il sostenitore non pubblica", chi: "sostenitore", metodo: "POST", rotta: "/richieste/{{bozzaSenzaConsenso}}/approvazione", stato: 403 },
  { ac: "AMM-01 AC-04", nome: "dopo il pagamento il costo non cambia", chi: "amministratore", metodo: "PATCH", rotta: "/richieste/{{richiestaPagata}}", corpo: { costoCentesimi: 99900 }, stato: 409, testo: "costo" },
  { ac: "AMM-02 AC-02", nome: "dati incompleti: dice quali campi", chi: "amministratore", metodo: "POST", rotta: "/famiglie", corpo: { villaggio: "Lira" }, stato: 400, campi: ["genitoreTutore", "distretto"] },
  { ac: "AMM-02 AC-03", nome: "possibile doppione", chi: "amministratore", metodo: "POST", rotta: "/famiglie/{{famiglia}}/bambini", corpo: { nome: "Grace", dataNascita: "2016-03-12", villaggio: "Lira" }, stato: 409, testo: "Grace" },
  { ac: "AMM-02 AC-04", nome: "bambino uscito: la bozza non si approva", chi: "amministratore", metodo: "POST", rotta: "/richieste/{{bozzaBambinoUscito}}/approvazione", stato: 422, testo: "non è più nel programma" },
  { ac: "AMM-02 AC-05", nome: "il volontario non legge i dati sanitari", chi: "volontario", metodo: "GET", rotta: "/bambini/{{bambinoAdottato}}/dati-sanitari", stato: 403 },
  { ac: "AMM-02 AC-05", nome: "il volontario non apre la scheda della famiglia, con il modulo di consenso", chi: "volontario", metodo: "GET", rotta: "/famiglie/{{famiglia}}", stato: 403 },
  { ac: "AMM-02 AC-05", nome: "il volontario non crea famiglie", chi: "volontario", metodo: "POST", rotta: "/famiglie", corpo: { genitoreTutore: "Prova", villaggio: "Lira", distretto: "Lira" }, stato: 403 },
  { ac: "AMM-03 AC-02", nome: "una sola adozione attiva per bambino", chi: "amministratore", metodo: "POST", rotta: "/abbinamenti", corpo: { sostenitoreId: "{{padrino}}", codiceBambino: "{{bambinoAdottato}}", dal: 2024, ultimoAnnoPagato: 2026, importoCentesimi: 18000, confermatoDallaReferente: true }, stato: 409 },
  { ac: "AMM-04 AC-10", nome: "il volontario non conferma i bonifici", chi: "volontario", metodo: "POST", rotta: "/donazioni/{{impegnoAltrui}}/conferma", stato: 403 },
  { ac: "AMM-07 AC-06", nome: "il sostenitore non apre la vista d'insieme", chi: "sostenitore", metodo: "GET", rotta: "/vista-insieme", stato: 403 },
  { ac: "AMM-07 AC-06", nome: "il volontario non apre gli elenchi dietro ai numeri", chi: "volontario", metodo: "GET", rotta: "/vista-insieme/donazioni_confermate", stato: 403 },
  { ac: "AMM-08 AC-04", nome: "deve restare un amministratore", chi: "amministratore", metodo: "PATCH", rotta: "/utenti/{{amministratore}}", corpo: { ruoli: [] }, stato: 409, testo: "amministratore" },
  { ac: "AMM-08 AC-06", nome: "il volontario non apre le impostazioni", chi: "volontario", metodo: "GET", rotta: "/impostazioni", stato: 403 },
  { ac: "AMM-09 AC-06", nome: "il volontario non abbina i padrini", chi: "volontario", metodo: "GET", rotta: "/abbinamenti", stato: 403 },
  { ac: "VOL-01 AC-05", nome: "una prova che non è una foto né un PDF", chi: "volontario", metodo: "POST", rotta: "/interventi/{{interventoAltrui}}/prove/{{prova}}/file", file: { file: "postman/non-e-una-foto.txt" }, stato: 400 },
  { ac: "VOL-02 AC-02", nome: "il volontario non cambia i dati anagrafici", chi: "volontario", metodo: "PATCH", rotta: "/famiglie/bambini/{{bambinoAdottatoId}}", corpo: { nome: "Altro" }, stato: 403 },
  { ac: "VOL-02 AC-02", nome: "il nome non passa nemmeno dalla scheda", chi: "volontario", metodo: "PATCH", rotta: "/bambini/{{bambinoAdottato}}", corpo: { nome: "Altro" }, stato: 403, testo: "solo l'amministratore" },
  { ac: "VOL-02 AC-05", nome: "senza permesso non si aggiornano le schede", chi: "volontarioSenzaPermessi", metodo: "PATCH", rotta: "/bambini/{{bambinoAdottato}}", corpo: { classe: "P5" }, stato: 403 },
  { ac: "VOL-03 AC-03", nome: "una voce già presa in carico da un'altra persona", chi: "volontario", metodo: "POST", rotta: "/interventi/{{interventoInCarico}}/presa-in-carico", corpo: {}, stato: 409 },
  { ac: "VOL-04", nome: "un token del bot sbagliato", chi: "botSbagliato", metodo: "GET", rotta: "/bot/categorie", stato: 401 },
  { ac: "SOS-01 AC-03", nome: "registrazione senza presa visione dell'informativa", metodo: "POST", rotta: "/auth/registrazione", corpo: registrazione({ presaVisioneInformativa: false }), stato: 400, campi: ["presaVisioneInformativa"] },
  { ac: "SOS-01 AC-03", nome: "ospite senza presa visione dell'informativa", metodo: "POST", rotta: "/auth/ospite", corpo: { email: "ospite@esempio.invalid", presaVisioneInformativa: false }, stato: 400, campi: ["presaVisioneInformativa"] },
  { ac: "SOS-01 AC-04", nome: "password troppo corta", metodo: "POST", rotta: "/auth/registrazione", corpo: registrazione({ password: "corta" }), stato: 400, campi: ["password"] },
  { ac: "SOS-01 AC-05", nome: "un'email già registrata non si riconosce: stessa risposta di una nuova", metodo: "POST", rotta: "/auth/registrazione", corpo: registrazione({ email: "{{emailRegistrata}}" }), stato: 202, comeQuella: registrazione() },
  { ac: "SOS-01 AC-06", nome: "link di conferma scaduto", metodo: "POST", rotta: "/auth/conferma-email", corpo: { token: "{{linkScaduto}}" }, stato: 400, testo: "scadut" },
  { ac: "SOS-01 AC-12", nome: "link diretto spento o inventato", metodo: "POST", rotta: "/auth/ospite/link", corpo: { token: "inventato" }, stato: 400, testo: "non è più valido" },
  { ac: "SOS-02 AC-03", nome: "codice fiscale sbagliato", chi: "sostenitore", metodo: "PATCH", rotta: "/me/dati-fiscali", corpo: { codiceFiscale: "AAAAAA00A00A000A" }, stato: 400, campi: ["codiceFiscale"] },
  { ac: "SOS-02 AC-05", nome: "i dati fiscali non sono del volontario", chi: "volontario", metodo: "GET", rotta: "/me/dati-fiscali", stato: 403 },
  { ac: "SOS-05 AC-06", nome: "la quietanza sull'impegno di un'altra persona", chi: "sostenitore", metodo: "POST", rotta: "/donazioni/{{impegnoAltrui}}/quietanza", file: { quietanza: "postman/non-e-una-foto.txt" }, campiFile: { importoCentesimi: "18000", data: "2026-12-01" }, stato: 404, testo: "non trovata" },
  { ac: "SOS-06 AC-04", nome: "credito su una richiesta di importo diverso", chi: "sostenitore", metodo: "POST", rotta: "/me/crediti/{{creditoMio}}/utilizzo", corpo: { richiesta: "{{richiestaAperta}}" }, stato: 409, testo: "stesso importo" },
  { ac: "SOS-06 AC-06", nome: "il credito di un'altra persona", chi: "sostenitore", metodo: "POST", rotta: "/me/crediti/{{creditoAltrui}}/utilizzo", corpo: { richiesta: "{{richiestaAperta}}" }, stato: 404, testo: "non trovato" },
  { ac: "SOS-07 AC-06", nome: "un intervento che non ho sostenuto", chi: "sostenitore", metodo: "GET", rotta: "/me/interventi/{{interventoAltrui}}", stato: 404, testo: "non trovato" },
  { ac: "SOS-07 AC-06", nome: "la scheda di un bambino che non sostengo", chi: "sostenitore", metodo: "GET", rotta: "/bambini/{{bambinoAdottato}}/contenuti", stato: 404, testo: "non trovato" },
  { ac: "SOS-08 AC-05", nome: "la donazione di un'altra persona", chi: "sostenitore", metodo: "GET", rotta: "/me/donazioni/{{impegnoAltrui}}", stato: 404, testo: "non trovata" },
  { ac: "SOS-09 AC-06", nome: "i dati di un altro sostenitore", chi: "sostenitore", metodo: "PATCH", rotta: "/sostenitori/{{padrino}}", corpo: { nome: "Altro" }, stato: 403 },
];

// Gli altri casi negativi del capitolo 5, e perché qui non ci sono.
exports.esclusi = [
  "AMM-04 AC-06, AMM-05 AC-05, AMM-06 AC-06: estratto conto, imputazioni e file per VERIF!CO sono l'extra finale (cap. 17.2)",
  "SOC-01 AC-06, SOC-02 AC-04, SOC-03 AC-02: l'area dei soci non è nella fase 1",
  "SOS-04 AC-02: un pagamento rifiutato si prova con Stripe in modalità di prova; il caso è nei test e2e",
  "VOL-02 AC-07 e VOL-04 AC-05: dipendono da quello che fa il bot; sono nei test e2e e in quelli del bot",
];
