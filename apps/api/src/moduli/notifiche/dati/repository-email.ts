import { Injectable } from "@nestjs/common";
import { PrismaService } from "../../../comune/database/prisma.service";
import type { EmailDaInviare } from "../applicazione/invio-email";

// Registro delle email inviate (cap. 12.1): destinatario, modello, stato e tentativi. Il testo non si salva.
@Injectable()
export class RepositoryEmail {
  constructor(private readonly prisma: PrismaService) {}

  async registra(email: EmailDaInviare): Promise<string> {
    const { destinatario } = email;
    const riga = await this.prisma.emailInviata.create({
      data: {
        indirizzo: email.indirizzo,
        modello: email.modello,
        utente_id: "utenteId" in destinatario ? destinatario.utenteId : null,
        sostenitore_id: "sostenitoreId" in destinatario ? destinatario.sostenitoreId : null,
        ospite_id: "ospiteId" in destinatario ? destinatario.ospiteId : null,
      },
      select: { id: true },
    });
    return riga.id;
  }

  async segnaInviata(id: string): Promise<void> {
    await this.prisma.emailInviata.update({ where: { id }, data: { stato: "inviata", inviata_il: new Date(), tentativi: { increment: 1 } } });
  }

  async segnaErrore(id: string): Promise<void> {
    await this.prisma.emailInviata.update({ where: { id }, data: { stato: "errore", tentativi: { increment: 1 } } });
  }
}
