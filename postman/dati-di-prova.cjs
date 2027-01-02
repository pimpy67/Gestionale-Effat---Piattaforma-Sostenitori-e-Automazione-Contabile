// Crea persone e casi finti e scrive l'ambiente di Postman con i loro accessi, che durano 15 minuti:
//   DATABASE_URL=…un database vuoto… node postman/dati-di-prova.cjs ambiente.json
// Si rifiuta di lavorare su un database che contiene già degli utenti: non può sporcare quello in uso.
const { createRequire } = require("node:module");
const { writeFileSync } = require("node:fs");
const path = require("node:path");
const api = path.join(__dirname, "../apps/api");
const richiedi = createRequire(path.join(api, "x.js"));

async function main() {
  const destinazione = process.argv[2];
  if (!destinazione) throw new Error("Manca il file in cui scrivere l'ambiente.");
  const { NestFactory } = richiedi("@nestjs/core");
  const { AppModule } = richiedi("./dist/app.module.js");
  const { PrismaService } = richiedi("./dist/comune/database/prisma.service.js");
  const { ServizioSessioni } = richiedi("./dist/moduli/accessi/applicazione/servizio-sessioni.js");
  const { RepositoryUtenti } = richiedi("./dist/moduli/accessi/dati/repository-utenti.js");
  const { ServizioFotoCategorie } = richiedi("./dist/moduli/catalogo/applicazione/servizio-foto-categorie.js");
  const { impronta } = richiedi("./dist/moduli/accessi/applicazione/segreti.js");
  const app = await NestFactory.createApplicationContext(AppModule, { logger: ["error"] });
  const db = app.get(PrismaService);
  try {
    if ((await db.utente.count()) > 0) throw new Error("Il database contiene già degli utenti: serve un database vuoto.");
    await db.impostazione.create({ data: { chiave: "accessi.aperti", valore: "si" } }); // le persone finte devono poter entrare (FR-REG-07)
    const oggi = new Date();
    const utente = (nome, ruolo, permessi = []) =>
      db.utente.create({ data: { nome, cognome: "Postman", email: `${nome.toLowerCase()}@esempio.invalid`, email_confermata_il: oggi, hash_password: "!non-impostata", ruoli: { create: { ruolo } }, permessi: { create: permessi.map((azione) => ({ azione })) } } });
    const anna = await utente("Anna", "amministratore");
    const vera = await utente("Vera", "volontario", ["carica_prove", "aggiorna_schede", "prepara_richieste"]);
    const vito = await utente("Vito", "volontario");
    const laura = await utente("Laura", "sostenitore");
    const marco = await utente("Marco", "sostenitore");
    const sostenitore = (u) => db.sostenitore.create({ data: { utente_id: u.id, nome: u.nome, cognome: u.cognome, email: u.email } });
    const [sLaura, sMarco] = [await sostenitore(laura), await sostenitore(marco)];
    const padrino = await db.sostenitore.create({ data: { nome: "Pino", cognome: "Postman", padrino_storico: true, origine: "importato_verifico" } });

    const capitolo = await db.capitolo.create({ data: { nome: "Prova" } });
    const categoria = await db.categoria.create({ data: { nome: "Scuola di prova", tipo: "richiesta_personale", capitolo_id: capitolo.id, adozione: true, costo_listino_centesimi: 18000 } });
    const luogo = { genitore_tutore: "Tutore di prova", villaggio: "Lira", distretto: "Lira" };
    const famiglia = await db.famiglia.create({ data: { ...luogo, codice: "FAM-9001", moduli_consenso: { create: { firmato_il: oggi, raccolto_da: "Prova", percorso_file: "consensi/prova.pdf", consenso_padrino: true, consenso_pubblicazione: true } } } });
    const senzaConsenso = await db.famiglia.create({ data: { ...luogo, codice: "FAM-9002" } });
    const bambino = (numero, nome, altro = {}) => db.bambino.create({ data: { codice: `BAM-900${numero}`, nome, data_nascita: new Date("2016-03-12"), villaggio: "Lira", famiglia_id: famiglia.id, ...altro } });
    const grace = await bambino(1, "Grace");
    const joseph = await bambino(2, "Joseph");
    const uscito = await bambino(3, "Peter", { stato: "uscito", uscito_il: oggi, motivo_uscita: "Prova" });
    const richiesta = (numero, stato, altro) => db.richiesta.create({ data: { codice: numero && `RIC-900${numero}`, stato, categoria_id: categoria.id, titolo: "Richiesta di prova", storia: "Storia di prova.", costo_centesimi: 18000, approvata_il: stato === "bozza" ? null : oggi, ...altro } });
    const pagata = await richiesta(1, "sostenuta", { bambino_id: grace.id });
    const aperta = await richiesta(2, "aperta", { bambino_id: joseph.id });
    const bozzaSenzaConsenso = await richiesta(null, "bozza", { famiglia_id: senzaConsenso.id });
    const bozzaBambinoUscito = await richiesta(null, "bozza", { bambino_id: uscito.id });

    const donazione = (chi, stato, quota) =>
      db.donazione.create({ data: { sostenitore_id: chi.id, importo_centesimi: 25000, metodo: "bonifico", stato, pagata_il: oggi, quote: { create: { capitolo_id: capitolo.id, importo_centesimi: 25000, ...quota } } }, include: { quote: true } });
    const adozione = await db.adozione.create({ data: { sostenitore_id: sMarco.id, bambino_id: grace.id, richiesta_id: pagata.id, importo_annuale_centesimi: 18000, inizio: oggi } });
    const intervento = (altro) => db.intervento.create({ data: { categoria_id: categoria.id, costo_centesimi: 18000, prove: { create: { nome: "Foto della consegna" } }, ...altro }, include: { prove: true } });
    const altrui = await intervento({ richiesta_id: pagata.id, bambino_id: grace.id });
    const inCarico = await intervento({ bambino_id: joseph.id, presa_in_carico_da: vito.id, presa_in_carico_il: oggi });
    await donazione(sMarco, "confermata", { richiesta_id: pagata.id, intervento_id: altrui.id });
    const impegno = await donazione(sMarco, "impegno");
    // Un aiuto in evidenza con foto e frase, già pagato da Marco: la sua donazione ha la cartolina da regalare (FR-CAT-02, FR-CAT-03).
    const domani = new Date(oggi.getTime() + 24 * 3600 * 1000);
    const gallina = await db.categoria.create({ data: { nome: "Gallina di prova", gruppo: "Animali", tipo: "voce_fissa", capitolo_id: capitolo.id, costo_listino_centesimi: 800, frase: "Uova fresche per tutta la famiglia.", in_evidenza_fino_al: domani } });
    const puntino = "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==";
    await app.get(ServizioFotoCategorie).carica(gallina.id, Buffer.from(puntino, "base64"), anna.id);
    const regalo = await donazione(sMarco, "confermata", { categoria_id: gallina.id });
    const credito = async (chi) => {
      const d = await donazione(chi, "confermata");
      return db.creditoSolidale.create({ data: { donazione_id: d.id, quota_donazione_id: d.quote[0].id, categoria_id: categoria.id, importo_centesimi: 25000, scade_il: new Date(oggi.getTime() + 20 * 24 * 3600 * 1000) } });
    };
    const [creditoMio, creditoAltrui] = [await credito(sLaura), await credito(sMarco)];
    // Come se il worker avesse appena misurato il server: senza, GET /salute/lavori risponde 503.
    const voce = { percento: 10, pienoDal: null, avvisatoIl: null };
    await db.impostazione.create({ data: { chiave: "sistema.server", valore: { misuratoIl: oggi.toISOString(), disco: voce, memoria: voce } } });
    const linkScaduto = "link-di-prova-scaduto";
    await db.tokenMonouso.create({ data: { utente_id: laura.id, scopo: "conferma_email", hash_token: impronta(linkScaduto), scade_il: new Date(oggi.getTime() - 1000) } });

    // Una pagella con i dati e una senza: la tabella di chi sostiene Grace (FR-FOTO-02).
    const voti = [["Matematica", 65, 100], ["Lettura", 40, 50]].map(([materia, voto, massimo], ordine) => ({ materia, voto, massimo, ordine }));
    const dati = { anno: 2026, trimestre: 1, classe: "Middle", posizione: 4, alunni: 37, commento: "Good start", voti: { create: voti } };
    for (const [data, pagella] of [["2026-04-25", { create: dati }], ["2026-08-14", undefined]]) {
      await db.contenuto.create({ data: { bambino_id: adozione.bambino_id, autore_id: anna.id, tipo: "pagella", percorso_file: `pagelle/di-prova-${data}.pdf`, data: new Date(data), pagella } });
    }

    await db.carrello.create({ data: { utente_id: marco.id, richiesta_id: aperta.id, importo_centesimi: 18000 } });

    const rinnovo = async (u) => (await app.get(ServizioSessioni).apriPerUtente(await app.get(RepositoryUtenti).trovaPerId(u.id))).tokenRinnovo;
    const token = async (u) => (await app.get(ServizioSessioni).apriPerUtente(await app.get(RepositoryUtenti).trovaPerId(u.id))).tokenAccesso;
    const valori = {
      tokenAmministratore: await token(anna), tokenVolontario: await token(vera), tokenVolontarioSenzaPermessi: await token(vito), tokenSostenitore: await token(laura), tokenBotSbagliato: "sbagliato",
      // Marco ha donazioni, un'adozione, un credito e il carrello pieno: con lui si provano le pagine (apps/web/accessibilita).
      rinnovoTelefono: await rinnovo(marco), rinnovoComputer: await rinnovo(marco),
      rinnovoGestioneTelefono: await rinnovo(anna), rinnovoGestioneComputer: await rinnovo(anna),
      amministratore: anna.id, emailRegistrata: laura.email, padrino: padrino.id, famiglia: famiglia.id, bambinoAdottato: grace.codice, bambinoAdottatoId: adozione.bambino_id,
      richiestaPagata: pagata.id, richiestaAperta: aperta.codice, bozzaSenzaConsenso: bozzaSenzaConsenso.id, bozzaBambinoUscito: bozzaBambinoUscito.id,
      interventoAltrui: altrui.id, prova: altrui.prove[0].id, interventoInCarico: inCarico.id, impegnoAltrui: impegno.id, donazioneConCartolina: regalo.id, creditoMio: creditoMio.id, creditoAltrui: creditoAltrui.id, linkScaduto,
    };
    writeFileSync(destinazione, JSON.stringify({ name: "Prova automatica", values: Object.entries(valori).map(([key, value]) => ({ key, value, enabled: true })) }, null, 2));
    console.log("Dati di prova creati.");
  } finally {
    await app.close();
  }
}

main().then(() => process.exit(0), (errore) => {
  console.error(errore.message);
  process.exit(1);
});
