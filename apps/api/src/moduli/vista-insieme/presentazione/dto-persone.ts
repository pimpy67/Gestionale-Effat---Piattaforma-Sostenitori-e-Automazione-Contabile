import { ApiProperty } from "@nestjs/swagger";
import { IsString, MaxLength, MinLength } from "class-validator";

export class RicercaDto {
  @ApiProperty({ minLength: 2, maxLength: 100, description: "Nome, email, codice fiscale o IBAN; per un beneficiario nome o codice" })
  @IsString({ message: "Scrivi che cosa cerchi." })
  @MinLength(2, { message: "Scrivi almeno 2 lettere." })
  @MaxLength(100, { message: "Il testo è troppo lungo." })
  testo!: string;
}
const Testo = () => ApiProperty({ type: String, nullable: true });

export class TrovatoRisposta {
  @ApiProperty({ enum: ["persona", "bambino", "famiglia"] }) tipo!: string;
  @ApiProperty() id!: string;
  @ApiProperty() titolo!: string;
  @Testo() dettaglio!: string | null;
}
export class DonazionePersonaRisposta {
  @ApiProperty() id!: string;
  @ApiProperty() data!: string;
  @ApiProperty() stato!: string;
  @ApiProperty() metodo!: string;
  @ApiProperty() importoCentesimi!: number;
  @ApiProperty({ type: [String] }) voci!: string[];
}
export class AnnoPersonaRisposta {
  @ApiProperty() anno!: number;
  @ApiProperty({ enum: ["in_attesa", "pagata", "non_rinnovata"] }) stato!: string;
}
export class AdozionePersonaRisposta {
  @ApiProperty() id!: string;
  @ApiProperty({ enum: ["attiva", "chiusa"] }) stato!: string;
  @ApiProperty() inizio!: string;
  @Testo() fine!: string | null;
  @Testo() motivoChiusura!: string | null;
  @ApiProperty() nomeBambino!: string;
  @Testo() codiceBambino!: string | null;
  @ApiProperty({ type: [AnnoPersonaRisposta] }) annualita!: AnnoPersonaRisposta[];
}
export class InterventoPersonaRisposta {
  @ApiProperty() id!: string;
  @ApiProperty() titolo!: string;
  @Testo() beneficiario!: string | null;
  @ApiProperty() stato!: string;
}
export class CreditoPersonaRisposta {
  @ApiProperty() id!: string;
  @ApiProperty() categoria!: string;
  @ApiProperty() importoCentesimi!: number;
  @ApiProperty({ enum: ["attivo", "usato", "scaduto"] }) stato!: string;
  @ApiProperty() scadeIl!: string;
}
export class ComunicazionePersonaRisposta {
  @ApiProperty() id!: string;
  @ApiProperty({ example: "conferma-donazione" }) modello!: string;
  @ApiProperty({ enum: ["in_coda", "inviata", "errore"] }) stato!: string;
  @ApiProperty() data!: string;
}
export class SituazioneRisposta {
  @ApiProperty() nome!: string;
  @Testo() email!: string | null;
  @Testo() telefono!: string | null;
  @Testo() provincia!: string | null;
  @Testo() codiceFiscale!: string | null;
  @ApiProperty({ type: String, nullable: true, description: "Chi porta la donazione in detrazione, se è un'altra persona" }) aventeDiritto!: string | null;
  @ApiProperty({ type: [String] }) iban!: string[];
  @ApiProperty() padrinoStorico!: boolean;
  @ApiProperty() archiviato!: boolean;
  @ApiProperty({ type: String, nullable: true, description: "Vuoto se non ha un account" }) utenteId!: string | null;
  @ApiProperty({ type: [String] }) ruoli!: string[];
  @ApiProperty({ type: [DonazionePersonaRisposta], description: "Le ultime 100" }) donazioni!: DonazionePersonaRisposta[];
  @ApiProperty() totaleDonazioni!: number;
  @ApiProperty({ type: [AdozionePersonaRisposta] }) adozioni!: AdozionePersonaRisposta[];
  @ApiProperty({ type: [InterventoPersonaRisposta], description: "Gli ultimi 100" }) interventi!: InterventoPersonaRisposta[];
  @ApiProperty() totaleInterventi!: number;
  @ApiProperty({ type: [CreditoPersonaRisposta] }) crediti!: CreditoPersonaRisposta[];
  @ApiProperty({ type: [ComunicazionePersonaRisposta], description: "Le ultime 100" }) comunicazioni!: ComunicazionePersonaRisposta[];
  @ApiProperty() totaleComunicazioni!: number;
}
