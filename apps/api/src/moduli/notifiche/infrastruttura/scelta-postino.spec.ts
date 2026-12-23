import { ConfigService } from "@nestjs/config";
import { PostinoBrevo } from "./postino-brevo";
import { PostinoLog } from "./postino-log";
import { PostinoSmtp } from "./postino-smtp";
import { sceltaPostino } from "./scelta-postino";

describe("sceltaPostino", () => {
  it("senza SMTP_HOST scrive le email nel log", () => {
    expect(sceltaPostino(new ConfigService({}))).toBeInstanceOf(PostinoLog);
  });

  it("con la chiave di Brevo spedisce con Brevo", () => {
    expect(sceltaPostino(new ConfigService({ BREVO_CHIAVE_API: "finta", EMAIL_MITTENTE: "a@example.org" }))).toBeInstanceOf(PostinoBrevo);
  });

  it("con Mailpit acceso non usa mai Brevo", () => {
    expect(sceltaPostino(new ConfigService({ SMTP_HOST: "localhost", BREVO_CHIAVE_API: "finta" }))).toBeInstanceOf(PostinoSmtp);
  });

  it("in produzione senza fornitore l'email risulta non consegnata", async () => {
    const postino = sceltaPostino(new ConfigService({ NODE_ENV: "production" }));
    await expect(postino.consegna({ indirizzo: "a@example.org", destinatario: { utenteId: "1" }, modello: "m", oggetto: "o", testo: "t" })).rejects.toThrow("BREVO_CHIAVE_API");
  });

  it("con SMTP_HOST spedisce via SMTP", () => {
    expect(sceltaPostino(new ConfigService({ SMTP_HOST: "localhost", SMTP_PORT: "1025" }))).toBeInstanceOf(PostinoSmtp);
  });
});
