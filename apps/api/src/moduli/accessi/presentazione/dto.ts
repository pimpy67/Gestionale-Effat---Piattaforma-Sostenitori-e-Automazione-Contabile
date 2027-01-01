import { ApiProperty, ApiPropertyOptional } from "@nestjs/swagger";
import { Ruolo, StatoUtente } from "@prisma/client";
import { ArrayUnique, IsArray, IsBoolean, IsEmail, IsEnum, IsIn, IsNotEmpty, IsOptional, IsString, Matches, MaxLength } from "class-validator";
import { ParametriPaginazione } from "../../../comune/paginazione/paginazione";
import { AZIONI_VOLONTARIO, type AzioneVolontario } from "../../../comune/sicurezza/identita";
import { LUNGHEZZA_MASSIMA_PASSWORD } from "../applicazione/impostazioni-accessi";
import { RUOLI_ASSEGNABILI, type RuoloAssegnabile } from "../applicazione/servizio-utenti";

const EMAIL_NON_VALIDA = { message: "Scrivi un indirizzo email valido." };

// La lunghezza minima e gli elenchi di password violate si controllano nel servizio (FR-SEC-01),
// così il messaggio è lo stesso ovunque si scelga una password.
class ConPassword {
  @ApiProperty({ minLength: 12, maxLength: LUNGHEZZA_MASSIMA_PASSWORD })
  @IsString({ message: "La password è obbligatoria." })
  @IsNotEmpty({ message: "La password è obbligatoria." })
  password: string;
}

export class RegistrazioneDto extends ConPassword {
  @ApiProperty({ example: "Laura" })
  @IsString({ message: "Il nome è obbligatorio." })
  @Matches(/\S/, { message: "Il nome è obbligatorio." })
  @MaxLength(100, { message: "Il nome è troppo lungo." })
  nome: string;

  @ApiProperty({ example: "Rossi" })
  @IsString({ message: "Il cognome è obbligatorio." })
  @Matches(/\S/, { message: "Il cognome è obbligatorio." })
  @MaxLength(100, { message: "Il cognome è troppo lungo." })
  cognome: string;

  @ApiProperty({ example: "laura@example.org" })
  @IsEmail({}, EMAIL_NON_VALIDA)
  @MaxLength(254, EMAIL_NON_VALIDA)
  email: string;

  @ApiPropertyOptional({ description: "Obbligatoria, salvo per l'ospite che l'ha già letta nella stessa versione" })
  @IsOptional()
  @IsBoolean({ message: "Indica se hai preso visione dell'informativa." })
  presaVisioneInformativa?: boolean;

  @ApiPropertyOptional({ description: "Consenso facoltativo a newsletter e comunicazioni" })
  @IsOptional()
  @IsBoolean()
  consensoNewsletter?: boolean;

  @ApiPropertyOptional({ description: "Consenso facoltativo a comparire nei post social (FR-COM-02)" })
  @IsOptional()
  @IsBoolean()
  consensoPostSocial?: boolean;

  @ApiPropertyOptional({ example: "RIC-0042", description: "La richiesta da aprire dopo la conferma dell'email (SOS-01 AC-02)" })
  @IsOptional()
  @Matches(/^RIC-\d{4,10}$/, { message: "Il codice della richiesta non è valido." })
  richiesta?: string;
}

export class EmailDto {
  @ApiProperty({ example: "laura@example.org" })
  @IsEmail({}, EMAIL_NON_VALIDA)
  @MaxLength(254, EMAIL_NON_VALIDA)
  email: string;
}

export class NuovoInvioDto extends EmailDto {
  @ApiPropertyOptional({ example: "RIC-0042", description: "La richiesta da aprire dopo la conferma dell'email (SOS-01 AC-02)" })
  @IsOptional()
  @Matches(/^RIC-\d{4,10}$/, { message: "Il codice della richiesta non è valido." })
  richiesta?: string;
}

export class AccessoDto extends EmailDto {
  @ApiProperty()
  @IsString({ message: "La password è obbligatoria." })
  @IsNotEmpty({ message: "La password è obbligatoria." })
  @MaxLength(LUNGHEZZA_MASSIMA_PASSWORD, { message: "Email o password non corretti." })
  password: string;
}

export class OspiteDto extends EmailDto {
  @ApiProperty()
  @IsBoolean({ message: "Indica se hai preso visione dell'informativa." })
  presaVisioneInformativa: boolean;

  // Solo un codice, mai un indirizzo: finisce in un'email che può ricevere chiunque.
  @ApiPropertyOptional({ example: "RIC-0042", description: "La richiesta da aprire dopo l'ingresso (SOS-03 AC-02)" })
  @IsOptional()
  @Matches(/^RIC-\d{4,10}$/, { message: "Il codice della richiesta non è valido." })
  richiesta?: string;
}

export class TokenDto {
  @ApiProperty({ description: "Il token ricevuto nel link dell'email" })
  @IsString({ message: "Il link non è valido." })
  @IsNotEmpty({ message: "Il link non è valido." })
  @MaxLength(200, { message: "Il link non è valido." })
  token: string;
}

export class ReimpostazionePasswordDto extends ConPassword {
  @ApiProperty({ description: "Il token ricevuto nel link dell'email" })
  @IsString({ message: "Il link non è valido." })
  @IsNotEmpty({ message: "Il link non è valido." })
  @MaxLength(200, { message: "Il link non è valido." })
  token: string;
}

export class CambioPasswordDto {
  @ApiProperty()
  @IsString({ message: "Scrivi la password attuale." })
  @IsNotEmpty({ message: "Scrivi la password attuale." })
  @MaxLength(LUNGHEZZA_MASSIMA_PASSWORD)
  passwordAttuale: string;

  @ApiProperty({ minLength: 12, maxLength: LUNGHEZZA_MASSIMA_PASSWORD })
  @IsString({ message: "Scrivi la nuova password." })
  @IsNotEmpty({ message: "Scrivi la nuova password." })
  nuovaPassword: string;
}

const CODICE = { message: "Il codice è di 6 cifre." };

export class CodiceDto {
  @ApiProperty({ example: "123456" })
  @IsString(CODICE)
  @Matches(/^\d{6}$/, CODICE)
  codice: string;
}

export class TokenVerificaDto {
  @ApiProperty({ description: "Il token ricevuto dal primo passaggio dell'accesso" })
  @IsString({ message: "Accedi di nuovo per continuare." })
  @IsNotEmpty({ message: "Accedi di nuovo per continuare." })
  tokenVerifica: string;
}

export class VerificaCodiceDto extends TokenVerificaDto {
  @ApiProperty({ example: "123456" })
  @IsString(CODICE)
  @Matches(/^\d{6}$/, CODICE)
  codice: string;
}

export class CambioEmailDto extends EmailDto {
  @ApiProperty({ description: "La password attuale" })
  @IsString({ message: "Scrivi la tua password." })
  @IsNotEmpty({ message: "Scrivi la tua password." })
  @MaxLength(LUNGHEZZA_MASSIMA_PASSWORD, { message: "La password non è corretta." })
  password: string;
}

export class PreferenzeDto {
  @ApiPropertyOptional({ description: "Avvisi quando ci sono novità su ciò che si sostiene" })
  @IsOptional()
  @IsBoolean()
  novita?: boolean;

  @ApiPropertyOptional({ description: "Promemoria del rinnovo e dei crediti da usare" })
  @IsOptional()
  @IsBoolean()
  promemoria?: boolean;

  @ApiPropertyOptional()
  @IsOptional()
  @IsBoolean()
  newsletter?: boolean;
}

export class ModificaProfiloDto {
  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @Matches(/\S/, { message: "Il nome non può essere vuoto." })
  @MaxLength(100, { message: "Il nome è troppo lungo." })
  nome?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @Matches(/\S/, { message: "Il cognome non può essere vuoto." })
  @MaxLength(100, { message: "Il cognome è troppo lungo." })
  cognome?: string;
}

export class FiltriUtentiDto extends ParametriPaginazione {
  @ApiPropertyOptional({ enum: Ruolo })
  @IsOptional()
  @IsEnum(Ruolo, { message: "Ruolo non valido." })
  ruolo?: Ruolo;

  @ApiPropertyOptional({ enum: StatoUtente })
  @IsOptional()
  @IsEnum(StatoUtente, { message: "Stato non valido." })
  stato?: StatoUtente;

  @ApiPropertyOptional({ description: "Cerca in nome, cognome ed email" })
  @IsOptional()
  @IsString()
  @MaxLength(100)
  cerca?: string;
}

export class ModificaUtenteDto {
  @ApiPropertyOptional({ enum: RUOLI_ASSEGNABILI, isArray: true, description: "I ruoli assegnati a mano: sostituiscono quelli attuali" })
  @IsOptional()
  @IsArray({ message: "I ruoli vanno indicati come elenco." })
  @ArrayUnique({ message: "Un ruolo è ripetuto." })
  @IsIn(RUOLI_ASSEGNABILI, { each: true, message: `Ruoli assegnabili: ${RUOLI_ASSEGNABILI.join(", ")}.` })
  ruoli?: RuoloAssegnabile[];

  @ApiPropertyOptional({ enum: AZIONI_VOLONTARIO, isArray: true, description: "Le azioni abilitate al volontario: sostituiscono quelle attuali" })
  @IsOptional()
  @IsArray({ message: "Le azioni vanno indicate come elenco." })
  @ArrayUnique({ message: "Un'azione è ripetuta." })
  @IsIn(AZIONI_VOLONTARIO, { each: true, message: `Azioni abilitabili: ${AZIONI_VOLONTARIO.join(", ")}.` })
  permessi?: AzioneVolontario[];
}
