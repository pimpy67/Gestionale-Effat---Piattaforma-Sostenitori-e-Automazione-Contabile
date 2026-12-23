import { ConfigService } from "@nestjs/config";
import { Postino } from "../applicazione/invio-email";
import { PostinoBrevo } from "./postino-brevo";
import { PostinoLog } from "./postino-log";
import { PostinoSmtp } from "./postino-smtp";

// SMTP_HOST viene per primo: con Mailpit acceso nessuna email esce dal computer, nemmeno se nel
// .env c'è una chiave di Brevo. Sul server c'è solo BREVO_CHIAVE_API. Senza nessuno dei due
// le email finiscono nel log dell'API, come nella CI.
export function sceltaPostino(config: ConfigService): Postino {
  if (config.get("SMTP_HOST")) return new PostinoSmtp(config);
  if (config.get("BREVO_CHIAVE_API")) return new PostinoBrevo(config);
  return new PostinoLog(config);
}
