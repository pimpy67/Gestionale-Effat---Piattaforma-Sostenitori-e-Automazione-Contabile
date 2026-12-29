import { Injectable, Logger } from "@nestjs/common";
import { CodaLavori } from "../../../comune/coda/coda-lavori";
import { dopo, GIORNO, Orologio } from "../../../comune/orologio/orologio";
import { RepositoryImpostazioni } from "../../impostazioni/dati/repository-impostazioni";
import { RepositoryCoseDaFare } from "../dati/repository-cose-da-fare";

// Una voce presa in carico e ferma da 30 giorni, o da quelli scelti nelle impostazioni, torna libera per gli altri (VOL-03 AC-06).
@Injectable()
export class PreseInCarico {
  private readonly logger = new Logger("Cose da fare");

  constructor(
    private readonly coda: CodaLavori,
    private readonly repository: RepositoryCoseDaFare,
    private readonly orologio: Orologio,
    private readonly impostazioni: RepositoryImpostazioni,
  ) {}

  async avvia(): Promise<void> {
    await this.coda.pianifica("prese-in-carico", "0 7 * * *", async () => void (await this.controlla()));
  }

  async controlla(): Promise<number> {
    const { giorniPresaInCarico } = await this.impostazioni.leggi();
    let liberate = 0;
    for (const i of await this.repository.ferme(dopo(this.orologio.adesso(), -giorniPresaInCarico * GIORNO))) {
      const cosa = [i.richiesta?.titolo ?? i.categoria.nome, i.richiesta?.codice && `(${i.richiesta.codice})`].filter(Boolean).join(" ");
      const chi = [i.incaricato?.nome, i.incaricato?.cognome].filter(Boolean).join(" ") || "Un volontario";
      if (await this.repository.libera(i.id, i.presa_in_carico_il!, `${chi} aveva preso in carico “${cosa}”: dopo ${giorniPresaInCarico} giorni senza novità è di nuovo libera.`)) liberate++;
    }
    if (liberate) this.logger.log(`Prese in carico scadute: ${liberate}.`);
    return liberate;
  }
}
