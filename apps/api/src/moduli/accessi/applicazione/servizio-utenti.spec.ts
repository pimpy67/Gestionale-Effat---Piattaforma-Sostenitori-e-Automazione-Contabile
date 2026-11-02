import { ConflictException } from "@nestjs/common";
import type { Ruolo } from "@prisma/client";
import { ErroreValidazione } from "../../../comune/errori/errore-validazione";
import type { RepositoryUtenti, UtenteCompleto } from "../dati/repository-utenti";
import type { ServizioSessioni } from "./servizio-sessioni";
import { ServizioUtenti } from "./servizio-utenti";

function utente(ruoli: Ruolo[], permessi: string[] = [], stato: UtenteCompleto["stato"] = "attivo"): UtenteCompleto {
  return {
    id: "0190f000-0000-7000-8000-000000000001",
    nome: "Vera",
    cognome: "Esempio",
    email: "vera@esempio.invalid",
    email_confermata_il: new Date(),
    hash_password: "x",
    stato,
    totp_segreto: null,
    totp_attivato_il: null,
    tentativi_falliti: 0,
    bloccato_fino_al: null,
    telegram_id: null,
    ultimo_accesso_il: null,
    creato_il: new Date(),
    aggiornato_il: new Date(),
    ruoli: ruoli.map((ruolo) => ({ ruolo })),
    permessi: permessi.map((azione) => ({ azione })),
  };
}

// Repository e sessioni finti (cap. 14.3): si provano le regole senza database.
function prepara(iniziale: UtenteCompleto, amministratoriAttivi = 2) {
  const repository = {
    trovaPerId: jest.fn().mockResolvedValue(iniziale),
    contaAmministratoriAttivi: jest.fn().mockResolvedValue(amministratoriAttivi),
    impostaRuoliEPermessi: jest.fn().mockResolvedValue(undefined),
    cambiaStato: jest.fn().mockResolvedValue(undefined),
  };
  const sessioni = { chiudiTutte: jest.fn().mockResolvedValue(undefined) };
  const servizio = new ServizioUtenti(repository as unknown as RepositoryUtenti, sessioni as unknown as ServizioSessioni);
  return { servizio, repository, sessioni };
}

const AUTORE = "0190f000-0000-7000-8000-0000000000aa";

describe("ServizioUtenti (AMM-08, FR-RUO-01)", () => {
  it("non toglie il ruolo all'ultimo amministratore (AMM-08 AC-04)", async () => {
    const { servizio, repository } = prepara(utente(["amministratore"]), 1);
    await expect(servizio.modifica(AUTORE, "id", { ruoli: [] })).rejects.toBeInstanceOf(ConflictException);
    expect(repository.impostaRuoliEPermessi).not.toHaveBeenCalled();
  });

  it("toglie il ruolo di amministratore se ne resta un altro, e chiude le sessioni", async () => {
    const { servizio, repository, sessioni } = prepara(utente(["amministratore", "simpatizzante"]), 2);
    await servizio.modifica(AUTORE, "id", { ruoli: [] });
    expect(repository.impostaRuoliEPermessi).toHaveBeenCalledWith(
      "id",
      { ruoli: { aggiungi: [], togli: ["amministratore"] }, permessi: undefined },
      [{ autoreId: AUTORE, campo: "ruoli", prima: "amministratore, simpatizzante", dopo: "simpatizzante" }],
    );
    expect(sessioni.chiudiTutte).toHaveBeenCalledWith({ utenteId: "id" });
  });

  it("non tocca simpatizzante e sostenitore, che non si assegnano a mano", async () => {
    const { servizio, repository } = prepara(utente(["sostenitore"]));
    await servizio.modifica(AUTORE, "id", { ruoli: ["volontario"] });
    expect(repository.impostaRuoliEPermessi.mock.calls[0][1].ruoli).toEqual({ aggiungi: ["volontario"], togli: [] });
  });

  it("abilita le azioni solo a un volontario", async () => {
    const { servizio } = prepara(utente(["simpatizzante"]));
    await expect(servizio.modifica(AUTORE, "id", { permessi: ["carica_prove"] })).rejects.toBeInstanceOf(ErroreValidazione);
  });

  it("registra il cambio dei permessi senza chiudere le sessioni (la revoca vale già alla richiesta dopo)", async () => {
    const { servizio, repository, sessioni } = prepara(utente(["volontario"], ["carica_prove"]));
    await servizio.modifica(AUTORE, "id", { permessi: ["carica_prove", "aggiorna_schede"] });
    expect(repository.impostaRuoliEPermessi.mock.calls[0][2]).toEqual([
      { autoreId: AUTORE, campo: "permessi", prima: "carica_prove", dopo: "aggiorna_schede, carica_prove" },
    ]);
    expect(sessioni.chiudiTutte).not.toHaveBeenCalled();
  });

  it("togliendo il ruolo di volontario toglie anche i suoi permessi", async () => {
    const { servizio, repository } = prepara(utente(["volontario"], ["carica_prove"]));
    await servizio.modifica(AUTORE, "id", { ruoli: [] });
    expect(repository.impostaRuoliEPermessi.mock.calls[0][1].permessi).toEqual([]);
  });

  it("non scrive nulla se non cambia nulla", async () => {
    const { servizio, repository } = prepara(utente(["volontario"], ["carica_prove"]));
    await servizio.modifica(AUTORE, "id", { ruoli: ["volontario"], permessi: ["carica_prove"] });
    expect(repository.impostaRuoliEPermessi).not.toHaveBeenCalled();
  });

  it("non disattiva l'unico amministratore", async () => {
    const { servizio, repository } = prepara(utente(["amministratore"]), 1);
    await expect(servizio.disattiva(AUTORE, "id")).rejects.toBeInstanceOf(ConflictException);
    expect(repository.cambiaStato).not.toHaveBeenCalled();
  });

  it("disattivando un account chiude tutte le sue sessioni (FR-REG-02, cap. 13.1)", async () => {
    const { servizio, repository, sessioni } = prepara(utente(["sostenitore"]));
    await servizio.disattiva(AUTORE, "id");
    expect(repository.cambiaStato).toHaveBeenCalledWith("id", "disattivato", { autoreId: AUTORE, campo: "stato", prima: "attivo", dopo: "disattivato" });
    expect(sessioni.chiudiTutte).toHaveBeenCalledWith({ utenteId: "id" });
  });
});
