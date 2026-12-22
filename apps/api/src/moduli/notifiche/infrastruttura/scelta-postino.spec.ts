import { ConfigService } from "@nestjs/config";
import { PostinoLog } from "./postino-log";
import { PostinoSmtp } from "./postino-smtp";
import { sceltaPostino } from "./scelta-postino";

describe("sceltaPostino", () => {
  it("senza SMTP_HOST scrive le email nel log", () => {
    expect(sceltaPostino(new ConfigService({}))).toBeInstanceOf(PostinoLog);
  });

  it("con SMTP_HOST spedisce via SMTP", () => {
    expect(sceltaPostino(new ConfigService({ SMTP_HOST: "localhost", SMTP_PORT: "1025" }))).toBeInstanceOf(PostinoSmtp);
  });
});
