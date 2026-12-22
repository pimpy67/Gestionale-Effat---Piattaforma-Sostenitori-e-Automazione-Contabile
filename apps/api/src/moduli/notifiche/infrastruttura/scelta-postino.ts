import { ConfigService } from "@nestjs/config";
import { Postino } from "../applicazione/invio-email";
import { PostinoLog } from "./postino-log";
import { PostinoSmtp } from "./postino-smtp";

// Con SMTP_HOST nel .env le email vanno all'SMTP (Mailpit in sviluppo); senza, finiscono
// nel log dell'API, come nella CI. Brevo arriverà con M3 come terzo postino.
export function sceltaPostino(config: ConfigService): Postino {
  return config.get("SMTP_HOST") ? new PostinoSmtp(config) : new PostinoLog(config);
}
