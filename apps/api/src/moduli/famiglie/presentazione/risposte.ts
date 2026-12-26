import { ApiProperty } from "@nestjs/swagger";
import type { Bambino, Famiglia, ModuloConsenso } from "@prisma/client";
import type { Caselle } from "../dominio/consensi";

// Le risposte delle famiglie in camelCase, come il resto dell'API. Le colonne del database non escono così come sono.
// Ogni campo dichiara il tipo: con "string | null" la specifica non riuscirebbe a dedurlo.

export class ConsensiRisposta {
  @ApiProperty({ type: Boolean }) padrino: boolean;
  @ApiProperty({ type: Boolean }) pubblicazione: boolean;
  @ApiProperty({ type: Boolean }) compleanno: boolean;
  @ApiProperty({ type: Boolean }) salute: boolean;
}

export class BambinoRisposta {
  @ApiProperty({ type: String, example: "f2b0c8d4-7a7e-7c1a-9f2e-0a1b2c3d4e5f" }) id: string;
  @ApiProperty({ type: String, example: "BAM-0215", nullable: true }) codice: string | null;
  @ApiProperty({ type: String, example: "Akello" }) nome: string;
  @ApiProperty({ type: String, example: "Grace", nullable: true }) cognome: string | null;
  @ApiProperty({ type: String, example: "2016-03-14" }) dataNascita: string;
  @ApiProperty({ type: String, example: "Lira" }) villaggio: string;
  @ApiProperty({ type: String, nullable: true }) scuola: string | null;
  @ApiProperty({ type: String, nullable: true }) classe: string | null;
  @ApiProperty({ type: String, nullable: true }) storia: string | null;
  @ApiProperty({ type: String, example: "attivo" }) stato: string;
  @ApiProperty({ type: String, example: "2026-12-20", nullable: true }) uscitoIl: string | null;
  @ApiProperty({ type: String, nullable: true }) motivoUscita: string | null;
  @ApiProperty({ type: String }) creatoIl: string;
}

export class ModuloRisposta {
  @ApiProperty({ type: String, example: "f2b0c8d4-7a7e-7c1a-9f2e-0a1b2c3d4e5f", description: "Serve per aprire la scansione" }) id: string;
  @ApiProperty({ type: String, example: "2026-12-20" }) firmatoIl: string;
  @ApiProperty({ type: String }) raccoltoDa: string;
}

export class FamigliaRisposta {
  @ApiProperty({ type: String, example: "f2b0c8d4-7a7e-7c1a-9f2e-0a1b2c3d4e5f" }) id: string;
  @ApiProperty({ type: String, example: "FAM-0045", nullable: true }) codice: string | null;
  @ApiProperty({ type: String, example: "Mariam Akello" }) genitoreTutore: string;
  @ApiProperty({ type: String, example: "Lira" }) villaggio: string;
  @ApiProperty({ type: String, example: "Lira" }) distretto: string;
  @ApiProperty({ type: String }) creatoIl: string;
  @ApiProperty({ type: ConsensiRisposta }) consensi: ConsensiRisposta;
  @ApiProperty({ type: ModuloRisposta, nullable: true, description: "Il modulo più recente, se c'è" })
  ultimoModulo: ModuloRisposta | null;
  @ApiProperty({ type: [BambinoRisposta], required: false, description: "Presente solo nella scheda della famiglia" })
  bambini?: BambinoRisposta[];
}

export class NotaSanitariaRisposta {
  @ApiProperty({ type: String }) id: string;
  @ApiProperty({ type: String, nullable: true, description: "Vuoto se la famiglia non dà il consenso" }) testo: string | null;
  @ApiProperty({ type: String }) creatoIl: string;
}

export class DatiSanitariRisposta {
  @ApiProperty({ type: Boolean, description: "Il consenso effettivo alle informazioni sulla salute" }) consenso: boolean;
  @ApiProperty({ type: [NotaSanitariaRisposta] }) note: NotaSanitariaRisposta[];
}

type FamigliaConConsensi = Famiglia & { consensi: Caselle; bambini?: Bambino[]; moduli_consenso?: ModuloConsenso[] };

export function famigliaRisposta(famiglia: FamigliaConConsensi): FamigliaRisposta {
  const moduli = [...(famiglia.moduli_consenso ?? [])].sort((a, b) => b.firmato_il.getTime() - a.firmato_il.getTime());
  const ultimo = moduli[0];
  return {
    id: famiglia.id,
    codice: famiglia.codice,
    genitoreTutore: famiglia.genitore_tutore,
    villaggio: famiglia.villaggio,
    distretto: famiglia.distretto,
    creatoIl: famiglia.creato_il.toISOString(),
    consensi: { ...famiglia.consensi },
    ultimoModulo: ultimo
      ? { id: ultimo.id, firmatoIl: ultimo.firmato_il.toISOString().slice(0, 10), raccoltoDa: ultimo.raccolto_da }
      : null,
    ...(famiglia.bambini ? { bambini: famiglia.bambini.map(bambinoRisposta) } : {}),
  };
}

export function bambinoRisposta(bambino: Bambino): BambinoRisposta {
  return {
    id: bambino.id,
    codice: bambino.codice,
    nome: bambino.nome,
    cognome: bambino.cognome,
    dataNascita: bambino.data_nascita.toISOString().slice(0, 10),
    villaggio: bambino.villaggio,
    scuola: bambino.scuola,
    classe: bambino.classe,
    storia: bambino.storia,
    stato: bambino.stato,
    uscitoIl: bambino.uscito_il ? bambino.uscito_il.toISOString().slice(0, 10) : null,
    motivoUscita: bambino.motivo_uscita,
    creatoIl: bambino.creato_il.toISOString(),
  };
}
