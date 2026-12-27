import type { Prisma } from "@prisma/client";
import { registra } from "../../../comune/database/registro-modifiche";
import { oggiInItalia } from "../../famiglie/dominio/uscita";
import { PROVA_PREDEFINITA } from "../../interventi/dominio/avanzamento";
import { annoDelPrimoPagamento } from "../dominio/rinnovi";

type Tx = Prisma.TransactionClient;
export const CAPITOLO_CASSA = "Cassa sostegno Effatà";
export const CAPITOLO_CASA_FAMIGLIA = "Gestione casa famiglia Effatà";

export type Sostegno = { intervento_id: string } | { annualita_adozione_id: string };

// Chi paga per primo sostiene la richiesta (FR-CAR-01): null se è già sostenuta, chiusa o non più possibile.
// Un'adozione apre l'adozione con la prima annualità; le altre richieste aprono un intervento (FR-ADO-04, FR-ADO-06).
export async function sostieni(tx: Tx, richiestaId: string, sostenitoreId: string, giorno: Date): Promise<Sostegno | null> {
  // Prima il bambino, poi la richiesta: lo stesso ordine dell'uscita dal programma, così nessuno si blocca a vicenda.
  const [bambino] = await tx.$queryRaw<{ stato: string }[]>`SELECT b.stato::text AS stato FROM bambino b JOIN richiesta r ON r.bambino_id = b.id WHERE r.id = ${richiestaId}::uuid FOR UPDATE OF b`;
  if (bambino && bambino.stato !== "attivo") return null;
  const richiesta = await tx.richiesta.findUniqueOrThrow({ where: { id: richiestaId }, include: { categoria: { select: { adozione: true } } } });
  const adozione = richiesta.categoria.adozione && richiesta.bambino_id !== null;
  if (adozione && (await tx.adozione.count({ where: { bambino_id: richiesta.bambino_id!, stato: "attiva" } })) > 0) return null;
  // La condizione è nella scrittura: di due pagamenti insieme ne passa uno solo.
  const { count } = await tx.richiesta.updateMany({ where: { id: richiestaId, stato: "aperta" }, data: { stato: "sostenuta", sostenuta_il: new Date() } });
  if (count === 0) return null;
  if (!adozione) {
    // La checklist si copia: le modifiche di dopo valgono solo per gli interventi nuovi (FR-CAT-01).
    const voci = await tx.voceChecklist.findMany({ where: { categoria_id: richiesta.categoria_id }, select: { id: true, nome: true, ordine: true } });
    const prove = voci.length ? voci.map(({ id, nome, ordine }) => ({ voce_checklist_id: id, nome, ordine })) : [{ nome: PROVA_PREDEFINITA, ordine: 1 }];
    const { id } = await tx.intervento.create({
      data: { categoria_id: richiesta.categoria_id, richiesta_id: richiesta.id, bambino_id: richiesta.bambino_id, famiglia_id: richiesta.famiglia_id, costo_centesimi: richiesta.costo_centesimi, prove: { create: prove } },
    });
    return { intervento_id: id };
  }
  const { annualita } = await tx.adozione.create({
    data: {
      sostenitore_id: sostenitoreId,
      bambino_id: richiesta.bambino_id!,
      richiesta_id: richiesta.id,
      importo_annuale_centesimi: richiesta.costo_centesimi,
      inizio: giorno,
      annualita: { create: [{ anno: annoDelPrimoPagamento(oggiInItalia(giorno)), importo_centesimi: richiesta.costo_centesimi, stato: "pagata" }] },
    },
    include: { annualita: true },
  });
  return { annualita_adozione_id: annualita[0]!.id };
}

export interface QuotaDaStornare {
  id: string;
  richiesta_id: string | null;
  intervento_id: string | null;
  annualita_adozione_id: string | null;
}

// Il pagamento non c'era: la richiesta torna aperta (FR-DON-02). false se l'aiuto è già partito: si chiude a mano.
export async function riapri(tx: Tx, quota: QuotaDaStornare, autoreId: string): Promise<boolean> {
  if (quota.annualita_adozione_id) {
    const annualita = await tx.annualitaAdozione.findUniqueOrThrow({ where: { id: quota.annualita_adozione_id }, include: { adozione: { include: { annualita: true } } } });
    const { adozione } = annualita;
    if (!quota.richiesta_id) {
      // Un rinnovo: l'anno torna da pagare.
      await tx.annualitaAdozione.update({ where: { id: annualita.id }, data: { stato: "in_attesa" } });
      return true;
    }
    if (adozione.stato !== "attiva" || adozione.annualita.some((a) => a.id !== annualita.id && a.stato === "pagata")) return false;
    await tx.quotaDonazione.updateMany({ where: { annualita_adozione: { adozione_id: adozione.id } }, data: { annualita_adozione_id: null } });
    await tx.annualitaAdozione.deleteMany({ where: { adozione_id: adozione.id } });
    await tx.adozione.delete({ where: { id: adozione.id } });
  } else if (quota.intervento_id) {
    // Una prova caricata nello stesso momento aspetta, e poi trova l'intervento chiuso.
    await tx.$queryRaw`SELECT 1 FROM intervento WHERE id = ${quota.intervento_id}::uuid FOR UPDATE`;
    const intervento = await tx.intervento.findUniqueOrThrow({ where: { id: quota.intervento_id }, include: { _count: { select: { prove: { where: { contenuti: { some: {} } } }, quote: true } } } });
    if (intervento.stato !== "pagato" || intervento._count.prove > 0 || intervento._count.quote > 1) return false;
    await tx.quotaDonazione.update({ where: { id: quota.id }, data: { intervento_id: null } });
    await tx.prova.deleteMany({ where: { intervento_id: intervento.id } });
    await tx.intervento.delete({ where: { id: intervento.id } });
  } else return true;
  if (quota.richiesta_id) {
    const { count } = await tx.richiesta.updateMany({ where: { id: quota.richiesta_id, stato: "sostenuta" }, data: { stato: "aperta", sostenuta_il: null } });
    if (count) await registra(tx, autoreId, "richiesta", quota.richiesta_id, "stato", "sostenuta", "aperta");
  }
  return true;
}

export async function capitolo(tx: Tx, nome: string): Promise<string> {
  return (await tx.capitolo.upsert({ where: { nome }, create: { nome }, update: {}, select: { id: true } })).id;
}

export async function segnala(tx: Tx, tipo: string, descrizione: string, donazioneId: string): Promise<void> {
  await tx.segnalazione.create({ data: { tipo, descrizione, tabella: "donazione", record_id: donazioneId } });
}
