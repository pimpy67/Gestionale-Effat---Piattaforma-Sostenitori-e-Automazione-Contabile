import type { ConfigService } from "@nestjs/config";
import type { CodaLavori } from "../../comune/coda/coda-lavori";
import type { InvioEmail, Postino } from "../notifiche/applicazione/invio-email";
import type { RepositoryRichieste } from "../richieste/dati/repository-richieste";
import { AvvisoTecnico } from "../server/avviso-tecnico";
import { type ArchivioCopie, CopiaNonRiuscita } from "./archivio-copie";
import { CopiaNotturna } from "./copia-notturna";

const ANNA = { id: "u1", nome: "Anna", email: "anna@esempio.invalid" };

function prepara({ errore, sviluppatore, attivo = true }: { errore?: Error; sviluppatore?: string; attivo?: boolean } = {}) {
  const finti = {
    pianifica: jest.fn(),
    copia: jest.fn(async () => {
      if (errore) throw errore;
    }),
    invia: jest.fn(),
    consegna: jest.fn(),
  };
  const config = { get: (nome: string) => (nome === "EMAIL_SVILUPPATORE" ? sviluppatore : undefined) } as ConfigService;
  const notturna = new CopiaNotturna(
    { pianifica: finti.pianifica } as unknown as CodaLavori,
    { copia: finti.copia, attivo: () => attivo } as unknown as ArchivioCopie,
    new AvvisoTecnico({ amministratori: async () => [ANNA] } as unknown as RepositoryRichieste, { invia: finti.invia } as InvioEmail, { consegna: finti.consegna } as Postino, config),
    config,
  );
  Object.assign(notturna, { logger: { log: jest.fn(), error: jest.fn(), warn: jest.fn() } });
  return { notturna, ...finti };
}
const guasto = new CopiaNonRiuscita("Operazione non riuscita: l'invio della copia.", { cause: "segreto-nel-dettaglio" });

describe("copia notturna (NFR-04, cap. 13.3)", () => {
  it("riuscita: nessuna email", async () => {
    const { notturna, invia, consegna } = prepara({ sviluppatore: "dev@esempio.invalid" });
    await notturna.esegui(false);
    expect([invia.mock.calls, consegna.mock.calls]).toEqual([[], []]);
  });

  it("al primo errore lascia riprovare la coda, senza avvisare", async () => {
    const { notturna, invia } = prepara({ errore: guasto });
    await expect(notturna.esegui(false)).rejects.toBe(guasto);
    expect(invia).not.toHaveBeenCalled();
  });

  it("al secondo avvisa amministratori e sviluppatore, senza i dettagli tecnici", async () => {
    const { notturna, invia, consegna } = prepara({ errore: guasto, sviluppatore: "dev@esempio.invalid" });
    await notturna.esegui(true);
    expect(invia).toHaveBeenCalledWith(expect.objectContaining({ indirizzo: ANNA.email, modello: "copia-non-riuscita", destinatario: { utenteId: "u1" } }));
    expect(consegna).toHaveBeenCalledWith(expect.objectContaining({ indirizzo: "dev@esempio.invalid" }));
    expect(JSON.stringify([invia.mock.calls, consegna.mock.calls])).not.toContain("segreto-nel-dettaglio");
    expect(JSON.stringify(invia.mock.calls)).toContain("l'invio della copia");
  });

  it("lo sviluppatore che è anche amministratore riceve un'email sola", async () => {
    const { notturna, invia, consegna } = prepara({ errore: guasto, sviluppatore: "Anna@esempio.invalid" });
    await notturna.esegui(true);
    expect([invia.mock.calls.length, consegna.mock.calls.length]).toEqual([1, 0]);
  });

  it("senza destinazione resta spenta; con la destinazione ha due ore e un secondo tentativo", async () => {
    const spenta = prepara({ attivo: false });
    await spenta.notturna.avvia();
    expect(spenta.pianifica).not.toHaveBeenCalled();
    const accesa = prepara();
    await accesa.notturna.avvia();
    expect(accesa.pianifica).toHaveBeenCalledWith("copia-notturna", "30 1 * * *", expect.any(Function), { durataMassima: 7200, tentativi: 1, attesa: 3600 });
  });
});
