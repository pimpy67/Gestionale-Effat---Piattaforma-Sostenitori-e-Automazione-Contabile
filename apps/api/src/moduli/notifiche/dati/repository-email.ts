import { Injectable } from "@nestjs/common";
import { CodaLavori } from "../../../comune/coda/coda-lavori";
import { PrismaService } from "../../../comune/database/prisma.service";
import type { EmailDaInviare } from "../applicazione/invio-email";

export const CODA_EMAIL = "email";

// Il lavoro in coda: "cifrata" contiene l'email intera, link monouso compresi.
export interface EmailInCoda {
  id: string; // riga di email_inviata
  tentativo: number;
  cifrata: string;
}

// Registro delle email inviate (cap. 12.1): destinatario, modello, stato e tentativi. Il testo non si salva
// nel registro: sta solo in coda, cifrato, e si cancella dopo la consegna.
// Registro e coda cambiano sempre nella stessa transazione, così non si contraddicono (cap. 14.2).
@Injectable()
export class RepositoryEmail {
  constructor(
    private readonly prisma: PrismaService,
    private readonly coda: CodaLavori,
  ) {}

  async registraInCoda(email: EmailDaInviare, cifrata: string): Promise<void> {
    const { destinatario } = email;
    await this.prisma.$transaction(async (tx) => {
      const { id } = await tx.emailInviata.create({
        data: {
          indirizzo: email.indirizzo,
          modello: email.modello,
          utente_id: "utenteId" in destinatario ? destinatario.utenteId : null,
          sostenitore_id: "sostenitoreId" in destinatario ? destinatario.sostenitoreId : null,
          ospite_id: "ospiteId" in destinatario ? destinatario.ospiteId : null,
        },
        select: { id: true },
      });
      await this.coda.accoda(tx, CODA_EMAIL, { id, tentativo: 1, cifrata } satisfies EmailInCoda);
    });
  }

  async daConsegnare(id: string): Promise<boolean> {
    return (await this.prisma.emailInviata.count({ where: { id, stato: "in_coda" } })) > 0;
  }

  async segnaInviata(id: string): Promise<void> {
    await this.prisma.emailInviata.update({ where: { id }, data: { stato: "inviata", inviata_il: new Date(), tentativi: { increment: 1 } } });
  }

  async rimettiInCoda(lavoro: EmailInCoda, traSecondi: number): Promise<void> {
    await this.prisma.$transaction(async (tx) => {
      await tx.emailInviata.update({ where: { id: lavoro.id }, data: { tentativi: { increment: 1 } } });
      await this.coda.accoda(tx, CODA_EMAIL, lavoro, traSecondi);
    });
  }

  // Ultimo tentativo fallito: l'amministratore trova la segnalazione, senza dati personali nella descrizione.
  async segnaErrore(id: string, tentativi: number): Promise<void> {
    await this.prisma.$transaction(async (tx) => {
      const { modello } = await tx.emailInviata.update({ where: { id }, data: { stato: "errore", tentativi: { increment: 1 } } });
      await tx.segnalazione.create({
        data: {
          tipo: "email_non_consegnata",
          descrizione: `Email "${modello}" non consegnata dopo ${tentativi} tentativi.`,
          tabella: "email_inviata",
          record_id: id,
        },
      });
    });
  }
}
