import { Injectable } from "@nestjs/common";
import { Ospite } from "@prisma/client";
import { PrismaService } from "../../../comune/database/prisma.service";

// Accesso ospite (FR-REG-05): email, presa visione dell'informativa e scadenza dei 7 giorni.
@Injectable()
export class RepositoryOspiti {
  constructor(private readonly prisma: PrismaService) {}

  trovaPerId(id: string): Promise<Ospite | null> {
    return this.prisma.ospite.findUnique({ where: { id } });
  }

  // L'ultimo ospite con questa email non ancora diventato utente: chi chiede un nuovo link ritrova il carrello.
  trovaUltimoNonRegistrato(email: string): Promise<Ospite | null> {
    return this.prisma.ospite.findFirst({ where: { email, utente_id: null }, orderBy: { creato_il: "desc" } });
  }

  crea(email: string, informativaVersione: string, adesso: Date, scadeIl: Date): Promise<Ospite> {
    return this.prisma.ospite.create({
      data: {
        email,
        informativa_versione: informativaVersione,
        informativa_letta_il: adesso,
        scade_il: scadeIl,
        consensi: { create: [{ tipo: "informativa_privacy", informativa_versione: informativaVersione, dato_il: adesso }] },
      },
    });
  }

  // Accesso scaduto: se ne chiede un altro (FR-REG-05), con la presa visione rinnovata.
  rinnova(id: string, informativaVersione: string, adesso: Date, scadeIl: Date): Promise<Ospite> {
    return this.prisma.ospite.update({
      where: { id },
      data: {
        informativa_versione: informativaVersione,
        informativa_letta_il: adesso,
        scade_il: scadeIl,
        consensi: { create: [{ tipo: "informativa_privacy", informativa_versione: informativaVersione, dato_il: adesso }] },
      },
    });
  }
}
