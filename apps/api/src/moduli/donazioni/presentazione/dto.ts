import { ApiProperty, ApiPropertyOptional } from "@nestjs/swagger";
import { Type } from "class-transformer";
import { ArrayMaxSize, ArrayMinSize, IsArray, IsBoolean, IsIn, IsInt, IsISO8601, IsOptional, IsString, IsUUID, Length, Matches, Max, MaxLength, Min, ValidateNested } from "class-validator";
import { ElencoPeriodoDto } from "../../../comune/elenchi/periodo-dto";
import type { DonazioneCompleta, DonazioneConSostenitore } from "../dati/repository-donazioni";
import { decadeIl } from "../dominio/impegni";
import { idFoto } from "../../catalogo/dominio/vetrina-categoria";
import { nomeQuota } from "../applicazione/voci";

const IMPORTO = { message: "Scrivi un importo in euro maggiore di zero." };
export const STATI = ["impegno", "dichiarata", "confermata", "annullata"] as const;

export const METODI = ["carta", "bonifico"] as const;

export class VoceCheckoutDto {
  @ApiProperty({ example: "RIC-0042", description: "Il codice della richiesta, oppure l'id della voce fissa" })
  @IsString()
  @MaxLength(40)
  voce!: string;

  @ApiPropertyOptional({ description: "Solo per le voci fisse, in centesimi" })
  @IsOptional()
  @IsInt(IMPORTO)
  @Min(1, IMPORTO)
  @Max(100_000_000, { message: "L'importo è troppo alto." })
  importoCentesimi?: number;
}

export class CheckoutDto {
  @ApiProperty({ type: [VoceCheckoutDto] })
  @IsArray()
  @ArrayMinSize(1, { message: "Il carrello è vuoto." })
  @ArrayMaxSize(50, { message: "Troppe voci in una sola donazione." })
  @ValidateNested({ each: true })
  @Type(() => VoceCheckoutDto)
  voci!: VoceCheckoutDto[];

  @ApiProperty({ enum: METODI, description: "carta comprende Satispay: si sceglie nella pagina di Stripe" })
  @IsIn(METODI, { message: "Scegli carta o bonifico." })
  metodo!: (typeof METODI)[number];

  @ApiProperty({ description: "Ha letto e accettato \"Come funziona la tua donazione\" (SOS-05 AC-07)" })
  @IsBoolean()
  regolaAccettata!: boolean;
}

export class PagamentoDto {
  @ApiProperty({ example: 18000, description: "Quello che è arrivato, in centesimi" })
  @Type(() => Number)
  @IsInt(IMPORTO)
  @Min(1, IMPORTO)
  @Max(100_000_000, { message: "L'importo è troppo alto." })
  importoCentesimi!: number;

  @ApiProperty({ example: "2027-01-10" })
  @Matches(/^\d{4}-\d{2}-\d{2}$/, { message: "Scrivi la data del bonifico." })
  @IsISO8601({ strict: true }, { message: "Scrivi la data del bonifico." })
  data!: string;
}

export class AnnullamentoDto {
  @ApiProperty({ example: "La quietanza non corrisponde a un bonifico reale" })
  @IsString()
  @Matches(/\S/, { message: "Scrivi il motivo." })
  @Length(1, 500, { message: "Scrivi il motivo, al massimo 500 caratteri." })
  motivo!: string;
}

export class ElencoDonazioniDto extends ElencoPeriodoDto {
  @ApiPropertyOptional({ enum: STATI })
  @IsOptional()
  @IsIn(STATI)
  stato?: (typeof STATI)[number];

  @ApiPropertyOptional()
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(2000)
  @Max(2100)
  anno?: number;
}

export class ElencoDonazioniAmministratoreDto extends ElencoDonazioniDto {
  @ApiPropertyOptional({ description: "Solo le donazioni con almeno una voce di questo tipo di aiuto" })
  @IsOptional()
  @IsUUID(undefined, { message: "La categoria non è valida." })
  categoriaId?: string;
}

export class AventeDirittoDto {
  @ApiProperty() @IsString() @Matches(/\S/, { message: "Scrivi il nome." }) @MaxLength(100) nome!: string;
  @ApiProperty() @IsString() @Matches(/\S/, { message: "Scrivi il cognome." }) @MaxLength(100) cognome!: string;
  @ApiProperty() @IsString() @MaxLength(30) codiceFiscale!: string;
}

export class DatiFiscaliDto {
  @ApiPropertyOptional() @IsOptional() @IsString() @MaxLength(30) codiceFiscale?: string;

  @ApiPropertyOptional({ type: String, nullable: true })
  @IsOptional()
  @Matches(/^$|^\+?[0-9 ./-]{6,25}$/, { message: "Il numero di telefono non è valido." })
  telefono?: string | null;

  @ApiPropertyOptional({ type: AventeDirittoDto, nullable: true, description: "null = la detrazione spetta a chi dona" })
  @IsOptional()
  @ValidateNested()
  @Type(() => AventeDirittoDto)
  aventeDiritto?: AventeDirittoDto | null;

  @ApiPropertyOptional() @IsOptional() @IsBoolean() opposizioneAgenziaEntrate?: boolean;
}

export class DatiFiscaliRisposta {
  @ApiProperty({ type: String, nullable: true }) codiceFiscale!: string | null;
  @ApiProperty({ type: String, nullable: true }) telefono!: string | null;
  @ApiProperty({ type: AventeDirittoDto, nullable: true }) aventeDiritto!: AventeDirittoDto | null;
  @ApiProperty() opposizioneAgenziaEntrate!: boolean;
}

export class MetodiRisposta {
  @ApiProperty() carta!: boolean;
  @ApiProperty() bonifico!: boolean;
}

export class ContoRisposta {
  @ApiProperty() iban!: string;
  @ApiProperty() intestatario!: string;
}

// Il tipo di aiuto e la sua foto, mai il beneficiario: la cartolina va a una terza persona (FR-CAT-03).
export class CartolinaRisposta {
  @ApiProperty() categoria!: string;
  @ApiProperty() fotoId!: string;
}

export class QuotaRisposta {
  @ApiProperty() nome!: string;
  @ApiProperty() importoCentesimi!: number;
  @ApiProperty({ type: String, nullable: true, description: "pagato, in_corso, realizzato, rendicontato; in_attesa_di_consegna per una voce fissa; null per le altre" }) statoAiuto!: string | null;
  @ApiProperty({ type: CartolinaRisposta, nullable: true, description: "Per regalare l'aiuto (FR-CAT-03); null prima del pagamento o senza foto" }) cartolina!: CartolinaRisposta | null;
}

export class CreditoBreveRisposta {
  @ApiProperty() id!: string;
  @ApiProperty() categoria!: string;
  @ApiProperty() importoCentesimi!: number;
  @ApiProperty({ enum: ["attivo", "usato", "scaduto"] }) stato!: string;
  @ApiProperty() scadeIl!: string;
}

export class DonazioneRisposta {
  @ApiProperty() id!: string;
  @ApiProperty() importoCentesimi!: number;
  @ApiProperty() metodo!: string;
  @ApiProperty({ enum: STATI }) stato!: string;
  @ApiProperty({ description: "La data del bonifico; per un impegno, quando è stato preso" }) data!: string;
  @ApiProperty({ type: String, nullable: true }) causale!: string | null;
  @ApiProperty({ type: String, nullable: true, description: "Solo per un impegno: entro quando caricare la quietanza" }) decadeIl!: string | null;
  @ApiProperty({ type: String, nullable: true }) motivoAnnullamento!: string | null;
  @ApiProperty() conQuietanza!: boolean;
  @ApiProperty({ type: [QuotaRisposta] }) quote!: QuotaRisposta[];
  @ApiProperty({ type: [CreditoBreveRisposta], description: "Uno per ogni richiesta già sostenuta da altri (FR-CAR-02)" }) crediti!: CreditoBreveRisposta[];
}

export class ImpegnoRisposta extends DonazioneRisposta {
  @ApiProperty({ type: ContoRisposta, nullable: true, description: "Dove fare il bonifico" }) conto!: ContoRisposta | null;
}

export class PaginaPagamentoRisposta {
  @ApiProperty({ description: "La pagina sicura di Stripe" }) urlPagamento!: string;
}

export class VerificaPagamentoRisposta {
  @ApiProperty({ type: String, nullable: true, description: "null se il pagamento non è riuscito, o non ancora" }) donazioneId!: string | null;
}

export class DonazioneAmministratoreRisposta extends DonazioneRisposta {
  @ApiProperty() sostenitore!: string;
  @ApiProperty({ type: String, nullable: true }) email!: string | null;
}

export class PaginaDonazioniRisposta {
  @ApiProperty({ type: [DonazioneRisposta] }) items!: DonazioneRisposta[];
  @ApiProperty() page!: number;
  @ApiProperty() pageSize!: number;
  @ApiProperty() totalItems!: number;
}

export class PaginaDonazioniAmministratoreRisposta {
  @ApiProperty({ type: [DonazioneAmministratoreRisposta] }) items!: DonazioneAmministratoreRisposta[];
  @ApiProperty() page!: number;
  @ApiProperty() pageSize!: number;
  @ApiProperty() totalItems!: number;
}

export function donazioneRisposta(d: DonazioneCompleta, giorniDecadenza: number): DonazioneRisposta {
  return {
    id: d.id,
    importoCentesimi: d.importo_centesimi,
    metodo: d.metodo,
    stato: d.stato,
    data: d.pagata_il.toISOString(),
    causale: d.causale,
    decadeIl: d.stato === "impegno" ? decadeIl(d.creato_il, giorniDecadenza).toISOString() : null,
    motivoAnnullamento: d.motivo_annullamento,
    conQuietanza: d.quietanza !== null,
    quote: d.quote.map((q) => ({
      nome: nomeQuota(q),
      importoCentesimi: q.importo_centesimi,
      statoAiuto: d.stato === "impegno" || d.stato === "annullata" ? null : (q.intervento?.stato ?? (q.categoria ? "in_attesa_di_consegna" : null)),
      cartolina: d.stato === "impegno" || d.stato === "annullata" ? null : cartolina(q.categoria ?? q.richiesta?.categoria ?? q.annualita_adozione?.adozione.richiesta?.categoria),
    })),
    crediti: d.crediti_solidali.map((c) => ({ id: c.id, categoria: c.categoria.nome, importoCentesimi: c.importo_centesimi, stato: c.stato, scadeIl: c.scade_il.toISOString() })),
  };
}

function cartolina(categoria: { nome: string; percorso_foto: string | null } | null | undefined): CartolinaRisposta | null {
  const fotoId = idFoto(categoria?.percorso_foto ?? null);
  return categoria && fotoId ? { categoria: categoria.nome, fotoId } : null;
}

export function donazioneAmministratore(d: DonazioneConSostenitore, giorniDecadenza: number): DonazioneAmministratoreRisposta {
  const { nome, cognome, ragione_sociale, email } = d.sostenitore;
  return { ...donazioneRisposta(d, giorniDecadenza), sostenitore: ragione_sociale ?? `${nome ?? ""} ${cognome ?? ""}`.trim(), email };
}
