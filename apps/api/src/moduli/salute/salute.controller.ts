import { Controller, Get, ServiceUnavailableException } from "@nestjs/common";
import { ApiOkResponse, ApiOperation, ApiServiceUnavailableResponse, ApiTags } from "@nestjs/swagger";
import { CodaLavori } from "../../comune/coda/coda-lavori";
import { PrismaService } from "../../comune/database/prisma.service";
import { Pubblica } from "../../comune/sicurezza/decoratori";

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
}
