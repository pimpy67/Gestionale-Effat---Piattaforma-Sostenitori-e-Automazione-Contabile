import { Injectable, Logger } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import { EmailDaInviare, Postino } from "../applicazione/invio-email";

const INDIRIZZO_API = "https://api.brevo.com/v3/smtp/email";
const TEMPO_MASSIMO = 10_000; // cap. 13.3

// Postino di produzione: spedisce con l'API di Brevo (cap. 9 e 13.3, DIP-05).
// Nei log e negli errori non finiscono mai la chiave, l'indirizzo o il testo dell'email.
@Injectable()
export class PostinoBrevo extends Postino {
  private readonly logger = new Logger("Postino");
  private readonly chiave: string;
  private readonly mittente: { name?: string; email: string };

  constructor(config: ConfigService) {
    super();
    this.chiave = config.getOrThrow<string>("BREVO_CHIAVE_API");
    this.mittente = leggiMittente(config.get<string>("EMAIL_MITTENTE") ?? "");
  }

  async consegna(email: EmailDaInviare): Promise<void> {
    // ".invalid" non esiste per definizione (RFC 2606): sono le persone inventate degli esempi. Un invio respinto rovinerebbe la reputazione del mittente.
    if (email.indirizzo.toLowerCase().endsWith(".invalid")) return this.logger.log(`Email "${email.modello}" per un indirizzo di prova: non spedita.`);
    const risposta = await fetch(INDIRIZZO_API, {
      method: "POST",
      headers: { "api-key": this.chiave, "Content-Type": "application/json", Accept: "application/json" },
      body: JSON.stringify({
        sender: this.mittente,
        to: [{ email: email.indirizzo }],
        subject: email.oggetto,
        textContent: email.testo,
        htmlContent: testoInHtml(email.testo), // Brevo lo richiede sempre
        tags: [email.modello],
      }),
      signal: AbortSignal.timeout(TEMPO_MASSIMO),
    });
    if (!risposta.ok) throw new Error(`Brevo ha risposto ${risposta.status} (${await codiceErrore(risposta)})`);
    await risposta.body?.cancel();
    this.logger.log(`Email "${email.modello}" consegnata a Brevo.`);
  }
}

// EMAIL_MITTENTE: "Nome <indirizzo>" oppure solo l'indirizzo.
export function leggiMittente(valore: string): { name?: string; email: string } {
  const [, nome, traParentesi] = valore.trim().match(/^(.*)<([^<>]+)>$/) ?? [];
  const email = (traParentesi ?? valore).trim();
  if (!/^[^\s@<>]+@[^\s@<>]+\.[^\s@<>]+$/.test(email)) {
    throw new Error('Con BREVO_CHIAVE_API serve EMAIL_MITTENTE, per esempio "Effatà <noreply@dominio.it>".');
  }
  const name = nome?.trim().replace(/^"(.*)"$/, "$1");
  return name ? { name, email } : { email };
}

// Le email sono di solo testo: qui diventano HTML semplice, con i link cliccabili.
export function testoInHtml(testo: string): string {
  const sicuro = testo.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  const conLink = sicuro.replace(/https?:\/\/(?:(?!&(?:lt|gt|quot);)\S)*(?!&(?:lt|gt|quot);)[^\s.,;:!?)]/g, (url) => `<a href="${url}">${url}</a>`);
  return `<!DOCTYPE html><html lang="it"><body style="font-family:sans-serif;font-size:16px;line-height:1.5">${conLink.replace(/\r?\n/g, "<br>\n")}</body></html>`;
}

// Solo il codice (es. "unauthorized"): il messaggio di Brevo può contenere l'indirizzo della persona.
async function codiceErrore(risposta: Response): Promise<string> {
  const corpo = (await risposta.json().catch(() => null)) as { code?: unknown } | null;
  return typeof corpo?.code === "string" && /^[a-z_]{1,40}$/.test(corpo.code) ? corpo.code : "nessun codice";
}
