import { Injectable } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";

// Il conto su cui arrivano i bonifici. Senza IBAN il bonifico resta spento e il resto del gestionale funziona.
@Injectable()
export class ImpostazioniDonazioni {
  readonly iban: string | null;
  readonly intestatario: string;
  readonly urlApp: string;

  constructor(config: ConfigService) {
    this.iban = config.get<string>("ASSOCIAZIONE_IBAN")?.replace(/\s/g, "").toUpperCase() || null;
    this.intestatario = config.get<string>("ASSOCIAZIONE_INTESTATARIO") || "Effatà Italia ODV";
    this.urlApp = String(config.getOrThrow("APP_URL")).replace(/\/+$/, "");
  }
}
