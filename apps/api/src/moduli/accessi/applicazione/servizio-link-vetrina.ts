import { BadRequestException, Injectable } from "@nestjs/common";
import { dopo, GIORNO, Orologio } from "../../../comune/orologio/orologio";
import { RepositoryImpostazioni } from "../../impostazioni/dati/repository-impostazioni";
import { RepositoryLinkVetrina } from "../dati/repository-link-vetrina";
import { ImpostazioniAccessi } from "./impostazioni-accessi";
import { generaToken, impronta } from "./segreti";
import { ServizioSessioni, SessioneAperta } from "./servizio-sessioni";

// Il link diretto alla vetrina: chi ce l'ha entra come ospite, senza email (FR-REG-08).
@Injectable()
export class ServizioLinkVetrina {
  constructor(
    private readonly link: RepositoryLinkVetrina,
    private readonly sessioni: ServizioSessioni,
    private readonly impostazioni: ImpostazioniAccessi,
    private readonly regole: RepositoryImpostazioni,
    private readonly orologio: Orologio,
  ) {}

  async scadenza(): Promise<Date | null> {
    return (await this.link.attivo(this.orologio.adesso()))?.scade_il ?? null;
  }

  // L'indirizzo si può copiare solo adesso: nel database resta l'impronta. Il token sta dopo "#", così non finisce nei registri del server.
  async crea(autoreId: string): Promise<{ indirizzo: string; scadeIl: Date }> {
    const adesso = this.orologio.adesso();
    const token = generaToken();
    const { ospiteDurata } = await this.regole.leggi();
    const { scade_il } = await this.link.crea(impronta(token), dopo(adesso, ospiteDurata * GIORNO), autoreId, adesso);
    return { indirizzo: `${this.impostazioni.urlApp}/entra#${token}`, scadeIl: scade_il };
  }

  spegni(): Promise<void> {
    return this.link.spegni(this.orologio.adesso());
  }

  async entra(token: string): Promise<SessioneAperta> {
    const ospite = await this.link.entra(impronta(token), this.orologio.adesso());
    if (!ospite) throw new BadRequestException("Il link non è più valido: chiedine uno nuovo a chi te l'ha mandato.");
    return this.sessioni.apriPerOspite(ospite);
  }
}
