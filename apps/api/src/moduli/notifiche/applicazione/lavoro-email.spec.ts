import { CifraturaSegreti } from "../../../comune/sicurezza/cifratura-segreti";
import type { CodaLavori } from "../../../comune/coda/coda-lavori";
import type { RepositoryEmail } from "../dati/repository-email";
import { LavoroEmail } from "./lavoro-email";

// I tentativi sono provati sul database vero in test/email.e2e-spec.ts; qui i casi rari.
describe("LavoroEmail", () => {
  const cifratura = new CifraturaSegreti("chiave-di-prova");
  const lavoro = { id: "1", tentativo: 1, cifrata: cifratura.cifra('{"testo":"ciao"}') };
  const repository = { daConsegnare: jest.fn(), segnaInviata: jest.fn(), rimettiInCoda: jest.fn(), segnaErrore: jest.fn() };
  const postino = { consegna: jest.fn() };
  const servizio = new LavoroEmail({} as CodaLavori, repository as unknown as RepositoryEmail, postino, cifratura);
  beforeEach(() => {
    jest.resetAllMocks();
    jest.spyOn(servizio["logger"], "error").mockImplementation();
    repository.daConsegnare.mockResolvedValue(true);
  });

  it("non rispedisce un'email già consegnata", async () => {
    repository.daConsegnare.mockResolvedValue(false);
    await servizio.consegna(lavoro);
    expect(postino.consegna).not.toHaveBeenCalled();
  });

  it("se il registro non si aggiorna dopo la consegna, non la rispedisce", async () => {
    repository.segnaInviata.mockRejectedValue(new Error("database spento"));
    await expect(servizio.consegna(lavoro)).resolves.toBeUndefined();
    expect(repository.rimettiInCoda).not.toHaveBeenCalled();
  });

  it("se il database non risponde dopo una consegna fallita, il lavoro resta alla coda", async () => {
    postino.consegna.mockRejectedValue(new Error("Brevo ha risposto 500"));
    repository.rimettiInCoda.mockRejectedValue(new Error("database spento"));
    await expect(servizio.consegna(lavoro)).rejects.toThrow("database spento");
  });

  it("con una chiave cambiata non consegna niente e conta il tentativo", async () => {
    await servizio.consegna({ ...lavoro, cifrata: new CifraturaSegreti("altra").cifra("{}") });
    expect(postino.consegna).not.toHaveBeenCalled();
    expect(repository.rimettiInCoda).toHaveBeenCalledWith(expect.objectContaining({ tentativo: 2 }), 60);
  });
});
