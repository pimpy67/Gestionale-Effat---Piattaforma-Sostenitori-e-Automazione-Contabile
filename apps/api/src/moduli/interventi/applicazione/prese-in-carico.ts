import { Injectable, Logger } from "@nestjs/common";
import { CodaLavori } from "../../../comune/coda/coda-lavori";
import { dopo, GIORNO, Orologio } from "../../../comune/orologio/orologio";
import { RepositoryCoseDaFare } from "../dati/repository-cose-da-fare";
import { GIORNI_PRESA_IN_CARICO } from "../dominio/cose-da-fare";

// Una voce presa in carico e ferma da 30 giorni torna libera per gli altri (VOL-03 AC-06).
@Injectable()
export class PreseInCarico {
  private readonly logger = new Logger("Cose da fare");

  constructor(
    private readonly coda: CodaLavori,
    private readonly repository: RepositoryCoseDaFare,
    private readonly orologio: Orologio,
  ) {}

  async avvia(): Promise<void> {
    await this.coda.pianifica("prese-in-carico", "0 7 * * *", async () => void (await this.controlla()));
  }

  async controlla(): Promise<number> {
    let liberate = 0;
    for (const i of await this.repository.ferme(dopo(this.orologio.adesso(), -GIORNI_PRESA_IN_CARICO * GIORNO))) {
      const cosa = [i.richiesta?.titolo ?? i.categoria.nome, i.richiesta?.codice && `(${i.richiesta.codice})`].filter(Boolean).join(" ");
      const chi = [i.incaricato?.nome, i.incaricato?.cognome].filter(Boolean).join(" ") || "Un volontario";
      if (await this.repository.libera(i.id, i.presa_in_carico_il!, `${chi} aveva preso in carico “${cosa}”: dopo ${GIORNI_PRESA_IN_CARICO} giorni senza novità è di nuovo libera.`)) liberate++;
    }
    if (liberate) this.logger.log(`Prese in carico scadute: ${liberate}.`);
    return liberate;
  }
}
