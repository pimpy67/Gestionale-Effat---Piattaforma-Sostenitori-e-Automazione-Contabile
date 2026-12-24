import { ConfigService } from "@nestjs/config";
import { PrimoAmministratore } from "./primo-amministratore";

// Primo amministratore (FR-REG-06): test con dipendenze finte.
function costruisci(valori: Record<string, string | undefined>, esisteGia = false) {
  const config = { get: (chiave: string) => valori[chiave] } as unknown as ConfigService;
  const utenti = {
    esisteAmministratore: jest.fn().mockResolvedValue(esisteGia),
    creaAmministratore: jest.fn().mockResolvedValue(undefined),
  };
  const cifratura = { calcola: jest.fn().mockResolvedValue("hash-casuale") };
  const password = { richiediRecupero: jest.fn().mockResolvedValue(undefined) };
  const servizio = new PrimoAmministratore(config, utenti as never, cifratura as never, password as never);
  return { servizio, utenti, cifratura, password };
}

describe("PrimoAmministratore (FR-REG-06)", () => {
  it("non fa nulla se ADMIN_EMAIL non è impostata", async () => {
    const { servizio, utenti, password } = costruisci({});
    await servizio.onApplicationBootstrap();
    expect(utenti.creaAmministratore).not.toHaveBeenCalled();
    expect(password.richiediRecupero).not.toHaveBeenCalled();
  });

  it("non crea nulla se esiste già un amministratore", async () => {
    const { servizio, utenti, password } = costruisci(
      { ADMIN_EMAIL: "a@b.it", ADMIN_NOME: "Andrea", ADMIN_COGNOME: "Pavan" },
      true,
    );
    await servizio.onApplicationBootstrap();
    expect(utenti.creaAmministratore).not.toHaveBeenCalled();
    expect(password.richiediRecupero).not.toHaveBeenCalled();
  });

  it("chiede nome e cognome insieme all'email", async () => {
    const { servizio, utenti } = costruisci({ ADMIN_EMAIL: "a@b.it" });
    await expect(servizio.onApplicationBootstrap()).rejects.toThrow("ADMIN_NOME e ADMIN_COGNOME");
    expect(utenti.creaAmministratore).not.toHaveBeenCalled();
  });

  it("crea l'amministratore con email normalizzata, senza password in chiaro, e invia il link", async () => {
    const { servizio, utenti, cifratura, password } = costruisci({
      ADMIN_EMAIL: "  Effataitalia@Gmail.com ",
      ADMIN_NOME: "Andrea",
      ADMIN_COGNOME: "Pavan",
    });
    await servizio.onApplicationBootstrap();

    expect(cifratura.calcola).toHaveBeenCalledTimes(1);
    const password_casuale = cifratura.calcola.mock.calls[0][0] as string;
    expect(password_casuale.length).toBeGreaterThanOrEqual(64);

    expect(utenti.creaAmministratore).toHaveBeenCalledWith(
      { email: "effataitalia@gmail.com", nome: "Andrea", cognome: "Pavan", hashPassword: "hash-casuale" },
      expect.any(Date),
    );
    expect(password.richiediRecupero).toHaveBeenCalledWith("effataitalia@gmail.com");
  });

  it("se l'invio del link fallisce, l'account resta e l'avvio non si interrompe", async () => {
    const { servizio, utenti, password } = costruisci({
      ADMIN_EMAIL: "effataitalia@gmail.com",
      ADMIN_NOME: "Andrea",
      ADMIN_COGNOME: "Pavan",
    });
    password.richiediRecupero.mockRejectedValue(new Error("SMTP non raggiungibile"));
    await expect(servizio.onApplicationBootstrap()).resolves.toBeUndefined();
    expect(utenti.creaAmministratore).toHaveBeenCalledTimes(1);
  });
});
