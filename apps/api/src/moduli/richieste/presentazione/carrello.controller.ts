import { Body, Controller, Delete, Get, HttpCode, Param, Post } from "@nestjs/common";
import { ApiBearerAuth, ApiConflictResponse, ApiNoContentResponse, ApiNotFoundResponse, ApiOkResponse, ApiOperation, ApiProperty, ApiPropertyOptional, ApiTags } from "@nestjs/swagger";
import { IsInt, IsOptional, IsString, Max, MaxLength, Min } from "class-validator";
import { IdentitaCorrente, Ruoli } from "../../../comune/sicurezza/decoratori";
import type { Identita } from "../../../comune/sicurezza/identita";
import { ServizioCarrello } from "../applicazione/servizio-carrello";
import type { RigaCarrello, RigaPreferito } from "../dati/repository-carrello";
import { CategoriaBreveRisposta } from "./dto";
import { vetrinaRisposta } from "./vetrina.controller";

const IMPORTO = { message: "Scrivi un importo in euro maggiore di zero." };

export class VoceDto {
  @ApiProperty({ example: "RIC-0042", description: "Il codice della richiesta, oppure l'id della voce fissa" })
  @IsString({ message: "La voce non è valida." })
  @MaxLength(40, { message: "La voce non è valida." })
  voce!: string;
}

export class VoceCarrelloDto extends VoceDto {
  @ApiPropertyOptional({ example: 3000, description: "Solo per le voci fisse, in centesimi: \"quanti\" × listino, o importo libero. Il costo di una richiesta lo mette il server" })
  @IsOptional()
  @IsInt(IMPORTO)
  @Min(1, IMPORTO)
  @Max(100_000_000, { message: "L'importo è troppo alto." })
  importoCentesimi?: number;
}

export class RichiestaSceltaRisposta {
  @ApiProperty({ type: String, example: "RIC-0042" }) codice!: string;
  @ApiProperty({ type: Boolean }) sostenuta!: boolean;
  @ApiProperty({ type: String, nullable: true }) nome!: string | null;
  @ApiProperty({ type: Number, nullable: true }) eta!: number | null;
  @ApiProperty({ type: String, nullable: true, description: "null senza il consenso alla pubblicazione (FR-CON-01)" }) titolo!: string | null;
}

export class VoceSceltaRisposta {
  @ApiProperty({ type: String, description: "Il codice della richiesta o l'id della voce fissa: serve per toglierla" }) voce!: string;
  @ApiProperty({ type: Boolean, description: "false se la richiesta è già sostenuta o chiusa, o la voce non è più in vetrina" }) disponibile!: boolean;
  @ApiProperty({ type: CategoriaBreveRisposta }) categoria!: CategoriaBreveRisposta;
  @ApiProperty({ type: RichiestaSceltaRisposta, nullable: true, description: "null per una voce fissa" }) richiesta!: RichiestaSceltaRisposta | null;
  @ApiProperty({ type: Number, nullable: true, description: "null per una voce fissa nei preferiti: l'importo si sceglie nel carrello" }) importoCentesimi!: number | null;
}

export class CarrelloRisposta {
  @ApiProperty({ type: [VoceSceltaRisposta] }) voci!: VoceSceltaRisposta[];
  @ApiProperty({ type: Number, description: "Solo le voci ancora disponibili" }) totaleCentesimi!: number;
}

// Carrello e preferiti di chi è entrato, ospiti compresi (SOS-03, FR-SOS-02). Il solo volontario non li usa (cap. 13.2).
@ApiTags("carrello")
@ApiBearerAuth()
@Ruoli("ospite", "simpatizzante", "sostenitore", "socio", "amministratore")
@Controller("me")
export class CarrelloController {
  constructor(private readonly servizio: ServizioCarrello) {}

  @Get("carrello")
  @ApiOperation({ summary: "Il mio carrello. Non prenota le richieste (FR-CAR-01)" })
  @ApiOkResponse({ type: CarrelloRisposta })
  async carrello(@IdentitaCorrente() chi: Identita): Promise<CarrelloRisposta> {
    const adesso = new Date();
    const voci = (await this.servizio.carrello(chi)).map((r) => voceRisposta(r, r.importo_centesimi, adesso));
    return { voci, totaleCentesimi: voci.reduce((somma, v) => somma + (v.disponibile ? (v.importoCentesimi ?? 0) : 0), 0) };
  }

  @Post("carrello")
  @HttpCode(204)
  @ApiOperation({ summary: "Mette una voce nel carrello; se c'è già ne aggiorna l'importo" })
  @ApiNoContentResponse()
  @ApiNotFoundResponse({ description: "La richiesta o la voce fissa non è nella vetrina" })
  @ApiConflictResponse({ description: "Richiesta già sostenuta o non più disponibile" })
  metti(@IdentitaCorrente() chi: Identita, @Body() { voce, importoCentesimi }: VoceCarrelloDto): Promise<void> {
    return this.servizio.metti(chi, voce, importoCentesimi);
  }

  @Delete("carrello/:voce")
  @HttpCode(204)
  @ApiOperation({ summary: "Toglie una voce dal carrello" })
  @ApiNoContentResponse()
  @ApiNotFoundResponse()
  togli(@IdentitaCorrente() chi: Identita, @Param("voce") voce: string): Promise<void> {
    return this.servizio.togliDalCarrello(chi, voce);
  }

  @Get("preferiti")
  @ApiOperation({ summary: "I miei preferiti, i più recenti per primi" })
  @ApiOkResponse({ type: [VoceSceltaRisposta] })
  async preferiti(@IdentitaCorrente() chi: Identita): Promise<VoceSceltaRisposta[]> {
    const adesso = new Date();
    return (await this.servizio.preferiti(chi)).map((r) => voceRisposta(r, null, adesso));
  }

  @Post("preferiti")
  @HttpCode(204)
  @ApiOperation({ summary: "Salva una voce nei preferiti" })
  @ApiNoContentResponse()
  @ApiNotFoundResponse()
  salva(@IdentitaCorrente() chi: Identita, @Body() { voce }: VoceDto): Promise<void> {
    return this.servizio.salva(chi, voce);
  }

  @Delete("preferiti/:voce")
  @HttpCode(204)
  @ApiOperation({ summary: "Toglie una voce dai preferiti" })
  @ApiNoContentResponse()
  @ApiNotFoundResponse()
  dimentica(@IdentitaCorrente() chi: Identita, @Param("voce") voce: string): Promise<void> {
    return this.servizio.togliDaiPreferiti(chi, voce);
  }
}

function voceRisposta(riga: RigaCarrello | RigaPreferito, importoCentesimi: number | null, adesso: Date): VoceSceltaRisposta {
  if (riga.richiesta) {
    const { codice, sostenuta, nome, eta, titolo, categoria, costoCentesimi } = vetrinaRisposta(riga.richiesta, adesso);
    // Il costo è quello di oggi: l'amministratore può averlo corretto dopo.
    return { voce: codice, disponibile: riga.richiesta.stato === "aperta", categoria, richiesta: { codice, sostenuta, nome, eta, titolo }, importoCentesimi: costoCentesimi };
  }
  const { id, nome, in_vetrina } = riga.categoria!;
  return { voce: id, disponibile: in_vetrina, categoria: { id, nome }, richiesta: null, importoCentesimi };
}
