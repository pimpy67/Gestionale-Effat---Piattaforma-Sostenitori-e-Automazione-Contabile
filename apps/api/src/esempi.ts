import { randomUUID } from "node:crypto";
import { ConfigService } from "@nestjs/config";
import { type Prisma, PrismaClient, type Ruolo } from "@prisma/client";
import { ArchivioFile } from "./comune/archivio/archivio-file";
import { registra } from "./comune/database/registro-modifiche";
import { FOTO_DI_PROVA } from "./esempi-foto";
import { capitolo, CAPITOLO_CASA_FAMIGLIA, CAPITOLO_CASSA } from "./moduli/donazioni/dati/sostegno";

// Un esempio per ogni caso del lavoro, per far vedere la gestione durante la prova interna (cap. 16), a porta chiusa.
//   node dist/esempi.js inserisci | elimina
// Persone, famiglie e importi sono inventati. Gli indirizzi finiscono in ".invalid": nessuna email parte (PostinoBrevo).
// Tutto si riconosce dall'identificativo, che comincia con PREFISSO, e si toglie con "elimina".
export const PREFISSO = "e5e3b100-";
const GIORNO = 24 * 3600 * 1000;
const PROVA = "(prova)";
type Tx = Prisma.TransactionClient;

export class Rifiutato extends Error {}

export async function inserisci(prisma: PrismaClient, archivio: ArchivioFile, adesso = new Date()): Promise<Record<string, number>> {
  const salvati: string[] = [];
  const file = async (cartella: string) => {
    const percorso = await archivio.salva(`${cartella}/esempio-${randomUUID()}.jpg`, FOTO_DI_PROVA);
    salvati.push(percorso);
    return percorso;
  };
  try {
    return await prisma.$transaction((tx) => crea(tx, file, adesso), { maxWait: 10_000, timeout: 60_000 });
  } catch (errore) {
    for (const percorso of salvati) await archivio.elimina(percorso);
    throw errore;
  }
}

async function crea(tx: Tx, file: (cartella: string) => Promise<string>, adesso: Date) {
  const aperti = await tx.impostazione.findUnique({ where: { chiave: "accessi.aperti" } });
  if (aperti?.valore === "si") throw new Rifiutato("Il gestionale è aperto a tutti: gli esempi si mettono solo a porta chiusa.");
  if ((await idEsempi(tx, "famiglia")).length) throw new Rifiutato("Gli esempi ci sono già: prima si tolgono con elimina.");

  let numero = 0;
  const id = () => `${PREFISSO}0000-7000-8000-${String(++numero).padStart(12, "0")}`;
  const fa = (giorni: number) => new Date(adesso.getTime() - giorni * GIORNO);
  const anno = adesso.getUTCFullYear();
  const categoria = async (nome: string) => {
    const trovata = await tx.categoria.findUnique({ where: { nome } });
    if (!trovata) throw new Rifiutato(`Manca la categoria “${nome}”.`);
    return trovata;
  };
  const [scuola, carrozzina, casa] = [await categoria("Adozione scolastica"), await categoria("Carrozzina"), await categoria("Costruzione casa")];
  const [materasso, capretta] = [await categoria("Un materasso"), await categoria("Una capretta")];
  const cassa = await capitolo(tx, CAPITOLO_CASSA);
  const casaFamiglia = await capitolo(tx, CAPITOLO_CASA_FAMIGLIA);

  // ── Persone ──
  // La password non è impostata: con questi account non entra nessuno.
  const utente = (nome: string, ruolo: Ruolo, altro: Partial<Prisma.UtenteUncheckedCreateInput> = {}) =>
    tx.utente.create({ data: { id: id(), nome, cognome: `Esempio ${PROVA}`, email: indirizzo(nome), email_confermata_il: fa(60), hash_password: "!non-impostata", creato_il: fa(60), ruoli: { create: { ruolo } }, ...altro } });
  const sostenitore = async (nome: string, altro: Partial<Prisma.SostenitoreUncheckedCreateInput> = {}, account: Partial<Prisma.UtenteUncheckedCreateInput> = {}) => {
    const { id: utente_id } = await utente(nome, "sostenitore", account);
    return tx.sostenitore.create({ data: { id: id(), utente_id, nome, cognome: `Esempio ${PROVA}`, email: indirizzo(nome), ...altro } });
  };
  const vera = await utente("Vera", "volontario", { permessi: { create: ["carica_prove", "aggiorna_schede", "prepara_richieste"].map((azione) => ({ azione })) } });
  const paola = await sostenitore("Paola", { codice_fiscale: "SMPPLA80A41H501X" });
  const bruno = await sostenitore("Bruno"); // senza codice fiscale: niente detrazione
  const carla = await sostenitore("Carla", { codice_fiscale: "SMPCRL75C50F205X" });
  const dario = await sostenitore("Dario", { codice_fiscale: "SMPDRA68D12L219X" });
  const elena = await sostenitore("Elena", { codice_fiscale: "SMPLNE90E55A944X" });
  const ente = await sostenitore("Ditta", { tipo: "ente", nome: null, cognome: null, ragione_sociale: `Ditta Esempio ${PROVA}`, codice_fiscale: "00000000000" });
  const gina = await sostenitore("Gina", { archiviato_il: fa(20) }, { stato: "archiviato" });
  await tx.sostenitore.create({ data: { id: id(), nome: "Franco", cognome: `Esempio ${PROVA}`, padrino_storico: true, origine: "importato_verifico", indizi_recupero: "Sostiene una bambina dal 2021, non ricorda il nome." } });
  const ivo = await utente("Ivo", "simpatizzante");
  await tx.ospite.create({ data: { id: id(), email: indirizzo("ospite"), informativa_versione: "prova", informativa_letta_il: fa(2), scade_il: fa(-5), creato_il: fa(2) } });

  // ── Famiglie e bambini ──
  const famiglia = async (codice: string, chi: string, modulo?: Partial<Prisma.ModuloConsensoUncheckedCreateWithoutFamigliaInput>) =>
    tx.famiglia.create({
      data: {
        id: id(), codice, genitore_tutore: `${chi} ${PROVA}`, villaggio: "Villaggio di prova", distretto: "Lira", creato_il: fa(300),
        ...(modulo && { moduli_consenso: { create: { id: id(), firmato_il: fa(300), raccolto_da: `Esempio ${PROVA}`, percorso_file: await file("consensi"), consenso_padrino: true, consenso_pubblicazione: true, consenso_compleanno: true, ...modulo } } }),
      },
    });
  const conModulo = await famiglia("FAM-9001", "Tutore con il modulo", {});
  const senzaModulo = await famiglia("FAM-9002", "Tutore senza modulo");
  await famiglia("FAM-9003", "Tutore che ha ritirato il consenso alle foto", { revoca_pubblicazione_il: fa(10) });
  const bambino = (codice: string | null, nome: string, altro: Partial<Prisma.BambinoUncheckedCreateInput> = {}) =>
    tx.bambino.create({ data: { id: id(), codice, famiglia_id: conModulo.id, nome: `${nome} ${PROVA}`, data_nascita: new Date(Date.UTC(anno - 9, 2, 12)), villaggio: "Villaggio di prova", scuola: "Scuola di prova", classe: "P3", creato_il: fa(300), ...altro } });
  const amina = await bambino("BAM-9001", "Amina");
  const bosco = await bambino("BAM-9002", "Bosco");
  const esther = await bambino("BAM-9003", "Esther");
  const denis = await bambino("BAM-9004", "Denis");
  const favour = await bambino("BAM-9005", "Favour");
  const gloria = await bambino("BAM-9006", "Gloria", { famiglia_id: senzaModulo.id });
  const hope = await bambino("BAM-9007", "Hope");
  const isaac = await bambino("BAM-9008", "Isaac");
  await bambino("BAM-9009", "Kato", { stato: "uscito", uscito_il: fa(40), motivo_uscita: "Esempio: la famiglia si è trasferita." });
  await bambino(null, "Joy", { creato_il: fa(3) }); // da confermare: non ha ancora il codice

  const contenuto = async (chi: { bambino_id: string } | { famiglia_id: string }, tipo: "foto" | "pagella" | "notizia", giorni: number, altro: Partial<Prisma.ContenutoUncheckedCreateInput> = {}) =>
    tx.contenuto.create({ data: { id: id(), ...chi, autore_id: vera.id, tipo, percorso_file: tipo === "notizia" ? null : await file(tipo === "pagella" ? "pagelle" : "foto"), data: fa(giorni), creato_il: fa(giorni), ...altro } });
  // Amina ha tutto quello che vede un padrino; Bosco è senza notizie da mesi.
  await contenuto({ bambino_id: amina.id }, "foto", 90, { testo_referente: "Primo giorno di scuola. (esempio)" });
  await contenuto({ bambino_id: amina.id }, "notizia", 30, { testo_referente: "Amina sta bene e ringrazia la sua madrina. (esempio)" });
  const voti = [["Matematica", 72], ["Inglese", 81], ["Scienze", 64]].map(([materia, voto], ordine) => ({ materia: String(materia), voto: Number(voto), massimo: 100, ordine }));
  await contenuto({ bambino_id: amina.id }, "pagella", 20, { pagella: { create: { anno: anno - 1, trimestre: 3, classe: "P3", posizione: 6, alunni: 41, commento: "Good progress (esempio)", voti: { create: voti } } } } as object);

  // ── Richieste ──
  const pubblica = async (chi: { bambino_id: string } | { famiglia_id: string }) => ({ create: { contenuto_id: (await contenuto(chi, "foto", 60, { visibilita: "pubblica" })).id } });
  const storia = "Questa è una richiesta inventata per mostrare come funziona il gestionale.";
  const richiesta = async (codice: string | null, titolo: string, cat: Cat, chi: { bambino_id: string } | { famiglia_id: string }, altro: Partial<Prisma.RichiestaUncheckedCreateInput> = {}, conFoto = true) => {
    const riga = await tx.richiesta.create({ data: { id: id(), codice, titolo: `${titolo} ${PROVA}`, storia, categoria_id: cat.id, ...chi, costo_centesimi: costo(cat), creato_il: fa(50), ...(conFoto && { foto: await pubblica(chi) }), ...altro } });
    await registra(tx, vera.id, "richiesta", riga.id, "creazione", null, "esempio");
    return riga;
  };
  const aperta = (giorni: number) => ({ stato: "aperta" as const, approvata_il: fa(giorni) });
  const sostenuta = (giorni: number) => ({ stato: "sostenuta" as const, approvata_il: fa(giorni + 10), sostenuta_il: fa(giorni) });
  await richiesta(null, "Bozza da correggere", casa, { famiglia_id: conModulo.id }, { nota_rimando: "Manca il preventivo: aggiungilo alla storia. (esempio)", creato_il: fa(6) });
  await richiesta(null, "Bozza senza storia", carrozzina, { bambino_id: denis.id }, { storia: "", creato_il: fa(4) });
  await richiesta(null, "Bozza pronta da approvare", scuola, { bambino_id: favour.id }, { creato_il: fa(2) });
  await richiesta(null, "Bozza che non si può approvare: manca il modulo", scuola, { bambino_id: gloria.id }, { creato_il: fa(1) }, false);
  await richiesta("RIC-9001", "La scuola di Esther, ferma da 45 giorni", scuola, { bambino_id: esther.id }, aperta(45));
  const daPagare = await richiesta("RIC-9002", "Una carrozzina per Denis", carrozzina, { bambino_id: denis.id }, aperta(10)); // in vetrina resta dopo le richieste vere più recenti
  await richiesta("RIC-9003", "Richiesta chiusa senza sostenitori", carrozzina, { bambino_id: denis.id }, { stato: "chiusa", approvata_il: fa(48) });
  const scuolaAmina = await richiesta("RIC-9004", "La scuola di Amina", scuola, { bambino_id: amina.id }, sostenuta(330));
  const scuolaIsaac = await richiesta("RIC-9005", "La scuola di Isaac", scuola, { bambino_id: isaac.id }, sostenuta(1));
  const daIniziare = await richiesta("RIC-9006", "Carrozzina pagata, da consegnare", carrozzina, { bambino_id: denis.id }, sostenuta(5));
  const inCorso = await richiesta("RIC-9007", "Casa in costruzione", casa, { famiglia_id: conModulo.id }, sostenuta(25));
  const conclusa = await richiesta("RIC-9008", "Carrozzina consegnata", carrozzina, { bambino_id: favour.id }, sostenuta(40));
  const conCredito = await richiesta("RIC-9009", "Carrozzina pagata con il credito solidale", carrozzina, { bambino_id: esther.id }, sostenuta(8));
  await tx.carrello.create({ data: { id: id(), utente_id: ivo.id, richiesta_id: daPagare.id, importo_centesimi: daPagare.costo_centesimi } });
  await tx.preferito.create({ data: { id: id(), utente_id: ivo.id, categoria_id: capretta.id } });

  // ── Aiuti: pagato, in corso, realizzato, rendicontato ──
  const intervento = async (r: { id: string; categoria_id: string; bambino_id: string | null; famiglia_id: string | null; costo_centesimi: number }, stato: "pagato" | "in_corso" | "realizzato" | "rendicontato", giorni: number, prove: [nome: string, fatta: boolean][], altro: Partial<Prisma.InterventoUncheckedCreateInput> = {}) => {
    const riga = await tx.intervento.create({ data: { id: id(), richiesta_id: r.id, categoria_id: r.categoria_id, bambino_id: r.bambino_id, famiglia_id: r.famiglia_id, costo_centesimi: r.costo_centesimi, stato, creato_il: fa(giorni), ...altro } });
    for (const [ordine, [nome, fatta]] of prove.entries()) {
      const prova = await tx.prova.create({ data: { id: id(), intervento_id: riga.id, nome, ordine } });
      if (fatta) await contenuto(r.bambino_id ? { bambino_id: r.bambino_id } : { famiglia_id: r.famiglia_id! }, "foto", Math.max(giorni - 10, 0), { prova_id: prova.id, testo_referente: "La consegna. (esempio)" });
    }
    return riga;
  };
  const CONSEGNA = "Foto della consegna";
  const iDaIniziare = await intervento(daIniziare, "pagato", 5, [[CONSEGNA, false]]);
  const iInCorso = await intervento(inCorso, "in_corso", 25, [["Foto dei lavori", true], ["Foto della casa finita", false]], { presa_in_carico_da: vera.id, presa_in_carico_il: fa(4) });
  const iConclusa = await intervento(conclusa, "rendicontato", 40, [[CONSEGNA, true]], { rendicontato_il: fa(30) });
  const iConCredito = await intervento(conCredito, "realizzato", 8, [[CONSEGNA, false]]);
  const iMaterassi = await intervento({ id: "", categoria_id: materasso.id, bambino_id: null, famiglia_id: conModulo.id, costo_centesimi: 5 * costo(materasso) }, "rendicontato", 35, [[CONSEGNA, true]], { richiesta_id: null, rendicontato_il: fa(25) });

  // ── Adozioni: attiva, senza notizie e non rinnovata, appena nata, chiusa ──
  const adozione = async (chi: string, b: string, richiesta_id: string | null, inizio: Date, anni: [number, "pagata" | "in_attesa" | "non_rinnovata"][], altro: Partial<Prisma.AdozioneUncheckedCreateInput> = {}) => {
    const riga = await tx.adozione.create({ data: { id: id(), sostenitore_id: chi, bambino_id: b, richiesta_id, importo_annuale_centesimi: costo(scuola), inizio, creato_il: inizio, ...altro } });
    const annualita = new Map<number, string>();
    for (const [quale, stato] of anni) annualita.set(quale, (await tx.annualitaAdozione.create({ data: { id: id(), adozione_id: riga.id, anno: quale, stato, importo_centesimi: costo(scuola) } })).id);
    return annualita;
  };
  const aAmina = await adozione(paola.id, amina.id, scuolaAmina.id, fa(330), [[anno - 1, "pagata"], [anno, "in_attesa"]]);
  await adozione(bruno.id, bosco.id, null, fa(700), [[anno - 2, "pagata"], [anno - 1, "non_rinnovata"]]);
  const aIsaac = await adozione(dario.id, isaac.id, scuolaIsaac.id, fa(1), [[anno, "pagata"]]);
  await adozione(gina.id, hope.id, null, fa(800), [[anno - 2, "pagata"]], { stato: "chiusa", fine: fa(60), motivo_chiusura: "Esempio: la sostenitrice non può più continuare." });

  // ── Donazioni ──
  type Quota = Omit<Prisma.QuotaDonazioneUncheckedCreateWithoutDonazioneInput, "id">;
  const donazione = async (chi: string, metodo: Prisma.DonazioneUncheckedCreateInput["metodo"], stato: Prisma.DonazioneUncheckedCreateInput["stato"], giorni: number, quote: Quota[], altro: Partial<Prisma.DonazioneUncheckedCreateInput> = {}) => {
    const importo_centesimi = quote.reduce((somma, q) => somma + q.importo_centesimi, 0);
    return tx.donazione.create({
      data: { id: id(), sostenitore_id: chi, metodo, stato, importo_centesimi, pagata_il: fa(giorni), creato_il: fa(giorni), confermata_il: stato === "confermata" ? fa(Math.max(giorni - 1, 0)) : null, causale: metodo === "bonifico" ? "Esempio di prova" : null, regola_accettata_il: fa(giorni), quote: { create: quote.map((q) => ({ id: id(), ...q })) }, ...altro },
      include: { quote: true },
    });
  };
  const perRichiesta = (r: { id: string; costo_centesimi: number }, cat: Cat, legame: Partial<Quota> = {}): Quota => ({ capitolo_id: cat.capitolo_id, richiesta_id: r.id, importo_centesimi: r.costo_centesimi, ...legame });
  const quietanza = async (importo_centesimi: number, giorni: number) => ({ quietanza: { create: { id: id(), percorso_file: await file("quietanze"), importo_centesimi, data_bonifico: fa(giorni) } } }) as object;
  const voceFissa = (cat: Cat, pezzi: number, legame: Partial<Quota> = {}): Quota => ({ capitolo_id: cat.capitolo_id, categoria_id: cat.id, importo_centesimi: pezzi * costo(cat), ...legame });

  await donazione(paola.id, "carta", "confermata", 330, [perRichiesta(scuolaAmina, scuola, { annualita_adozione_id: aAmina.get(anno - 1) })]);
  await donazione(carla.id, "bonifico", "impegno", 2, [perRichiesta(daPagare, carrozzina)]); // si aspetta la quietanza
  await donazione(carla.id, "bonifico", "impegno", 12, [voceFissa(materasso, 2)], { promemoria_il: fa(5) }); // promemoria già mandato
  await donazione(carla.id, "bonifico", "annullata", 40, [voceFissa(capretta, 1)], { motivo_annullamento: "Esempio: la quietanza non è arrivata entro 30 giorni." });
  await donazione(dario.id, "bonifico", "dichiarata", 1, [perRichiesta(scuolaIsaac, scuola, { annualita_adozione_id: aIsaac.get(anno) })], await quietanza(costo(scuola), 1)); // da confermare
  const piuBasso = await donazione(dario.id, "bonifico", "dichiarata", 1, [voceFissa(capretta, 1)], { ...(await quietanza(costo(capretta) - 500, 1)), importo_centesimi: costo(capretta) - 500 }); // non quadra: mancano 5 euro
  await donazione(dario.id, "bonifico", "confermata", 5, [perRichiesta(daIniziare, carrozzina, { intervento_id: iDaIniziare.id })], await quietanza(daIniziare.costo_centesimi, 5));
  await donazione(ente.id, "bonifico", "confermata", 25, [perRichiesta(inCorso, casa, { intervento_id: iInCorso.id })], await quietanza(inCorso.costo_centesimi, 25));
  await donazione(bruno.id, "satispay", "confermata", 40, [perRichiesta(conclusa, carrozzina, { intervento_id: iConclusa.id })]);
  await donazione(ente.id, "carta", "confermata", 45, [voceFissa(materasso, 5, { intervento_id: iMaterassi.id })]);
  await donazione(ente.id, "carta", "confermata", 1, [voceFissa(capretta, 2)]); // animali da consegnare
  await donazione(elena.id, "contanti", "confermata", 1, [{ capitolo_id: cassa, importo_centesimi: 3000 }]); // offerta libera

  // ── Credito solidale: da usare, usato, scaduto ──
  const credito = async (giorni: number, quota: Partial<Quota>, altro: Partial<Prisma.CreditoSolidaleUncheckedCreateInput>) => {
    const d = await donazione(elena.id, "carta", "confermata", giorni, [{ capitolo_id: carrozzina.capitolo_id, importo_centesimi: costo(carrozzina), ...quota }]);
    await tx.creditoSolidale.create({ data: { id: id(), donazione_id: d.id, quota_donazione_id: d.quote[0]!.id, categoria_id: carrozzina.id, importo_centesimi: costo(carrozzina), creato_il: fa(giorni), scade_il: fa(giorni - 30), ...altro } });
  };
  await credito(10, {}, { ultimo_avviso_il: fa(3) });
  await credito(20, { richiesta_id: conCredito.id, intervento_id: iConCredito.id }, { stato: "usato", usato_il: fa(8), richiesta_utilizzo_id: conCredito.id });
  await credito(60, { capitolo_id: casaFamiglia }, { stato: "scaduto" });

  // ── Da controllare: una segnalazione per ogni tipo ──
  const [donaz, chiUtente, aiuto] = [{ tabella: "donazione", record_id: piuBasso.id }, { tabella: "utente", record_id: paola.utente_id }, { tabella: "intervento", record_id: iDaIniziare.id }];
  const segnalazioni: [string, string, object?][] = [
    ["quietanza_importo_minore", "Il bonifico è più basso delle voci scelte: mancano 5.00 euro.", donaz],
    ["richiesta_gia_sostenuta", "La richiesta era già stata sostenuta da un'altra persona.", donaz],
    ["rinnovo_da_verificare", "Rinnovo pagato per un anno già pagato: decidi la destinazione.", donaz],
    ["pagamento_da_verificare", "Pagamento con carta per una voce che non c'è più: decidi la destinazione.", donaz],
    ["errore_segnalato", "Il mio nome è scritto male nella ricevuta.", chiUtente],
    ["copia_certificazione", "Chiede la copia della certificazione dell'anno scorso.", chiUtente],
    ["richiesta_cancellazione", "Chiede di cancellare il suo account.", chiUtente],
    ["email_non_consegnata", "Un'email non è stata consegnata dopo 4 tentativi.", chiUtente],
    ["presa_in_carico_scaduta", "Vera aveva preso in carico una consegna: dopo 30 giorni senza novità è di nuovo libera.", aiuto],
    ["invio_bot_rifiutato", "Vera ha mandato dal bot materiale che non è stato accettato: manca il consenso della famiglia."],
    ["aiuto_senza_intervento", "Foto di una consegna per un aiuto che non risulta pagato."],
  ];
  for (const [tipo, descrizione, dove] of segnalazioni) await tx.segnalazione.create({ data: { id: id(), tipo, descrizione: `${descrizione} (esempio)`, ...dove } });
  await tx.invioBot.create({ data: { id: id(), chiave_invio: `${PREFISSO}rifiutato`, volontario_id: vera.id, tipo: "aggiornamento", esito: "rifiutato", motivo_rifiuto: "Esempio: la famiglia non ha dato il consenso alle foto." } });
  await tx.notizia.create({ data: { id: id(), autore_id: vera.id, titolo: `Una notizia di esempio ${PROVA}`, testo: "Qui compaiono gli avvisi dell'associazione per chi sostiene.", pubblicata_il: fa(1) } });

  return { persone: 11, famiglie: 3, bambini: 10, richieste: 13, aiuti: 5, adozioni: 4, donazioni: await tx.donazione.count({ where: { id: { in: await idEsempi(tx, "donazione") } } }), segnalazioni: segnalazioni.length };
}

type Cat = { id: string; capitolo_id: string; costo_listino_centesimi: number | null };
const costo = (c: Cat) => c.costo_listino_centesimi ?? 5000;
const indirizzo = (nome: string) => `${nome.toLowerCase()}@esempio.invalid`;

const TABELLE = ["utente", "sostenitore", "ospite", "famiglia", "bambino", "richiesta", "donazione", "adozione"] as const;
async function idEsempi(tx: Tx, tabella: (typeof TABELLE)[number]): Promise<string[]> {
  return (await tx.$queryRawUnsafe<{ id: string }[]>(`SELECT id::text AS id FROM "${tabella}" WHERE id::text LIKE '${PREFISSO}%'`)).map((r) => r.id);
}

// Toglie gli esempi e quello che è stato aggiunto sopra provandoli (foto, prove, consegne). Se nel frattempo a un esempio si è
// collegato qualcosa di vero, per esempio la donazione di una persona vera, il database rifiuta e non si cancella niente.
export async function elimina(prisma: PrismaClient, archivio: ArchivioFile): Promise<number> {
  const { file, righe } = await prisma.$transaction(
    async (tx) => {
      const [utenti, sostenitori, ospiti, famiglie, bambini, richieste, donazioni, adozioni] = (await Promise.all(TABELLE.map((t) => idEsempi(tx, t)))) as [string[], string[], string[], string[], string[], string[], string[], string[]];
      const di = { OR: [{ bambino_id: { in: bambini } }, { famiglia_id: { in: famiglie } }] };
      // Anche le consegne registrate a mano che raccolgono solo donazioni di esempio.
      const interventi = (await tx.intervento.findMany({ where: { OR: [...di.OR, { richiesta_id: { in: richieste } }, { quote: { some: { donazione_id: { in: donazioni } }, every: { donazione_id: { in: donazioni } } } }] }, select: { id: true } })).map((i) => i.id);
      const contenuti = await tx.contenuto.findMany({ where: { OR: [...di.OR, { prova: { intervento_id: { in: interventi } } }, { autore_id: { in: utenti } }] }, select: { id: true, percorso_file: true } });
      const moduli = await tx.moduloConsenso.findMany({ where: { famiglia_id: { in: famiglie } }, select: { percorso_file: true } });
      const quietanze = await tx.quietanza.findMany({ where: { donazione_id: { in: donazioni } }, select: { percorso_file: true } });
      const idContenuti = contenuti.map((c) => c.id);
      const tutti = [...utenti, ...sostenitori, ...famiglie, ...bambini, ...richieste, ...donazioni, ...adozioni, ...interventi, ...idContenuti];
      const [perDonazione, perRichiesta, perUtente, perOspite] = [{ donazione_id: { in: donazioni } }, { richiesta_id: { in: richieste } }, { utente_id: { in: utenti } }, { ospite_id: { in: ospiti } }];
      let righe = 0;
      const via = async (fatto: Promise<{ count: number }>) => void (righe += (await fatto).count);

      await via(tx.creditoSolidale.deleteMany({ where: perDonazione }));
      await via(tx.quietanza.deleteMany({ where: perDonazione }));
      await via(tx.quotaDonazione.deleteMany({ where: perDonazione }));
      await via(tx.donazione.deleteMany({ where: { id: { in: donazioni } } }));
      // Una donazione vera su un esempio: le sue quote puntano qui e la cancellazione le scollegherebbe in silenzio.
      const vere = await tx.quotaDonazione.count({ where: { OR: [perRichiesta, { intervento_id: { in: interventi } }, { annualita_adozione: { adozione: { OR: [{ bambino_id: { in: bambini } }, { sostenitore_id: { in: sostenitori } }] } } }, { donazione: { sostenitore_id: { in: sostenitori } } }] } });
      const adozioniVere = await tx.adozione.count({ where: { bambino_id: { in: bambini }, sostenitore_id: { notIn: sostenitori } } });
      if (vere || adozioniVere) throw new Rifiutato("A un esempio è collegata una donazione o un'adozione vera: non ho cancellato niente.");
      const perAdozione = { OR: [{ id: { in: adozioni } }, { bambino_id: { in: bambini } }] };
      await via(tx.annualitaAdozione.deleteMany({ where: { adozione: perAdozione } }));
      await via(tx.adozione.deleteMany({ where: perAdozione }));
      await via(tx.fotoRichiesta.deleteMany({ where: { OR: [perRichiesta, { contenuto_id: { in: idContenuti } }] } }));
      await via(tx.contenuto.deleteMany({ where: { id: { in: idContenuti } } }));
      await via(tx.prova.deleteMany({ where: { intervento_id: { in: interventi } } }));
      await via(tx.intervento.deleteMany({ where: { id: { in: interventi } } }));
      for (const dove of [perRichiesta, perUtente, perOspite]) {
        await via(tx.carrello.deleteMany({ where: dove }));
        await via(tx.preferito.deleteMany({ where: dove }));
      }
      await via(tx.richiesta.deleteMany({ where: { id: { in: richieste } } }));
      await via(tx.datoSanitario.deleteMany({ where: { bambino_id: { in: bambini } } }));
      await via(tx.bambino.deleteMany({ where: { id: { in: bambini } } }));
      await via(tx.moduloConsenso.deleteMany({ where: { famiglia_id: { in: famiglie } } }));
      await via(tx.famiglia.deleteMany({ where: { id: { in: famiglie } } }));
      await via(tx.segnalazione.deleteMany({ where: { record_id: { in: tutti } } }));
      righe += await tx.$executeRawUnsafe(`DELETE FROM segnalazione WHERE id::text LIKE '${PREFISSO}%'`);
      await via(tx.invioBot.deleteMany({ where: { volontario_id: { in: utenti } } }));
      await via(tx.notizia.deleteMany({ where: { autore_id: { in: utenti } } }));
      await via(tx.emailInviata.deleteMany({ where: { OR: [perUtente, perOspite, { sostenitore_id: { in: sostenitori } }] } }));
      await via(tx.registroModifiche.deleteMany({ where: { OR: [perUtente, perOspite, { record_id: { in: tutti } }] } }));
      await via(tx.ibanSostenitore.deleteMany({ where: { sostenitore_id: { in: sostenitori } } }));
      await via(tx.consenso.deleteMany({ where: { OR: [perUtente, perOspite, { sostenitore_id: { in: sostenitori } }] } }));
      await via(tx.tokenMonouso.deleteMany({ where: { OR: [perUtente, perOspite] } }));
      await via(tx.sessione.deleteMany({ where: { OR: [perUtente, perOspite] } }));
      await via(tx.ospite.deleteMany({ where: { id: { in: ospiti } } }));
      await via(tx.sostenitore.deleteMany({ where: { id: { in: sostenitori } } }));
      await via(tx.ruoloUtente.deleteMany({ where: perUtente }));
      await via(tx.permessoVolontario.deleteMany({ where: perUtente }));
      await via(tx.intervento.updateMany({ where: { presa_in_carico_da: { in: utenti } }, data: { presa_in_carico_da: null, presa_in_carico_il: null } }));
      await via(tx.utente.deleteMany({ where: { id: { in: utenti } } }));
      return { righe, file: [...contenuti, ...moduli, ...quietanze].flatMap((r) => r.percorso_file ?? []) };
    },
    { maxWait: 10_000, timeout: 60_000 },
  );
  for (const percorso of file) await archivio.elimina(percorso); // dopo il database: un annullamento non lascia schede senza foto
  return righe;
}

async function main([comando]: string[]): Promise<void> {
  const prisma = new PrismaClient();
  const archivio = new ArchivioFile(new ConfigService());
  try {
    if (comando === "inserisci") console.log("Esempi inseriti:", JSON.stringify(await inserisci(prisma, archivio)));
    else if (comando === "elimina") console.log(`Esempi eliminati: ${await elimina(prisma, archivio)} righe.`);
    else throw new Rifiutato("Uso: node dist/esempi.js inserisci | elimina");
  } finally {
    await prisma.$disconnect();
  }
}

// Il risultato si legge nei registri pubblici di GitHub: dell'errore solo il tipo, mai i dati.
if (require.main === module)
  main(process.argv.slice(2)).catch((errore: Error & { code?: string }) => {
    console.error(errore instanceof Rifiutato ? errore.message : `Non riuscito (${errore.name} ${errore.code ?? ""}): non ho cambiato niente.`);
    process.exit(1);
  });
