import { Injectable, Logger } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import { CodaLavori } from "../../comune/coda/coda-lavori";
import { AvvisoTecnico } from "../server/avviso-tecnico";
import { ArchivioCopie, CopiaNonRiuscita } from "./archivio-copie";

const OGNI_NOTTE = "30 1 * * *"; // ora italiana: finisce, anche al secondo tentativo, prima della pulizia delle 3:30
const UN_ORA = 60 * 60;

// La copia di ogni notte (NFR-04, cap. 13.3): se non riesce si riprova dopo un'ora, poi si avvisano amministratori e sviluppatore.
@Injectable()
export class CopiaNotturna {
  private readonly logger = new Logger("Copie");

  constructor(
    private readonly coda: CodaLavori,
    private readonly archivio: ArchivioCopie,
    private readonly avviso: AvvisoTecnico,
    private readonly config: ConfigService,
  ) {}

  async avvia(): Promise<void> {
    if (!this.archivio.attivo()) {
      if (this.config.get("NODE_ENV") === "production") this.logger.warn("Copie di sicurezza spente: manca COPIE_DESTINAZIONE.");
      return;
    }
    await this.coda.pianifica("copia-notturna", OGNI_NOTTE, (ultimo) => this.esegui(ultimo), { durataMassima: 2 * UN_ORA, tentativi: 1, attesa: UN_ORA });
  }

  async esegui(ultimoTentativo: boolean): Promise<void> {
    try {
      await this.archivio.copia();
      this.logger.log("Copia di sicurezza riuscita.");
    } catch (errore) {
      this.logger.error(`Copia di sicurezza: ${(errore as Error).message} ${(errore as Error).cause ?? ""}`);
      if (!ultimoTentativo) throw errore; // la coda riprova fra un'ora
      const motivo = errore instanceof CopiaNonRiuscita ? errore.message : "Errore imprevisto: i dettagli sono nel log del worker.";
      await this.avviso.manda("copia-non-riuscita", { motivo });
    }
  }
}
