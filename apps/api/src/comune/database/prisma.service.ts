import { Injectable, OnModuleDestroy, OnModuleInit } from "@nestjs/common";
import { PrismaClient } from "@prisma/client";

// Solo i repository del livello di accesso ai dati usano questo servizio (cap. 10.3, 12.6).
@Injectable()
export class PrismaService extends PrismaClient implements OnModuleInit, OnModuleDestroy {
  // Una transazione aspetta una connessione fino a 10 secondi, come le letture (2 non bastano quando se ne aprono
  // diverse insieme): meglio una risposta lenta che un errore.
  // Poi ha 20 secondi per finire: con i 5 predefiniti, a server carico, i pagamenti venivano annullati.
  constructor() {
    super({ transactionOptions: { maxWait: 10_000, timeout: 20_000 } });
  }

  async onModuleInit(): Promise<void> {
    await this.$connect();
  }

  async onModuleDestroy(): Promise<void> {
    await this.$disconnect();
  }
}
