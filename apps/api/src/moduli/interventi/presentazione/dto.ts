import { ApiProperty, ApiPropertyOptional } from "@nestjs/swagger";
import { IsBoolean, IsIn, IsOptional, IsString, MaxLength } from "class-validator";
import { ParametriPaginazione } from "../../../comune/paginazione/paginazione";
import { comeModulo } from "../../famiglie/dati/repository-famiglie";
import { consensiEffettivi, moduloCorrente } from "../../famiglie/dominio/consensi";
import type { Intervento } from "../dati/repository-interventi";

const STATI = ["pagato", "in_corso", "realizzato", "rendicontato"] as const;
const STATI_A_MANO = ["pagato", "in_corso", "realizzato"] as const;

export class CercaInterventiDto extends ParametriPaginazione {
  @ApiPropertyOptional({ enum: ["da_rendicontare", "rendicontati"], default: "da_rendicontare" })
  @IsOptional()
  @IsIn(["da_rendicontare", "rendicontati"], { message: "Il filtro deve essere da_rendicontare o rendicontati." })
  mostra: "da_rendicontare" | "rendicontati" = "da_rendicontare";

  @ApiPropertyOptional({ maxLength: 100, description: "Nome o codice del bambino, codice della famiglia, villaggio, tipo di aiuto, codice o titolo della richiesta" })
  @IsOptional()
  @IsString()
  @MaxLength(100)
  testo?: string;
}

export class StatoInterventoDto {
  @ApiProperty({ enum: STATI_A_MANO, description: "\"Rendicontato\" non si sceglie: arriva con l'ultima prova" })
  @IsIn(STATI_A_MANO, { message: "Lo stato deve essere pagato, in corso o realizzato." })
  stato!: (typeof STATI_A_MANO)[number];
}

export class NascondiProvaDto {
  @ApiProperty()
  @IsBoolean()
  nascosto!: boolean;
}

export class FileProvaRisposta {
  @ApiProperty() id!: string;
  @ApiProperty({ enum: ["foto", "documento"] }) tipo!: string;
  @ApiProperty() nascosto!: boolean;
  @ApiProperty({ type: String, nullable: true }) testo!: string | null;
  @ApiProperty() creatoIl!: string;
}
export class ProvaRisposta {
  @ApiProperty() id!: string;
  @ApiProperty() nome!: string;
  @ApiProperty({ type: String, nullable: true, description: "Quando è arrivata la prima prova; null se manca" }) completataIl!: string | null;
  @ApiProperty({ type: [FileProvaRisposta] }) file!: FileProvaRisposta[];
}
class InterventoBaseRisposta {
  @ApiProperty() id!: string;
  @ApiProperty({ description: "Consegna di una voce fissa: \"dal\" è il giorno in cui è stata registrata (FR-INT-08)" }) consegna!: boolean;
  @ApiProperty() categoria!: string;
  @ApiProperty({ type: String, nullable: true }) titolo!: string | null;
  @ApiProperty({ enum: STATI }) stato!: string;
  @ApiProperty() dal!: string;
  @ApiProperty({ type: String, nullable: true }) rendicontatoIl!: string | null;
}
export class InterventoRigaRisposta extends InterventoBaseRisposta {
  @ApiProperty({ type: String, nullable: true }) codiceRichiesta!: string | null;
  @ApiProperty({ description: "Il nome del bambino con il codice, o il codice della famiglia" }) beneficiario!: string;
  @ApiProperty({ type: String, nullable: true }) villaggio!: string | null;
  @ApiProperty({ type: [String] }) proveMancanti!: string[];
}
export class PaginaInterventiRisposta {
  @ApiProperty({ type: [InterventoRigaRisposta] }) items!: InterventoRigaRisposta[];
  @ApiProperty() page!: number;
  @ApiProperty() pageSize!: number;
  @ApiProperty() totalItems!: number;
}
export class InterventoRisposta extends InterventoRigaRisposta {
  @ApiProperty({ description: "false: chi dona vede solo lo stato e le date (VOL-01 AC-03)" }) consensoFoto!: boolean;
  @ApiProperty({ type: [ProvaRisposta] }) prove!: ProvaRisposta[];
}
export class InterventoSostenutoRisposta extends InterventoBaseRisposta {
  @ApiProperty({ type: String, nullable: true }) nomeBambino!: string | null;
  @ApiProperty({ description: "false: si vedono stato e date ma non le foto (SOS-07 AC-03)" }) consensoFoto!: boolean;
  @ApiProperty({ type: [ProvaRisposta] }) prove!: ProvaRisposta[];
}

const visibili = (p: Intervento["prove"][number]) => p.contenuti.filter((c) => !c.nascosto);
const base = (i: Intervento) => ({ id: i.id, consegna: i.richiesta === null, categoria: i.categoria.nome, titolo: i.richiesta?.titolo ?? null, stato: i.stato, dal: i.creato_il.toISOString(), rendicontatoIl: i.rendicontato_il?.toISOString() ?? null });
const consensoFoto = (i: Intervento) => consensiEffettivi(moduloCorrente((i.bambino?.famiglia ?? i.famiglia!).moduli_consenso.map(comeModulo))).padrino;
const prova = (p: Intervento["prove"][number], file: Intervento["prove"][number]["contenuti"]): ProvaRisposta => ({
  id: p.id,
  nome: p.nome,
  completataIl: visibili(p)[0]?.creato_il.toISOString() ?? null,
  file: file.map((c) => ({ id: c.id, tipo: c.tipo, nascosto: c.nascosto, testo: c.testo_referente, creatoIl: c.creato_il.toISOString() })),
});

export const interventoRiga = (i: Intervento): InterventoRigaRisposta => ({
  ...base(i),
  codiceRichiesta: i.richiesta?.codice ?? null,
  beneficiario: i.bambino ? [i.bambino.nome, i.bambino.codice && `(${i.bambino.codice})`].filter(Boolean).join(" ") : (i.famiglia!.codice ?? "Famiglia"),
  villaggio: (i.bambino ?? i.famiglia!).villaggio,
  proveMancanti: i.prove.filter((p) => visibili(p).length === 0).map((p) => p.nome),
});
export const interventoRisposta = (i: Intervento): InterventoRisposta => ({ ...interventoRiga(i), consensoFoto: consensoFoto(i), prove: i.prove.map((p) => prova(p, p.contenuti)) });

// Quello che vede chi ha donato: niente file nascosti e, senza consenso, solo stato e date.
export function interventoSostenuto(i: Intervento): InterventoSostenutoRisposta {
  const consenso = consensoFoto(i);
  return { ...base(i), nomeBambino: i.bambino?.nome ?? null, consensoFoto: consenso, prove: i.prove.map((p) => prova(p, consenso ? visibili(p) : [])) };
}
