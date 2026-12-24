import { Injectable } from "@nestjs/common";
import { Prisma, Ruolo, StatoUtente } from "@prisma/client";
import { PrismaService } from "../../../comune/database/prisma.service";
import type { Ordinamento } from "../../../comune/paginazione/paginazione";
import { AzioneVolontario, FontePermessi } from "../../../comune/sicurezza/identita";

const CON_RUOLI = { ruoli: { select: { ruolo: true } }, permessi: { select: { azione: true } } } satisfies Prisma.UtenteInclude;
export type UtenteCompleto = Prisma.UtenteGetPayload<{ include: typeof CON_RUOLI }>;

export interface DatiRegistrazione {
  nome: string;
  cognome: string;
  email: string;
  hashPassword: string;
  informativaVersione: string;
  consensi: { newsletter: boolean; postSocial: boolean };
  ospiteId?: string; // l'ospite che si registra: carrello, preferiti e consensi passano all'utente (FR-REG-05)
  adesso: Date;
}

export interface FiltriUtenti {
  ruolo?: Ruolo;
  stato?: StatoUtente;
  cerca?: string;
}

export type CampoOrdinamentoUtenti = "creatoIl" | "cognome" | "email" | "ultimoAccessoIl";
const COLONNE: Record<CampoOrdinamentoUtenti, keyof Prisma.UtenteOrderByWithRelationInput> = {
  creatoIl: "creato_il",
  cognome: "cognome",
  email: "email",
  ultimoAccessoIl: "ultimo_accesso_il",
};

// Accesso ai dati di utenti, ruoli e permessi (cap. 12.6): solo query, nessuna regola.
@Injectable()
export class RepositoryUtenti {
  constructor(private readonly prisma: PrismaService) {}

  trovaPerEmail(email: string): Promise<UtenteCompleto | null> {
    return this.prisma.utente.findUnique({ where: { email }, include: CON_RUOLI });
  }

  trovaPerId(id: string): Promise<UtenteCompleto | null> {
    return this.prisma.utente.findUnique({ where: { id }, include: CON_RUOLI });
  }

  // Registrazione in una sola transazione: utente simpatizzante, consensi e, se arriva da ospite, collegamento.
  // Restituisce null se l'email è stata registrata nel frattempo (vincolo di unicità).
  async creaRegistrato(dati: DatiRegistrazione): Promise<UtenteCompleto | null> {
    try {
      return await this.prisma.$transaction(async (tx) => {
        const utente = await tx.utente.create({
          data: {
            nome: dati.nome,
            cognome: dati.cognome,
            email: dati.email,
            hash_password: dati.hashPassword,
            ruoli: { create: [{ ruolo: "simpatizzante" }] },
          },
          include: CON_RUOLI,
        });

        if (dati.ospiteId) {
          await tx.ospite.update({ where: { id: dati.ospiteId }, data: { utente_id: utente.id } });
          // Fino a quando il modulo vetrina non esiste, il passaggio di carrello e preferiti sta qui.
          await tx.carrello.updateMany({ where: { ospite_id: dati.ospiteId }, data: { ospite_id: null, utente_id: utente.id } });
          await tx.preferito.updateMany({ where: { ospite_id: dati.ospiteId }, data: { ospite_id: null, utente_id: utente.id } });
          await tx.consenso.updateMany({ where: { ospite_id: dati.ospiteId }, data: { ospite_id: null, utente_id: utente.id } });
        }

        const giaLetta = dati.ospiteId
          ? await tx.consenso.count({
              where: { utente_id: utente.id, tipo: "informativa_privacy", informativa_versione: dati.informativaVersione, revocato_il: null },
            })
          : 0;
        const consensi: Prisma.ConsensoCreateManyInput[] = [];
        if (!giaLetta) {
          consensi.push({ utente_id: utente.id, tipo: "informativa_privacy", informativa_versione: dati.informativaVersione, dato_il: dati.adesso });
        }
        if (dati.consensi.newsletter) consensi.push({ utente_id: utente.id, tipo: "newsletter", dato_il: dati.adesso });
        if (dati.consensi.postSocial) consensi.push({ utente_id: utente.id, tipo: "post_social", dato_il: dati.adesso });
        if (consensi.length) await tx.consenso.createMany({ data: consensi });

        return utente;
      });
    } catch (errore) {
      if (errore instanceof Prisma.PrismaClientKnownRequestError && errore.code === "P2002") return null;
      throw errore;
    }
  }

  // Primo amministratore (FR-REG-06): esiste già almeno un account con il ruolo?
  async esisteAmministratore(): Promise<boolean> {
    return (await this.prisma.ruoloUtente.count({ where: { ruolo: "amministratore" } })) > 0;
  }

  // Primo amministratore (FR-REG-06): email già confermata; la password si sceglie dal link di recupero.
  async creaAmministratore(dati: { email: string; nome: string; cognome: string; hashPassword: string }, adesso: Date): Promise<void> {
    await this.prisma.utente.create({
      data: {
        email: dati.email,
        nome: dati.nome,
        cognome: dati.cognome,
        hash_password: dati.hashPassword,
        email_confermata_il: adesso,
        ruoli: { create: [{ ruolo: "amministratore" }] },
      },
    });
  }

  async confermaEmail(id: string, adesso: Date): Promise<void> {
    await this.prisma.utente.updateMany({ where: { id, email_confermata_il: null }, data: { email_confermata_il: adesso } });
  }

  async registraTentativoFallito(id: string, soglia: number, bloccoFinoAl: Date): Promise<void> {
    const utente = await this.prisma.utente.update({ where: { id }, data: { tentativi_falliti: { increment: 1 } }, select: { tentativi_falliti: true } });
    if (utente.tentativi_falliti >= soglia) {
      await this.prisma.utente.update({ where: { id }, data: { tentativi_falliti: 0, bloccato_fino_al: bloccoFinoAl } });
    }
  }

  async azzeraTentativi(id: string): Promise<void> {
    await this.prisma.utente.update({ where: { id }, data: { tentativi_falliti: 0, bloccato_fino_al: null } });
  }

  async registraAccesso(id: string, adesso: Date): Promise<void> {
    await this.prisma.utente.update({ where: { id }, data: { tentativi_falliti: 0, bloccato_fino_al: null, ultimo_accesso_il: adesso } });
  }

  async impostaPassword(id: string, hashPassword: string, adesso: Date): Promise<void> {
    await this.prisma.utente.update({ where: { id }, data: { hash_password: hashPassword, tentativi_falliti: 0, bloccato_fino_al: null } });
    // Chi reimposta la password dal link ricevuto ha dimostrato di avere l'email.
    await this.confermaEmail(id, adesso);
  }

  async preparaTotp(id: string, segretoCifrato: string): Promise<void> {
    await this.prisma.utente.update({ where: { id }, data: { totp_segreto: segretoCifrato, totp_attivato_il: null } });
  }

  async attivaTotp(id: string, adesso: Date): Promise<void> {
    await this.prisma.utente.update({ where: { id }, data: { totp_attivato_il: adesso } });
  }

  async disattivaTotp(id: string): Promise<void> {
    await this.prisma.utente.update({ where: { id }, data: { totp_segreto: null, totp_attivato_il: null } });
  }

  async aggiornaProfilo(id: string, dati: { nome?: string; cognome?: string }): Promise<UtenteCompleto> {
    return this.prisma.utente.update({ where: { id }, data: dati, include: CON_RUOLI });
  }

  async elenco(filtri: FiltriUtenti, ordinamento: Ordinamento<CampoOrdinamentoUtenti>, salto: number, quanti: number) {
    const where: Prisma.UtenteWhereInput = {
      ...(filtri.ruolo ? { ruoli: { some: { ruolo: filtri.ruolo } } } : {}),
      ...(filtri.stato ? { stato: filtri.stato } : {}),
      ...(filtri.cerca
        ? {
            OR: [
              { email: { contains: filtri.cerca, mode: "insensitive" } },
              { nome: { contains: filtri.cerca, mode: "insensitive" } },
              { cognome: { contains: filtri.cerca, mode: "insensitive" } },
            ],
          }
        : {}),
    };
    const [righe, totale] = await this.prisma.$transaction([
      this.prisma.utente.findMany({
        where,
        include: CON_RUOLI,
        orderBy: [{ [COLONNE[ordinamento.campo]]: ordinamento.direzione }, { id: "asc" }],
        skip: salto,
        take: quanti,
      }),
      this.prisma.utente.count({ where }),
    ]);
    return { righe, totale };
  }

  contaAmministratoriAttivi(): Promise<number> {
    return this.prisma.utente.count({ where: { stato: "attivo", ruoli: { some: { ruolo: "amministratore" } } } });
  }

  // Ruoli assegnabili e permessi del volontario, con la traccia nel registro delle modifiche (AMM-08 AC-05).
  async impostaRuoliEPermessi(
    id: string,
    modifiche: { ruoli?: { aggiungi: Ruolo[]; togli: Ruolo[] }; permessi?: AzioneVolontario[] },
    traccia: { autoreId: string; campo: string; prima: string; dopo: string }[],
  ): Promise<void> {
    await this.prisma.$transaction(async (tx) => {
      if (modifiche.ruoli) {
        if (modifiche.ruoli.togli.length) await tx.ruoloUtente.deleteMany({ where: { utente_id: id, ruolo: { in: modifiche.ruoli.togli } } });
        if (modifiche.ruoli.aggiungi.length) {
          await tx.ruoloUtente.createMany({ data: modifiche.ruoli.aggiungi.map((ruolo) => ({ utente_id: id, ruolo })), skipDuplicates: true });
        }
      }
      if (modifiche.permessi) {
        await tx.permessoVolontario.deleteMany({ where: { utente_id: id, azione: { notIn: modifiche.permessi } } });
        await tx.permessoVolontario.createMany({ data: modifiche.permessi.map((azione) => ({ utente_id: id, azione })), skipDuplicates: true });
      }
      await this.registra(tx, id, traccia);
    });
  }

  async cambiaStato(id: string, stato: StatoUtente, traccia: { autoreId: string; campo: string; prima: string; dopo: string }): Promise<void> {
    await this.prisma.$transaction(async (tx) => {
      await tx.utente.update({ where: { id }, data: { stato } });
      await this.registra(tx, id, [traccia]);
    });
  }

  private async registra(
    tx: Prisma.TransactionClient,
    recordId: string,
    traccia: { autoreId: string; campo: string; prima: string; dopo: string }[],
  ): Promise<void> {
    if (!traccia.length) return;
    await tx.registroModifiche.createMany({
      data: traccia.map((voce) => ({
        utente_id: voce.autoreId,
        tabella: "utente",
        record_id: recordId,
        campo: voce.campo,
        valore_precedente: voce.prima,
        valore_nuovo: voce.dopo,
      })),
    });
  }
}

// I permessi del volontario letti dal database a ogni richiesta (cap. 13.1): una revoca vale subito.
@Injectable()
export class FontePermessiPrisma extends FontePermessi {
  constructor(private readonly prisma: PrismaService) {
    super();
  }

  async haPermesso(utenteId: string, azione: AzioneVolontario): Promise<boolean> {
    const trovati = await this.prisma.permessoVolontario.count({
      where: { utente_id: utenteId, azione, utente: { stato: "attivo", ruoli: { some: { ruolo: "volontario" } } } },
    });
    return trovati > 0;
  }
}
