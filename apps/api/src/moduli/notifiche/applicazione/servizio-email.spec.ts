import type { RepositoryEmail } from "../dati/repository-email";
import type { EmailDaInviare, Postino } from "./invio-email";
import { ServizioEmail } from "./servizio-email";

const email: EmailDaInviare = { indirizzo: "a@example.org", destinatario: { utenteId: "1" }, modello: "prova", oggetto: "o", testo: "t" };

function prepara(consegna: () => Promise<void>) {
  const repository = { registra: jest.fn().mockResolvedValue("id-1"), segnaInviata: jest.fn().mockResolvedValue(undefined), segnaErrore: jest.fn().mockResolvedValue(undefined) };
  const servizio = new ServizioEmail(repository as unknown as RepositoryEmail, { consegna } as Postino);
  jest.spyOn(servizio["logger"], "error").mockImplementation();
  return { repository, servizio };
}

describe("ServizioEmail", () => {
  it("non fa aspettare il fornitore, ma allo spegnimento finisce la consegna", async () => {
    let finisci!: () => void;
    const { repository, servizio } = prepara(() => new Promise((risolvi) => (finisci = risolvi)));
    await servizio.invia(email); // torna anche se la consegna non è finita
    expect(repository.segnaInviata).not.toHaveBeenCalled();
    const spegnimento = servizio.onModuleDestroy();
    finisci();
    await spegnimento;
    expect(repository.segnaInviata).toHaveBeenCalledWith("id-1");
  });

  it("segna l'errore di consegna senza far fallire l'operazione", async () => {
    const { repository, servizio } = prepara(() => Promise.reject(new Error("Brevo ha risposto 500")));
    await servizio.invia(email);
    await servizio.onModuleDestroy();
    expect(repository.segnaErrore).toHaveBeenCalledWith("id-1");
    expect(repository.segnaInviata).not.toHaveBeenCalled();
  });

  it("se il database non registra l'esito, l'API non si ferma", async () => {
    const { repository, servizio } = prepara(() => Promise.resolve());
    repository.segnaInviata.mockRejectedValue(new Error("database spento"));
    await servizio.invia(email);
    await expect(servizio.onModuleDestroy()).resolves.toBeUndefined();
  });
});
