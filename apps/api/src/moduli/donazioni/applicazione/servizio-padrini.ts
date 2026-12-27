import { Injectable } from "@nestjs/common";
import { ErroreValidazione } from "../../../comune/errori/errore-validazione";
import { Orologio } from "../../../comune/orologio/orologio";
import { oggiInItalia } from "../../famiglie/dominio/uscita";
import { type Padrino, RepositoryPadrini } from "../dati/repository-padrini";
import { annualitaIniziali, erroreAnni } from "../dominio/padrini-storici";

export interface Abbinamento {
  sostenitoreId: string;
  codiceBambino: string;
  dal: number;
  ultimoAnnoPagato: number;
  importoCentesimi: number;
  confermatoDallaReferente: boolean;
}

// Collega un padrino storico al suo bambino (AMM-09 AC-04). Gli anni passati non creano donazioni: arrivano da VERIF!CO (M7).
@Injectable()
export class ServizioPadrini {
  constructor(
    private readonly repository: RepositoryPadrini,
    private readonly orologio: Orologio,
  ) {}

  async abbina(dati: Abbinamento, autoreId: string): Promise<Padrino> {
    if (!dati.confermatoDallaReferente) throw new ErroreValidazione([{ campo: "confermatoDallaReferente", messaggio: "Serve la conferma della referente." }]);
    const anno = Number(oggiInItalia(this.orologio.adesso()).slice(0, 4));
    const errore = erroreAnni(dati.dal, dati.ultimoAnnoPagato, anno);
    if (errore) throw new ErroreValidazione([errore]);
    return this.repository.abbina(
      { sostenitoreId: dati.sostenitoreId, codiceBambino: dati.codiceBambino, inizio: new Date(Date.UTC(dati.dal, 0, 1)), importo: dati.importoCentesimi, annualita: annualitaIniziali(dati.ultimoAnnoPagato, anno) },
      autoreId,
    );
  }
}
