import { Injectable } from "@nestjs/common";
import type { LinkVetrina, Ospite, Prisma } from "@prisma/client";
import { PrismaService } from "../../../comune/database/prisma.service";

// Il link diretto alla vetrina (FR-REG-08): ne vale uno solo alla volta.
@Injectable()
export class RepositoryLinkVetrina {
  constructor(private readonly prisma: PrismaService) {}

  attivo(adesso: Date): Promise<LinkVetrina | null> {
    return this.prisma.linkVetrina.findFirst({ where: { scade_il: { gt: adesso } }, orderBy: { creato_il: "desc" } });
  }

  // Il link nuovo spegne quello di prima.
  crea(hashToken: string, scadeIl: Date, autoreId: string, adesso: Date): Promise<LinkVetrina> {
    return this.prisma.$transaction(async (tx) => {
      await spegni(tx, adesso);
      return tx.linkVetrina.create({ data: { hash_token: hashToken, scade_il: scadeIl, creato_da_id: autoreId } });
    });
  }

  spegni(adesso: Date): Promise<void> {
    return this.prisma.$transaction((tx) => spegni(tx, adesso));
  }

  // Ogni apertura è un ospite a sé, con il suo carrello. La riga del link resta bloccata:
  // chi entra mentre l'amministratore lo spegne non deve restare dentro.
  entra(hashToken: string, adesso: Date): Promise<Ospite | null> {
    return this.prisma.$transaction(async (tx) => {
      await tx.$queryRaw`SELECT 1 FROM "link_vetrina" WHERE "hash_token" = ${hashToken} FOR UPDATE`;
      const link = await tx.linkVetrina.findFirst({ where: { hash_token: hashToken, scade_il: { gt: adesso } } });
      return link && tx.ospite.create({ data: { link_vetrina_id: link.id, scade_il: link.scade_il } });
    });
  }
}

// Chi è dentro esce al primo rinnovo della sessione, entro 15 minuti (cap. 13.1).
async function spegni(tx: Prisma.TransactionClient, adesso: Date): Promise<void> {
  const ancoraValido = { scade_il: { gt: adesso } };
  await tx.linkVetrina.updateMany({ where: ancoraValido, data: { scade_il: adesso } });
  await tx.ospite.updateMany({ where: { ...ancoraValido, link_vetrina_id: { not: null } }, data: { scade_il: adesso } });
}
