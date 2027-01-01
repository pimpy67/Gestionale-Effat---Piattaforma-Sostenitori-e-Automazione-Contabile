import { Injectable } from "@nestjs/common";
import { Prisma } from "@prisma/client";
import { PrismaService } from "../../../comune/database/prisma.service";
import type { Identita } from "../../../comune/sicurezza/identita";
import type { Voce } from "../dominio/carrello";
import { IN_VETRINA } from "./repository-vetrina";

const CON_VOCE = {
  richiesta: { include: IN_VETRINA },
  categoria: { select: { id: true, nome: true, in_vetrina: true } },
} satisfies Prisma.CarrelloInclude;
export type RigaCarrello = Prisma.CarrelloGetPayload<{ include: typeof CON_VOCE }>;
export type RigaPreferito = Prisma.PreferitoGetPayload<{ include: typeof CON_VOCE }>;

type RiferimentoVoce = { richiesta_id: string } | { categoria_id: string };

// Carrello e preferiti di una persona: ogni lettura e scrittura parte da chi è entrato (NFR-07).
@Injectable()
export class RepositoryCarrello {
  constructor(private readonly prisma: PrismaService) {}

  carrello(chi: Identita): Promise<RigaCarrello[]> {
    return this.prisma.carrello.findMany({ where: proprietario(chi), include: CON_VOCE, orderBy: { creato_il: "asc" } });
  }

  preferiti(chi: Identita): Promise<RigaPreferito[]> {
    return this.prisma.preferito.findMany({ where: proprietario(chi), include: CON_VOCE, orderBy: { creato_il: "desc" } });
  }

  richiesta(codice: string) {
    return this.prisma.richiesta.findFirst({ where: { codice, stato: { not: "bozza" } }, select: { id: true, stato: true, costo_centesimi: true } });
  }

  voceFissa(id: string) {
    return this.prisma.categoria.findFirst({ where: { id, tipo: "voce_fissa", in_vetrina: true }, select: { id: true, costo_listino_centesimi: true } });
  }

  // Rimettere la stessa voce ne aggiorna l'importo. Dal carrello in poi non è più tra i preferiti.
  async metti(chi: Identita, voce: RiferimentoVoce, importoCentesimi: number): Promise<void> {
    const di = proprietario(chi);
    await this.prisma.$transaction(async (tx) => {
      // Prima si aggiunge se manca: con due clic insieme il vincolo nel database ne tiene una sola.
      await tx.carrello.createMany({ data: [{ ...di, ...voce, importo_centesimi: importoCentesimi }], skipDuplicates: true });
      await tx.carrello.updateMany({ where: { ...di, ...voce }, data: { importo_centesimi: importoCentesimi } });
      await tx.preferito.deleteMany({ where: { ...di, ...voce } });
    });
  }

  async salva(chi: Identita, voce: RiferimentoVoce): Promise<void> {
    await this.prisma.preferito.createMany({ data: [{ ...proprietario(chi), ...voce }], skipDuplicates: true });
  }

  // Chi ha salvato queste richieste, tranne chi le ha sostenute. Solo account attivi e ospiti che possono ancora entrare.
  chiHaSalvato(richiesteId: string[], sostenitoreId: string, adesso: Date) {
    return this.prisma.preferito.findMany({
      where: {
        richiesta_id: { in: richiesteId },
        OR: [{ utente: { stato: "attivo", email_confermata_il: { not: null }, NOT: { sostenitore: { id: sostenitoreId } } } }, { ospite: { utente_id: null, email: { not: null }, scade_il: { gt: adesso } } }],
      },
      select: { utente: { select: { id: true, nome: true, email: true } }, ospite: { select: { id: true, email: true } }, richiesta: { select: { titolo: true } } },
      orderBy: { creato_il: "asc" },
    });
  }

  async togliDalCarrello(chi: Identita, voce: Voce): Promise<boolean> {
    return (await this.prisma.carrello.deleteMany({ where: { ...proprietario(chi), ...filtroVoce(voce) } })).count > 0;
  }

  async togliDaiPreferiti(chi: Identita, voce: Voce): Promise<boolean> {
    return (await this.prisma.preferito.deleteMany({ where: { ...proprietario(chi), ...filtroVoce(voce) } })).count > 0;
  }
}

const proprietario = (chi: Identita) => (chi.tipo === "ospite" ? { ospite_id: chi.id } : { utente_id: chi.id });
const filtroVoce = (voce: Voce) => ("codice" in voce ? { richiesta: { codice: voce.codice } } : { categoria_id: voce.categoriaId });
