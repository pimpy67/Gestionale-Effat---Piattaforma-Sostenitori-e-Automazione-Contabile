import { Injectable, UnprocessableEntityException } from "@nestjs/common";
import type { Prisma } from "@prisma/client";
import { PrismaService } from "../../../comune/database/prisma.service";
import { registra } from "../../../comune/database/registro-modifiche";
import { registraConsegna } from "../../interventi/dati/repository-consegne";
import { aggiungiProve } from "../../interventi/dati/repository-interventi";
import { creaBozza } from "../../richieste/dati/repository-richieste";
import { erroreBambino, erroreCategoria } from "../../richieste/dominio/richieste";
import { smistaTesti, titoloProposto, type TipoInvio } from "../dominio/invii";
import { DA_RENDICONTARE, trovaBeneficiario } from "./repository-beneficiari";

type Tx = Prisma.TransactionClient;
type Contenuto = Omit<Prisma.ContenutoUncheckedCreateInput, "autore_id">;

export interface Invio {
  chiave: string;
  tipo: TipoInvio;
  beneficiario: string;
  file: { visibilita: "pubblica" | "riservata"; testo?: string; pagella?: boolean }[];
  testo?: string;
  salute?: boolean;
  categoriaId?: string;
  titolo?: string;
  storia?: string;
  costoCentesimi?: number;
  interventoId?: string;
  provaId?: string;
  voceChecklistId?: string;
  senzaIntervento?: boolean;
}
export interface FileSalvato {
  percorso: string;
  pdf: boolean;
}
export interface EsitoInvio {
  id: string;
  ripetuto: boolean;
  avviso: string | null;
}

const rifiuta = (motivo: string): never => {
  throw new UnprocessableEntityException(motivo);
};

// Un invio del bot si salva tutto insieme o per niente (FR-BOT-06).
@Injectable()
export class RepositoryInvii {
  constructor(private readonly prisma: PrismaService) {}

  trova(chiave: string) {
    return this.prisma.invioBot.findUnique({ where: { chiave_invio: chiave } });
  }

  elabora(invio: Invio, salvati: FileSalvato[], autoreId: string): Promise<EsitoInvio> {
    return this.prisma.$transaction(async (tx) => {
      const { id, esito, motivo_rifiuto } = await prenota(tx, invio, autoreId);
      if (esito === "elaborato") return { id, ripetuto: true, avviso: motivo_rifiuto };

      const chi = (await trovaBeneficiario(tx, invio.beneficiario)) ?? rifiuta(`Nel gestionale non c'è nessuno con il codice ${invio.beneficiario}.`);
      const beneficiario = chi.bambino ? { bambino_id: chi.id } : { famiglia_id: chi.id };
      const senzaIntervento = invio.senzaIntervento === true && !(await tx.intervento.count({ where: { ...beneficiario, ...DA_RENDICONTARE } }));
      if (senzaIntervento && invio.tipo === "aiuto_consegnato") rifiuta(`Per ${invio.beneficiario} non ci sono aiuti pagati in attesa di prove.`);
      const testi = smistaTesti(invio, { bambino: chi.bambino, consensoSalute: chi.consensi.salute });
      if (testi.notizia && invio.tipo !== "aggiornamento") rifiuta("Il testo per la scheda si manda come aggiornamento del bambino.");
      if (!salvati.length && invio.tipo !== "richiesta_aiuto" && !testi.nota && !testi.notizia) rifiuta(testi.avviso ?? "L'invio è vuoto: servono una foto o un testo.");

      // L'ordine della storia resta nell'ora di creazione, un millesimo dopo l'altro: così le foto di invii diversi non si mescolano.
      const adesso = Date.now();
      const file: Contenuto[] = salvati.map(({ percorso, pdf }, i) => ({
        tipo: pdf ? "documento" : "foto",
        // Senza consenso alla pubblicazione la foto non può essere pubblica: resta al padrino, se per lui il consenso c'è (FR-CON-01).
        visibilita: chi.consensi.pubblicazione ? invio.file[i]!.visibilita : "riservata",
        testo_referente: testi.didascalie[i],
        percorso_file: percorso,
        invio_bot_id: id,
        creato_il: new Date(adesso - salvati.length + i),
      }));

      if (invio.tipo === "aiuto_consegnato") await salvaProve(tx, invio, beneficiario, file, autoreId);
      else if (invio.tipo === "richiesta_aiuto") await salvaRichiesta(tx, invio, chi, file.map((f) => ({ ...f, ...beneficiario })), autoreId);
      else {
        if (!chi.bambino) rifiuta("Un aggiornamento va nella scheda di un bambino: indica il codice BAM.");
        for (const [i, f] of file.entries()) {
          const pagella = invio.file[i]!.pagella === true;
          if (!pagella && f.tipo === "documento") rifiuta("La foto deve essere un JPG o un PNG. Un PDF si può mandare solo come pagella.");
          await crea(tx, { ...f, ...beneficiario, ...(pagella && { tipo: "pagella", visibilita: "riservata" }) }, autoreId);
        }
        if (testi.notizia) await crea(tx, { ...beneficiario, tipo: "notizia", visibilita: "riservata", testo_referente: testi.notizia, invio_bot_id: id }, autoreId);
      }

      if (testi.nota) {
        const nota = await tx.datoSanitario.create({ data: { bambino_id: chi.id, testo: testi.nota } });
        await registra(tx, autoreId, "dato_sanitario", chi.id, "creazione", null, nota.id); // mai il testo nel registro
      }
      if (senzaIntervento && invio.tipo === "aggiornamento") await segnalaSenzaIntervento(tx, invio, chi.id, autoreId);
      await tx.invioBot.update({ where: { id }, data: { esito: "elaborato", tipo: invio.tipo, motivo_rifiuto: testi.avviso } });
      return { id, ripetuto: false, avviso: testi.avviso };
    });
  }

  // Il rifiuto resta scritto e l'amministratore lo trova fra le segnalazioni, una volta sola per invio.
  rifiuta(invio: Invio, motivo: string, volontario: { id: string; nome: string; cognome: string }): Promise<void> {
    return this.prisma.$transaction(async (tx) => {
      const { id, esito } = await prenota(tx, invio, volontario.id);
      if (esito === "elaborato") return;
      await tx.invioBot.update({ where: { id }, data: { esito: "rifiutato", motivo_rifiuto: motivo } });
      const dove = { tipo: "invio_bot_rifiutato", tabella: "invio_bot", record_id: id };
      if (await tx.segnalazione.count({ where: { ...dove, stato: "aperta" } })) return;
      await tx.segnalazione.create({ data: { ...dove, descrizione: `${volontario.nome} ${volontario.cognome} ha mandato dal bot materiale per ${invio.beneficiario}, ma non è stato accettato. ${motivo}` } });
    });
  }
}

// La riga dell'invio, bloccata: due copie dello stesso invio arrivate insieme si mettono in fila (FR-BOT-06).
async function prenota(tx: Tx, invio: Invio, volontarioId: string) {
  await tx.invioBot.createMany({ data: [{ chiave_invio: invio.chiave, volontario_id: volontarioId, tipo: invio.tipo }], skipDuplicates: true });
  await tx.$queryRaw`SELECT 1 FROM invio_bot WHERE chiave_invio = ${invio.chiave} FOR UPDATE`;
  return tx.invioBot.findUniqueOrThrow({ where: { chiave_invio: invio.chiave } });
}

// Prove di un aiuto che non risulta pagato: le foto restano nella scheda e l'amministratore controlla (VOL-01).
async function segnalaSenzaIntervento(tx: Tx, invio: Invio, bambinoId: string, autoreId: string): Promise<void> {
  const [volontario, categoria] = await Promise.all([
    tx.utente.findUniqueOrThrow({ where: { id: autoreId }, select: { nome: true, cognome: true } }),
    invio.categoriaId ? tx.categoria.findUnique({ where: { id: invio.categoriaId }, select: { nome: true } }) : null,
  ]);
  const aiuto = categoria ? `un aiuto consegnato (${categoria.nome})` : "un aiuto consegnato";
  const dati = {
    tipo: "aiuto_senza_intervento",
    tabella: "bambino",
    record_id: bambinoId,
    descrizione: `${volontario.nome} ${volontario.cognome} ha mandato dal bot le prove di ${aiuto} per ${invio.beneficiario}, ma non c'è nessun aiuto pagato in attesa di prove. Il materiale è nella scheda come aggiornamento: controlla se manca un pagamento o se il bambino è un altro.`,
  };
  if (!(await tx.segnalazione.count({ where: { ...dati, stato: "aperta" } }))) await tx.segnalazione.create({ data: dati });
}

async function crea(tx: Tx, dati: Contenuto, autoreId: string): Promise<string> {
  const { id } = await tx.contenuto.create({ data: { ...dati, autore_id: autoreId } });
  await registra(tx, autoreId, "contenuto", id, "creazione", null, `${dati.tipo} dal bot`);
  return id;
}

// Le prove di un aiuto già pagato, oppure la consegna di una voce fissa a una famiglia (VOL-01 AC-01 e AC-04).
async function salvaProve(tx: Tx, invio: Invio, beneficiario: { bambino_id?: string; famiglia_id?: string }, file: Contenuto[], autoreId: string): Promise<void> {
  if (!file.length) rifiuta("Per un aiuto consegnato serve almeno una foto o un documento.");
  let interventoId = invio.interventoId;
  if (!interventoId) {
    if (!invio.categoriaId) return rifiuta("Indica l'aiuto a cui si riferiscono le foto, oppure la voce fissa consegnata.");
    if (!beneficiario.famiglia_id) rifiuta("Per la consegna di una voce fissa indica la famiglia che l'ha ricevuta (codice FAM).");
    const consegna = await registraConsegna(tx, invio.categoriaId, invio.beneficiario, autoreId);
    if (typeof consegna === "string") return rifiuta("Per questa voce non ci sono donazioni in attesa di consegna.");
    interventoId = consegna.id;
  }
  const intervento = await tx.intervento.findFirst({ where: { id: interventoId, ...beneficiario }, include: { prove: true } });
  if (!intervento) return rifiuta(`L'aiuto indicato non è di ${invio.beneficiario}.`);
  const { provaId, voceChecklistId } = invio;
  const prova = provaId || voceChecklistId ? intervento.prove.find((p) => (provaId ? p.id === provaId : p.voce_checklist_id === voceChecklistId)) : intervento.prove.length === 1 ? intervento.prove[0] : undefined;
  if (!prova) return rifiuta(`Indica quale prova è: ${intervento.prove.map((p) => p.nome).join(", ")}.`);
  await aggiungiProve(tx, intervento, prova.id, file, autoreId);
}

// Una bozza da approvare, con le foto scelte per i social già in vetrina nell'ordine della storia (AMM-01).
async function salvaRichiesta(tx: Tx, invio: Invio, chi: { id: string; bambino: boolean; nome: string | null; stato: string; consensi: { pubblicazione: boolean } }, file: Contenuto[], autoreId: string): Promise<void> {
  const categoria = invio.categoriaId ? await tx.categoria.findUnique({ where: { id: invio.categoriaId } }) : null;
  const errore = erroreCategoria(categoria) ?? (chi.bambino ? erroreBambino(chi) : null) ?? (file.some((f) => f.tipo === "documento") ? "Le foto di una richiesta devono essere JPG o PNG." : null);
  if (errore || !categoria) return rifiuta(errore ?? "La categoria indicata non esiste.");
  if (!categoria.in_vetrina) rifiuta("Questa categoria è nascosta: non si usa per le nuove richieste.");
  const costoCentesimi = invio.costoCentesimi ?? categoria.costo_listino_centesimi ?? rifiuta("Questa categoria non ha un prezzo di listino: indica il costo.");
  const richiesta = await creaBozza(tx, { categoriaId: categoria.id, titolo: invio.titolo?.trim() || titoloProposto(categoria.nome, chi.nome), storia: invio.storia?.trim() ?? "", costoCentesimi, ...(chi.bambino ? { bambinoId: chi.id } : { famigliaId: chi.id }) }, autoreId);
  let ordine = 0;
  for (const f of file) {
    const contenuto_id = await crea(tx, f, autoreId);
    if (f.visibilita === "pubblica") await tx.fotoRichiesta.create({ data: { richiesta_id: richiesta.id, contenuto_id, ordine: ++ordine } });
  }
}
