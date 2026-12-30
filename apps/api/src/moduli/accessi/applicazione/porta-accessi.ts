import { ForbiddenException, Injectable } from "@nestjs/common";
import { RepositoryImpostazioni } from "../../impostazioni/dati/repository-impostazioni";
import { normalizzaEmail } from "./segreti";

// Finché l'area riservata non è aperta entrano solo gli amministratori e le email invitate (FR-REG-07).
@Injectable()
export class PortaAccessi {
  constructor(private readonly impostazioni: RepositoryImpostazioni) {}

  async aperta(): Promise<boolean> {
    return (await this.impostazioni.leggi()).accessiAperti;
  }

  async puoEntrare(email: string, ruoli: readonly string[] = []): Promise<boolean> {
    if (ruoli.includes("amministratore")) return true;
    const { accessiAperti, invitati } = await this.impostazioni.leggi();
    return accessiAperti || invitati.includes(normalizzaEmail(email));
  }

  async controlla(email: string, ruoli: readonly string[] = []): Promise<void> {
    if (!(await this.puoEntrare(email, ruoli))) {
      throw new ForbiddenException("Stiamo preparando l'area riservata: per ora entra solo chi è stato invitato.");
    }
  }
}
