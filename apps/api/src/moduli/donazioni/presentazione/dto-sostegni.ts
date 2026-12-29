import { ApiProperty, ApiPropertyOptional } from "@nestjs/swagger";
import { Transform, Type } from "class-transformer";
import { IsBoolean, IsIn, IsInt, IsISO8601, IsOptional, IsString, IsUUID, Length, Matches, Max, Min } from "class-validator";
import { ElencoPeriodoDto } from "../../../comune/elenchi/periodo-dto";
import { ParametriPaginazione } from "../../../comune/paginazione/paginazione";
import { comeModulo } from "../../famiglie/dati/repository-famiglie";
import { consensiEffettivi, moduloCorrente } from "../../famiglie/dominio/consensi";
import { anniCompiuti } from "../../famiglie/dominio/eta";
import { oggiInItalia } from "../../famiglie/dominio/uscita";
import { type Impostazioni, riassunto } from "../../impostazioni/dominio/impostazioni";
import { RichiestaVetrinaRisposta } from "../../richieste/presentazione/vetrina.controller";
import type { AdozioneCompleta } from "../dati/repository-adozioni";
import type { Credito } from "../dati/repository-crediti";
import { METODI } from "./dto";

const CREDITI = ["attivo", "usato", "scaduto"] as const;
const ADOZIONI = ["attiva", "chiusa"] as const;

export class UsaCreditoDto {
  @ApiProperty({ example: "RIC-0042" }) @Matches(/^RIC-\d{4,10}$/, { message: "Il codice della richiesta non è valido." }) richiesta!: string;
}

export class ElencoCreditiDto extends ParametriPaginazione {
  @ApiPropertyOptional({ enum: CREDITI }) @IsOptional() @IsIn(CREDITI) stato?: (typeof CREDITI)[number];
}

export class ElencoAdozioniDto extends ElencoPeriodoDto {
  @ApiPropertyOptional({ enum: ADOZIONI }) @IsOptional() @IsIn(ADOZIONI) stato?: (typeof ADOZIONI)[number];
  @ApiPropertyOptional({ description: "Solo le adozioni attive con un anno non rinnovato (AMM-03 AC-06)" })
  @IsOptional()
  @Transform(({ value }) => value === true || value === "true")
  @IsBoolean()
  nonRinnovate?: boolean;
}

export class ChiusuraDto {
  @ApiProperty({ example: "2026-12-31" })
  @Matches(/^\d{4}-\d{2}-\d{2}$/, { message: "Scrivi la data di chiusura." })
  @IsISO8601({ strict: true }, { message: "Scrivi la data di chiusura." })
  data!: string;

  @ApiProperty({ example: "Mancato rinnovo" })
  @IsString()
  @Matches(/\S/, { message: "Scrivi il motivo." })
  @Length(1, 500, { message: "Scrivi il motivo, al massimo 500 caratteri." })
  motivo!: string;
}

export class RinnovoDto {
  @ApiProperty() @IsBoolean() regolaAccettata!: boolean;

  @ApiProperty({ enum: METODI })
  @IsIn(METODI, { message: "Scegli carta o bonifico." })
  metodo!: (typeof METODI)[number];
}

export class SegnalazioneDto {
  @ApiProperty()
  @IsString()
  @Matches(/\S/, { message: "Descrivi l'errore." })
  @Length(1, 1000, { message: "Descrivi l'errore, al massimo 1000 caratteri." })
  testo!: string;
  @ApiPropertyOptional() @IsOptional() @IsUUID() donazioneId?: string;
}

export class RichiestaCertificazioneDto {
  @ApiProperty({ example: 2026 }) @Type(() => Number) @IsInt() @Min(2000) @Max(2100) anno!: number;
}

export class CreditoRisposta {
  @ApiProperty() id!: string;
  @ApiProperty({ enum: CREDITI }) stato!: string;
  @ApiProperty() importoCentesimi!: number;
  @ApiProperty() categoria!: string;
  @ApiProperty() scadeIl!: string;
  @ApiProperty({ type: String, nullable: true, description: "Il codice della richiesta sostenuta con il credito" }) usatoPer!: string | null;
}
export class CreditoMioRisposta extends CreditoRisposta {
  @ApiProperty({ type: [RichiestaVetrinaRisposta], description: "Stesso tipo e stesso importo" }) compatibili!: RichiestaVetrinaRisposta[];
}
export class CreditoAmministratoreRisposta extends CreditoRisposta {
  @ApiProperty() sostenitore!: string;
}
export class PaginaCreditiRisposta {
  @ApiProperty({ type: [CreditoAmministratoreRisposta] }) items!: CreditoAmministratoreRisposta[];
  @ApiProperty() page!: number;
  @ApiProperty() pageSize!: number;
  @ApiProperty() totalItems!: number;
}

export class AnnualitaRisposta {
  @ApiProperty() anno!: number;
  @ApiProperty() importoCentesimi!: number;
  @ApiProperty({ enum: ["in_attesa", "pagata", "non_rinnovata"] }) stato!: string;
}
export class AdozioneRisposta {
  @ApiProperty() id!: string;
  @ApiProperty({ enum: ADOZIONI }) stato!: string;
  @ApiProperty() inizio!: string;
  @ApiProperty({ type: String, nullable: true }) fine!: string | null;
  @ApiProperty({ type: String, nullable: true }) codiceBambino!: string | null;
  @ApiProperty() nomeBambino!: string;
  @ApiProperty() importoAnnualeCentesimi!: number;
  @ApiProperty({ type: [AnnualitaRisposta] }) annualita!: AnnualitaRisposta[];
}
export class AdozioneMiaRisposta extends AdozioneRisposta {
  @ApiProperty() eta!: number;
  @ApiProperty() distretto!: string;
  @ApiProperty({ type: String, nullable: true, description: "Giorno e mese, \"MM-GG\", mai l'anno; solo con il consenso (FR-ADO-05)" }) compleanno!: string | null;
  @ApiProperty({ type: String, nullable: true }) scuola!: string | null;
  @ApiProperty({ type: String, nullable: true }) classe!: string | null;
  @ApiProperty({ type: String, nullable: true, description: "Completa, riassunta o assente: lo decide l'amministratore (FR-RUO-04)" }) storia!: string | null;
  @ApiProperty({ type: Number, nullable: true, description: "L'anno che si può pagare adesso" }) annoDaRinnovare!: number | null;
  @ApiProperty({ description: "false: si vedono stato e date ma non le foto (SOS-07 AC-03)" }) consensoFoto!: boolean;
}
export class AdozioneAmministratoreRisposta extends AdozioneRisposta {
  @ApiProperty() sostenitore!: string;
  @ApiProperty({ type: String, nullable: true }) email!: string | null;
  @ApiProperty({ type: String, nullable: true }) motivoChiusura!: string | null;
}
export class PaginaAdozioniRisposta {
  @ApiProperty({ type: [AdozioneAmministratoreRisposta] }) items!: AdozioneAmministratoreRisposta[];
  @ApiProperty() page!: number;
  @ApiProperty() pageSize!: number;
  @ApiProperty() totalItems!: number;
}

export class InterventoMioRisposta {
  @ApiProperty() id!: string;
  @ApiProperty() categoria!: string;
  @ApiProperty({ type: String, nullable: true }) titolo!: string | null;
  @ApiProperty({ type: String, nullable: true }) nomeBambino!: string | null;
  @ApiProperty({ enum: ["pagato", "in_corso", "realizzato", "rendicontato"] }) stato!: string;
  @ApiProperty() dal!: string;
}
export class InAttesaDiConsegnaRisposta {
  @ApiProperty() id!: string;
  @ApiProperty() categoria!: string;
  @ApiProperty() importoCentesimi!: number;
  @ApiProperty() dal!: string;
}
export class SostegniRisposta {
  @ApiProperty({ description: "Padrino storico non ancora abbinato (SOS-07 AC-07)" }) bambinoDaTrovare!: boolean;
  @ApiProperty({ type: [AdozioneMiaRisposta] }) adozioni!: AdozioneMiaRisposta[];
  @ApiProperty({ type: [InterventoMioRisposta] }) interventi!: InterventoMioRisposta[];
  @ApiProperty({ type: [InAttesaDiConsegnaRisposta], description: "Voci fisse in attesa di consegna (SOS-07 AC-08)" }) inAttesa!: InAttesaDiConsegnaRisposta[];
}

export class TotaleAnnoRisposta {
  @ApiProperty() anno!: number;
  @ApiProperty() totaleCentesimi!: number;
}
export class SegnalazioneRisposta {
  @ApiProperty() id!: string;
  @ApiProperty() tipo!: string;
  @ApiProperty() descrizione!: string;
  @ApiProperty() creataIl!: string;
  @ApiProperty({ type: String, nullable: true }) persona!: string | null;
  @ApiProperty({ type: String, nullable: true }) email!: string | null;
}
export class PaginaSegnalazioniRisposta {
  @ApiProperty({ type: [SegnalazioneRisposta] }) items!: SegnalazioneRisposta[];
  @ApiProperty() page!: number;
  @ApiProperty() pageSize!: number;
  @ApiProperty() totalItems!: number;
}

type Persona = { nome: string | null; cognome: string | null; ragione_sociale: string | null };
const nomeCompleto = (p: Persona) => p.ragione_sociale ?? `${p.nome ?? ""} ${p.cognome ?? ""}`.trim();
const giorno = (d: Date) => d.toISOString().slice(0, 10);

export function creditoRisposta(c: Credito): CreditoRisposta {
  return { id: c.id, stato: c.stato, importoCentesimi: c.importo_centesimi, categoria: c.categoria.nome, scadeIl: c.scade_il.toISOString(), usatoPer: c.richiesta_utilizzo?.codice ?? null };
}
export const creditoAmministratore = (c: Credito): CreditoAmministratoreRisposta => ({ ...creditoRisposta(c), sostenitore: nomeCompleto(c.donazione.sostenitore) });

function adozioneRisposta(a: AdozioneCompleta): AdozioneRisposta {
  return {
    id: a.id,
    stato: a.stato,
    inizio: giorno(a.inizio),
    fine: a.fine && giorno(a.fine),
    codiceBambino: a.bambino.codice,
    nomeBambino: a.bambino.nome,
    importoAnnualeCentesimi: a.importo_annuale_centesimi,
    annualita: a.annualita.map((x) => ({ anno: x.anno, importoCentesimi: x.importo_centesimi, stato: x.stato })),
  };
}
export const adozioneAmministratore = (a: AdozioneCompleta): AdozioneAmministratoreRisposta => ({ ...adozioneRisposta(a), sostenitore: nomeCompleto(a.sostenitore), email: a.sostenitore.email, motivoChiusura: a.motivo_chiusura });

// Mai cognome, villaggio o data di nascita intera (FR-RUO-04). Dopo la chiusura niente dati che possono cambiare (FR-ADO-03).
export function adozioneMia(a: AdozioneCompleta, annoDaRinnovare: number | null, adesso: Date, regole: Impostazioni): AdozioneMiaRisposta {
  const consensi = consensiEffettivi(moduloCorrente(a.bambino.famiglia.moduli_consenso.map(comeModulo)));
  const nascita = giorno(a.bambino.data_nascita);
  const attiva = a.stato === "attiva";
  const storia = attiva && regole.storiaAlSostenitore !== "no" ? a.bambino.storia?.trim() || null : null;
  return {
    ...adozioneRisposta(a),
    eta: anniCompiuti(nascita, a.fine ? giorno(a.fine) : oggiInItalia(adesso)),
    distretto: a.bambino.famiglia.distretto,
    compleanno: attiva && consensi.compleanno ? nascita.slice(5) : null,
    scuola: attiva && regole.scuolaAlSostenitore ? a.bambino.scuola : null,
    classe: attiva && regole.scuolaAlSostenitore ? a.bambino.classe : null,
    storia: storia && regole.storiaAlSostenitore === "riassunto" ? riassunto(storia) : storia,
    annoDaRinnovare,
    consensoFoto: consensi.padrino,
  };
}
