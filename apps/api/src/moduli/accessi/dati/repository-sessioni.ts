import { Injectable } from "@nestjs/common";
import { Prisma, ScopoToken, Sessione, TokenMonouso } from "@prisma/client";
import { PrismaService } from "../../../comune/database/prisma.service";

export type Titolare = { utenteId: string } | { ospiteId: string };

function colonne(titolare: Titolare) {
  return "utenteId" in titolare ? { utente_id: titolare.utenteId, ospite_id: null } : { utente_id: null, ospite_id: titolare.ospiteId };
}

async function carrelloNeiPreferiti(tx: Prisma.TransactionClient, di: { utente_id: string } | { ospite_id: string }): Promise<void> {
  const voci = await tx.carrello.findMany({ where: di, select: { id: true, richiesta_id: true, categoria_id: true } });
  await tx.preferito.createMany({ data: voci.map(({ richiesta_id, categoria_id }) => ({ ...di, richiesta_id, categoria_id })), skipDuplicates: true });
  await tx.carrello.deleteMany({ where: { id: { in: voci.map((v) => v.id) } } });
}

// Sessioni (token di rinnovo) e link monouso: del token si salva solo l'impronta (cap. 12.1, 13.1).
@Injectable()
export class RepositorySessioni {
  constructor(private readonly prisma: PrismaService) {}

  async crea(titolare: Titolare, hashToken: string, famiglia: string, scadeIl: Date): Promise<void> {
    await this.prisma.sessione.create({ data: { ...colonne(titolare), hash_token: hashToken, famiglia, scade_il: scadeIl } });
  }

  trovaPerImpronta(hashToken: string): Promise<Sessione | null> {
    return this.prisma.sessione.findUnique({ where: { hash_token: hashToken } });
  }

  // Segna il token come usato solo se nessun'altra richiesta l'ha già fatto: così due rinnovi
  // simultanei con lo stesso token non creano due sessioni.
  async consuma(id: string, adesso: Date): Promise<boolean> {
    const { count } = await this.prisma.sessione.updateMany({ where: { id, usato_il: null, revocato_il: null }, data: { usato_il: adesso } });
    return count === 1;
  }

  async revocaFamiglia(famiglia: string, adesso: Date): Promise<void> {
    await this.prisma.sessione.updateMany({ where: { famiglia, revocato_il: null }, data: { revocato_il: adesso } });
  }

  // L'uscita: il contenuto del carrello passa nei preferiti (SOS-03 AC-06). Un'uscita già fatta non sposta niente.
  async chiudi({ famiglia, utente_id, ospite_id }: Sessione, adesso: Date): Promise<void> {
    await this.prisma.$transaction(async (tx) => {
      const { count } = await tx.sessione.updateMany({ where: { famiglia, revocato_il: null }, data: { revocato_il: adesso } });
      if (count === 0) return;
      await carrelloNeiPreferiti(tx, utente_id ? { utente_id } : { ospite_id: ospite_id! });
    });
  }

  // Chi rientra dopo che la sessione è scaduta trova il carrello nei preferiti, come se fosse uscito (SOS-03 AC-06).
  // Resta nel carrello se è ancora dentro da un altro dispositivo, o se entra per la prima volta: arriva dall'accesso ospite (SOS-01 AC-08).
  async riponiCarrello(titolare: Titolare, adesso: Date): Promise<void> {
    const di = "utenteId" in titolare ? { utente_id: titolare.utenteId } : { ospite_id: titolare.ospiteId };
    await this.prisma.$transaction(async (tx) => {
      if ((await tx.sessione.count({ where: di })) === 0) return;
      if ((await tx.sessione.count({ where: { ...di, revocato_il: null, scade_il: { gt: adesso } } })) > 0) return;
      await carrelloNeiPreferiti(tx, di);
    });
  }

  async revocaTutte(titolare: Titolare, adesso: Date): Promise<void> {
    const where = "utenteId" in titolare ? { utente_id: titolare.utenteId } : { ospite_id: titolare.ospiteId };
    await this.prisma.sessione.updateMany({ where: { ...where, revocato_il: null }, data: { revocato_il: adesso } });
  }
}

@Injectable()
export class RepositoryTokenMonouso {
  constructor(private readonly prisma: PrismaService) {}

  // Un nuovo link annulla quelli dello stesso scopo ancora validi: vale solo l'ultimo ricevuto.
  async crea(titolare: Titolare, scopo: ScopoToken, hashToken: string, scadeIl: Date, adesso: Date, nuovaEmail?: string): Promise<void> {
    const dove = "utenteId" in titolare ? { utente_id: titolare.utenteId } : { ospite_id: titolare.ospiteId };
    await this.prisma.$transaction([
      this.prisma.tokenMonouso.updateMany({ where: { ...dove, scopo, usato_il: null }, data: { usato_il: adesso } }),
      this.prisma.tokenMonouso.create({
        data: { ...colonne(titolare), scopo, hash_token: hashToken, scade_il: scadeIl, nuova_email: nuovaEmail ?? null },
      }),
    ]);
  }

  // Consuma il link solo se esiste, ha lo scopo giusto, non è scaduto e non è già stato usato.
  async consuma(hashToken: string, scopo: ScopoToken, adesso: Date): Promise<TokenMonouso | null> {
    const { count } = await this.prisma.tokenMonouso.updateMany({
      where: { hash_token: hashToken, scopo, usato_il: null, scade_il: { gt: adesso } },
      data: { usato_il: adesso },
    });
    if (count !== 1) return null;
    return this.prisma.tokenMonouso.findUnique({ where: { hash_token: hashToken } });
  }
}
