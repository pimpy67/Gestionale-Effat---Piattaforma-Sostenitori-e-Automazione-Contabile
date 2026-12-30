import { ApiProperty, ApiPropertyOptional } from "@nestjs/swagger";
import { Transform, Type } from "class-transformer";
import { ArrayMaxSize, IsArray, IsBoolean, IsIn, IsInt, IsOptional, IsString, IsUUID, Length, Matches, Max, MaxLength, Min, ValidateNested } from "class-validator";
import { TIPI_INVIO, type TipoInvio } from "../dominio/invii";

export const MASSIMO_FILE = 20;
const CODICE = /^(BAM|FAM)-\d+$/;
const TIPO_NON_VALIDO = { message: `Il tipo deve essere uno fra: ${TIPI_INVIO.join(", ")}.` };
const IMPORTO = { message: "Il costo è un importo maggiore di zero." };

export class CollegaDto {
  @ApiProperty({ example: "K7PM-4XQA", description: "Il codice scritto dopo /collega" })
  @IsString()
  @Length(1, 20, { message: "Scrivi il codice che trovi nel tuo profilo." })
  codice!: string;

  @ApiProperty({ example: "123456789" })
  @Matches(/^\d{1,20}$/, { message: "L'identificativo Telegram non è valido." })
  telegramId!: string;
}

export class CercaCandidatiDto {
  @ApiProperty({ example: "Grace Ayago", description: "Nome del bambino, codice o villaggio" })
  @IsString()
  @Length(2, 100, { message: "Scrivi almeno 2 lettere." })
  nome!: string;

  @ApiProperty({ enum: TIPI_INVIO })
  @IsIn(TIPI_INVIO, TIPO_NON_VALIDO)
  tipo!: TipoInvio;

  @ApiPropertyOptional({ enum: ["true", "false"], default: "false", description: "\"Cerca fra tutti\": senza il filtro per tipo di invio" })
  @IsOptional()
  @Transform(({ value }) => (value === "true" ? true : value === "false" ? false : value))
  @IsBoolean({ message: "tutti deve essere true o false." })
  tutti: boolean = false;
}

export class InterventiBeneficiarioDto {
  @ApiProperty({ example: "BAM-0102" })
  @Matches(CODICE, { message: "Il codice deve essere BAM-… o FAM-…" })
  beneficiario!: string;
}

export class FileInvioDto {
  @ApiProperty({ enum: ["pubblica", "riservata"], description: "Pubblica se scelta per i social, altrimenti riservata al padrino (FR-FOTO-01)" })
  @IsIn(["pubblica", "riservata"], { message: "La visibilità deve essere pubblica o riservata." })
  visibilita!: "pubblica" | "riservata";

  @ApiPropertyOptional({ maxLength: 2000, description: "Il testo della referente per questa foto" })
  @IsOptional()
  @IsString()
  @MaxLength(2000, { message: "Il testo di una foto può avere al massimo 2000 caratteri." })
  testo?: string;

  @ApiPropertyOptional({ description: "È una pagella: sempre riservata al padrino. Solo per gli aggiornamenti" })
  @IsOptional()
  @IsBoolean()
  pagella?: boolean;
}

// Il campo "dati" dell'invio, scritto in JSON accanto ai file.
export class InvioDto {
  @ApiProperty({ example: "tg-123456789-1767000000", description: "Diversa per ogni invio, uguale quando il bot lo ripete" })
  @Matches(/^[\w-]{8,100}$/, { message: "La chiave deve avere da 8 a 100 lettere, cifre o trattini." })
  chiave!: string;

  @ApiProperty({ enum: TIPI_INVIO })
  @IsIn(TIPI_INVIO, TIPO_NON_VALIDO)
  tipo!: TipoInvio;

  @ApiProperty({ example: "BAM-0102", description: "Confermato dal volontario" })
  @Matches(CODICE, { message: "Il codice deve essere BAM-… o FAM-…" })
  beneficiario!: string;

  @ApiProperty({ type: [FileInvioDto], description: "Una voce per ogni file, nello stesso ordine: prima le foto dei social nell'ordine della storia" })
  @IsArray()
  @ArrayMaxSize(MASSIMO_FILE)
  @ValidateNested({ each: true })
  @Type(() => FileInvioDto)
  file!: FileInvioDto[];

  @ApiPropertyOptional({ maxLength: 2000, description: "Testo per la scheda: notizia per il padrino, o nota sanitaria se salute è true" })
  @IsOptional()
  @IsString()
  @MaxLength(2000, { message: "Il testo può avere al massimo 2000 caratteri." })
  testo?: string;

  @ApiPropertyOptional({ description: "La risposta a “Contiene informazioni sulla salute?”. Obbligatoria se c'è un testo" })
  @IsOptional()
  @IsBoolean()
  salute?: boolean;

  @ApiPropertyOptional({ description: "Richiesta di aiuto: la categoria. Aiuto consegnato: la voce fissa consegnata, al posto di interventoId" })
  @IsOptional()
  @IsUUID(undefined, { message: "La categoria non è valida." })
  categoriaId?: string;

  @ApiPropertyOptional({ maxLength: 150, description: "Richiesta di aiuto; se manca si propone dalla categoria e dal nome, es. “La scuola di Grace”" })
  @IsOptional()
  @IsString()
  @MaxLength(150, { message: "Il titolo può avere al massimo 150 caratteri." })
  titolo?: string;

  @ApiPropertyOptional({ maxLength: 5000, description: "Richiesta di aiuto: il testo per la vetrina, mai la diagnosi" })
  @IsOptional()
  @IsString()
  @MaxLength(5000, { message: "La storia può avere al massimo 5000 caratteri." })
  storia?: string;

  @ApiPropertyOptional({ example: 18000, description: "Richiesta di aiuto: il costo proposto; se manca vale il listino (FR-INT-04)" })
  @IsOptional()
  @IsInt(IMPORTO)
  @Min(1, IMPORTO)
  @Max(2_147_483_647, { message: "Il costo è troppo alto." })
  costoCentesimi?: number;

  @ApiPropertyOptional({ description: "Aiuto consegnato: l'intervento già pagato" })
  @IsOptional()
  @IsUUID(undefined, { message: "L'intervento non è valido." })
  interventoId?: string;

  @ApiPropertyOptional({ description: "La prova dell'intervento; si può omettere se è una sola" })
  @IsOptional()
  @IsUUID(undefined, { message: "La prova non è valida." })
  provaId?: string;

  @ApiPropertyOptional({ description: "Consegna di una voce fissa: la voce della checklist; si può omettere se è una sola" })
  @IsOptional()
  @IsUUID(undefined, { message: "La voce della checklist non è valida." })
  voceChecklistId?: string;

  @ApiPropertyOptional({ description: "Il volontario voleva mandare le prove di un aiuto, ma non ce n'è nessuno pagato: l'amministratore riceve una segnalazione. Per un bambino si manda come aggiornamento; per una famiglia, come aiuto consegnato, l'invio è rifiutato" })
  @IsOptional()
  @IsBoolean()
  senzaIntervento?: boolean;
}

export class VolontarioBotRisposta {
  @ApiProperty() nome!: string;
  @ApiProperty() amministratore!: boolean;
  @ApiProperty({ type: [String], description: "Le azioni abilitate: il bot mostra solo queste (FR-RUO-01)" }) permessi!: string[];
}

export class VoceChecklistBotRisposta {
  @ApiProperty() id!: string;
  @ApiProperty() nome!: string;
}
export class CategoriaBotRisposta {
  @ApiProperty() id!: string;
  @ApiProperty() nome!: string;
  @ApiProperty({ enum: ["richiesta_personale", "voce_fissa", "solo_social"] }) tipo!: string;
  @ApiProperty({ type: String, nullable: true }) gruppo!: string | null;
  @ApiProperty({ description: "Adozione annuale (FR-CAT-01): foto e notizie sono un aggiornamento della scheda, non una prova" }) adozione!: boolean;
  @ApiProperty({ type: Number, nullable: true, description: "Prezzo di listino in centesimi; null = importo libero" }) costoCentesimi!: number | null;
  @ApiProperty({ description: "false: nascosta, non si propone per le nuove richieste (FR-CAT-01)" }) perNuoveRichieste!: boolean;
  @ApiProperty({ description: "Voce fissa: quante donazioni aspettano una consegna. Con 0 una consegna viene rifiutata" }) donazioniInAttesa!: number;
  @ApiProperty({ type: [VoceChecklistBotRisposta] }) checklist!: VoceChecklistBotRisposta[];
}

export class CandidatoBotRisposta {
  @ApiProperty({ enum: ["bambino", "famiglia"] }) tipo!: "bambino" | "famiglia";
  @ApiProperty({ example: "BAM-0102" }) codice!: string;
  @ApiProperty({ description: "Il nome del bambino; per una famiglia i nomi dei bambini. Mai il cognome, né il genitore o tutore" }) nome!: string;
  @ApiProperty({ type: Number, nullable: true }) eta!: number | null;
  @ApiProperty() villaggio!: string;
  @ApiProperty({ type: String, nullable: true, description: "Indirizzo della foto, valido 10 minuti; null se non c'è o se il volontario non la può vedere" }) foto!: string | null;
}

export class ConsensiBotRisposta {
  @ApiProperty({ description: "Foto e notizie al padrino" }) padrino!: boolean;
  @ApiProperty({ description: "Foto sui social e in vetrina" }) pubblicazione!: boolean;
  @ApiProperty({ description: "false: un testo con informazioni sulla salute non verrà registrato" }) salute!: boolean;
}

export class ProvaBotRisposta {
  @ApiProperty() id!: string;
  @ApiProperty() nome!: string;
  @ApiProperty() completata!: boolean;
}
export class InterventoBotRisposta {
  @ApiProperty() id!: string;
  @ApiProperty() categoria!: string;
  @ApiProperty({ type: String, nullable: true }) titolo!: string | null;
  @ApiProperty() stato!: string;
  @ApiProperty() dal!: string;
  @ApiProperty({ type: [ProvaBotRisposta] }) prove!: ProvaBotRisposta[];
}

export class EsitoInvioRisposta {
  @ApiProperty() id!: string;
  @ApiProperty({ description: "true: questo invio era già arrivato, non è stato salvato di nuovo" }) ripetuto!: boolean;
  @ApiProperty({ type: String, nullable: true, description: "Da mostrare al volontario: che cosa non è stato registrato, e perché" }) avviso!: string | null;
}

export class CodiceTelegramRisposta {
  @ApiProperty({ example: "K7PM4XQA" }) codice!: string;
  @ApiProperty() scadeIl!: string;
}
export class StatoTokenBotRisposta {
  @ApiProperty({ type: String, nullable: true, description: "Quando è stato generato; null se non c'è ancora" }) creatoIl!: string | null;
}
export class TokenBotRisposta {
  @ApiProperty({ description: "Si vede solo adesso" }) token!: string;
}
