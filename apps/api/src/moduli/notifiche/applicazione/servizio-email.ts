import { Injectable } from "@nestjs/common";
import { CifraturaSegreti } from "../../../comune/sicurezza/cifratura-segreti";
import { RepositoryImpostazioni } from "../../impostazioni/dati/repository-impostazioni";
import { componi } from "../dominio/modelli";
import { RepositoryEmail } from "../dati/repository-email";
import { EmailDaInviare, InvioEmail } from "./invio-email";

// Registra l'email e la mette in coda: la consegna LavoroEmail, nel worker. Chi ha fatto la richiesta
// non aspetta il fornitore, e il tempo di risposta non rivela se un'email è registrata (SOS-01 AC-05).
// In coda l'email è cifrata, perché il testo contiene i link monouso.
@Injectable()
export class ServizioEmail extends InvioEmail {
  constructor(
    private readonly repository: RepositoryEmail,
    private readonly cifratura: CifraturaSegreti,
    private readonly impostazioni: RepositoryImpostazioni,
  ) {
    super();
  }

  async invia({ valori, ...iniziale }: EmailDaInviare): Promise<void> {
    const scritto = valori ? await this.impostazioni.testoEmail(iniziale.modello) : null;
    const email: EmailDaInviare = scritto ? { ...iniziale, ...componi(scritto, valori!) } : iniziale;
    await this.repository.registraInCoda(email, this.cifratura.cifra(JSON.stringify(email)));
  }
}
