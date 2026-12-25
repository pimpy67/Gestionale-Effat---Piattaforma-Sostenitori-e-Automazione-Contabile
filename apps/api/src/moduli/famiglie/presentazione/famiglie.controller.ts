import { Body, Controller, Get, NotFoundException, Param, ParseUUIDPipe, Post } from "@nestjs/common";
import { ApiBearerAuth, ApiOperation, ApiTags } from "@nestjs/swagger";
import { IdentitaCorrente, Ruoli } from "../../../comune/sicurezza/decoratori";
import type { Identita } from "../../../comune/sicurezza/identita";
import { ServizioFamiglie } from "../applicazione/servizio-famiglie";
import { CreaBambinoDto, CreaFamigliaDto, RegistraModuloDto, RevocaDto } from "./dto";

const ID = new ParseUUIDPipe({ exceptionFactory: () => new NotFoundException("Non trovato.") });

// Famiglie, bambini e consensi sono dati sensibili: solo l'amministratore (FR-RUO-02).
@ApiTags("famiglie")
@ApiBearerAuth()
@Ruoli("amministratore")
@Controller("famiglie")
export class FamiglieController {
  constructor(private readonly famiglie: ServizioFamiglie) {}

  @Get()
  @ApiOperation({ summary: "Elenco delle famiglie con il consenso effettivo" })
  elenco() {
    return this.famiglie.elenco();
  }

  @Post()
  @ApiOperation({ summary: "Nuova famiglia; riceve il codice FAM-… (FR-COD-01)" })
  crea(@IdentitaCorrente() autore: Identita, @Body() dati: CreaFamigliaDto) {
    return this.famiglie.crea(dati, autore.id);
  }

  @Get(":id")
  @ApiOperation({ summary: "Scheda della famiglia: bambini e consensi effettivi" })
  dettaglio(@Param("id", ID) id: string) {
    return this.famiglie.dettaglio(id);
  }

  @Post(":id/bambini")
  @ApiOperation({ summary: "Aggiunge un bambino alla famiglia (ancora senza codice BAM)" })
  aggiungiBambino(@IdentitaCorrente() autore: Identita, @Param("id", ID) id: string, @Body() dati: CreaBambinoDto) {
    return this.famiglie.aggiungiBambino(
      id,
      {
        ...dati,
        dataNascita: new Date(dati.dataNascita),
      },
      autore.id,
    );
  }

  @Post("bambini/:bambinoId/conferma")
  @ApiOperation({ summary: "Conferma la scheda del bambino e assegna il codice BAM (FR-COD-01)" })
  confermaBambino(@IdentitaCorrente() autore: Identita, @Param("bambinoId", ID) bambinoId: string) {
    return this.famiglie.confermaBambino(bambinoId, autore.id);
  }

  @Post(":id/moduli-consenso")
  @ApiOperation({ summary: "Registra il modulo firmato con le quattro caselle (FR-CON-01)" })
  registraModulo(@IdentitaCorrente() autore: Identita, @Param("id", ID) id: string, @Body() dati: RegistraModuloDto) {
    return this.famiglie.registraModulo(
      id,
      {
        firmatoIl: new Date(dati.firmatoIl),
        raccoltoDa: dati.raccoltoDa,
        percorsoFile: dati.percorsoFile,
        scopi: dati.scopi,
      },
      autore.id,
    );
  }

  @Post(":id/revoche")
  @ApiOperation({ summary: "La famiglia revoca uno scopo: effetto immediato (FR-CON-01)" })
  revoca(@IdentitaCorrente() autore: Identita, @Param("id", ID) id: string, @Body() dati: RevocaDto) {
    return this.famiglie.revoca(id, dati.scopo, new Date(), autore.id);
  }
}
