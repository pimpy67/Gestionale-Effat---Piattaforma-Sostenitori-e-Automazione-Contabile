import { readFile, statfs } from "node:fs/promises";
import os from "node:os";
import { Injectable, Logger } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import { CodaLavori } from "../../comune/coda/coda-lavori";
import { Orologio } from "../../comune/orologio/orologio";
import { AvvisoTecnico } from "./avviso-tecnico";
import { RepositoryStatoServer } from "./repository-stato-server";
import { aggiorna, type Misura } from "./stato-server";

// Ogni ora il worker misura disco e memoria del server (cap. 15). La misura è anche il segno che il worker è vivo:
// se manca, GET /salute/lavori risponde 503 e il monitoraggio esterno avvisa.
@Injectable()
export class ControlloServer {
  private readonly logger = new Logger("Server");

  constructor(
    private readonly coda: CodaLavori,
    private readonly repository: RepositoryStatoServer,
    private readonly avviso: AvvisoTecnico,
    private readonly orologio: Orologio,
    private readonly config: ConfigService,
  ) {}

  async avvia(): Promise<void> {
    await this.coda.pianifica("controllo-server", "0 * * * *", () => this.controlla());
    // Subito una misura: dopo un riavvio non si aspetta l'ora successiva.
    await this.controlla().catch((errore: Error) => this.logger.error(`Prima misura non riuscita: ${errore.message}`));
  }

  async controlla(): Promise<void> {
    const misura = await this.misura();
    const { stato, daAvvisare } = aggiorna(await this.repository.leggi(), misura, this.orologio.adesso());
    this.logger.log(`Disco ${misura.disco}%, memoria ${misura.memoria}%.`);
    for (const risorsa of daAvvisare) {
      await this.avviso.manda("server-quasi-pieno", { risorsa: risorsa === "disco" ? "Il disco" : "La memoria", percento: String(misura[risorsa]) });
    }
    await this.repository.salva(stato); // dopo l'avviso: se l'email non parte, si riprova
  }

  // Dentro il container disco e memoria sono quelli di tutto il server.
  protected async misura(): Promise<Misura> {
    const disco = await statfs(this.config.get<string>("CARTELLA_FILE") ?? os.tmpdir());
    const occupati = disco.blocks - disco.bfree;
    return { disco: Math.ceil((100 * occupati) / (occupati + disco.bavail)), memoria: await memoriaOccupata() };
  }
}

// Su Linux conta la memoria "disponibile": quella usata come cache si libera da sola.
async function memoriaOccupata(): Promise<number> {
  const testo = await readFile("/proc/meminfo", "utf8").catch(() => "");
  const kb = (nome: string) => Number(testo.match(new RegExp(`^${nome}:\\s+(\\d+)`, "m"))?.[1]);
  const libera = kb("MemAvailable") / kb("MemTotal") || os.freemem() / os.totalmem();
  return Math.round(100 * (1 - libera));
}
