import { Controller, Get, ServiceUnavailableException } from "@nestjs/common";
import { ApiOkResponse, ApiOperation, ApiServiceUnavailableResponse, ApiTags } from "@nestjs/swagger";
import { CodaLavori } from "../../comune/coda/coda-lavori";
import { PrismaService } from "../../comune/database/prisma.service";
import { Orologio } from "../../comune/orologio/orologio";
import { Pubblica } from "../../comune/sicurezza/decoratori";
import { RepositoryStatoServer } from "../server/repository-stato-server";
import { workerAttivo } from "../server/stato-server";

export class StatoLavori {
  stato: "ok";
}

export class StatoSalute {
  stato: "ok";
  database: "ok";
  coda: "ok";
}

// Controllo di salute pubblico, usato dal rilascio e dal monitoraggio (cap. 11.1, cap. 16).
@ApiTags("salute")
@Pubblica()
@Controller("salute")
export class SaluteController {
  constructor(
    private readonly prisma: PrismaService,
    private readonly coda: CodaLavori,
    private readonly server: RepositoryStatoServer,
    private readonly orologio: Orologio,
  ) {}

  @Get()
  @ApiOperation({ summary: "Controlla che API, database e coda dei lavori rispondano" })
  @ApiOkResponse({ type: StatoSalute })
  @ApiServiceUnavailableResponse({ description: "Database o coda non raggiungibili" })
  async controlla(): Promise<StatoSalute> {
    try {
      await this.prisma.$queryRaw`SELECT 1`;
    } catch {
      throw new ServiceUnavailableException("Il database non risponde.");
    }
    try {
      await this.coda.controlla();
    } catch {
      throw new ServiceUnavailableException("La coda dei lavori non risponde.");
    }
    return { stato: "ok", database: "ok", coda: "ok" };
  }

  // Separato dal precedente: con il worker fermo il sito funziona, e un rilascio non deve tornare indietro per questo.
  @Get("lavori")
  @ApiOperation({ summary: "Controlla che il worker sia attivo: email, promemoria e copie di sicurezza (cap. 16)" })
  @ApiOkResponse({ type: StatoLavori })
  @ApiServiceUnavailableResponse({ description: "Il worker non dà segni di vita da più di due ore" })
  async lavori(): Promise<StatoLavori> {
    if (!workerAttivo(await this.server.leggi(), this.orologio.adesso())) throw new ServiceUnavailableException("I lavori in background sono fermi.");
    return { stato: "ok" };
  }
}
