import { Injectable, Logger, OnApplicationBootstrap } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import { randomBytes } from "node:crypto";
import { RepositoryUtenti } from "../dati/repository-utenti";
import { CifraturaPassword } from "./porte";
import { normalizzaEmail } from "./segreti";
import { ServizioPassword } from "./servizio-password";

// Primo amministratore (FR-REG-06). Alla prima accensione, se non esiste ancora un amministratore
// e ADMIN_EMAIL è impostata, crea l'account con email già confermata e manda il link per scegliere la password.
// La password non passa mai dalla configurazione: nessuno la conosce finché non la sceglie dal link.
@Injectable()
export class PrimoAmministratore implements OnApplicationBootstrap {
  private readonly log = new Logger(PrimoAmministratore.name);

  constructor(
    private readonly config: ConfigService,
    private readonly utenti: RepositoryUtenti,
    private readonly cifratura: CifraturaPassword,
    private readonly password: ServizioPassword,
  ) {}

  async onApplicationBootstrap(): Promise<void> {
    const emailImpostata = this.config.get<string>("ADMIN_EMAIL")?.trim();
    if (!emailImpostata) return;
    if (await this.utenti.esisteAmministratore()) return;

    const nome = this.config.get<string>("ADMIN_NOME")?.trim();
    const cognome = this.config.get<string>("ADMIN_COGNOME")?.trim();
    if (!nome || !cognome) {
      throw new Error("Per il primo amministratore servono ADMIN_NOME e ADMIN_COGNOME insieme ad ADMIN_EMAIL.");
    }

    const email = normalizzaEmail(emailImpostata);
    // Hash di una password casuale che nessuno conosce: riempie il campo, la vera si sceglie dal link.
    const hashPassword = await this.cifratura.calcola(randomBytes(48).toString("base64url"));
    await this.utenti.creaAmministratore({ email, nome, cognome, hashPassword }, new Date());
    this.log.log("Primo amministratore creato.");

    // Se l'invio fallisce, l'account resta: il link si chiede con “Password dimenticata”.
    try {
      await this.password.richiediRecupero(email);
      this.log.log("Link per scegliere la password del primo amministratore inviato.");
    } catch (errore) {
      this.log.error(`Link per la password non inviato: ${(errore as Error).message}. Usare “Password dimenticata”.`);
    }
  }
}
