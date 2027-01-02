import { ConfigService } from "@nestjs/config";
import type { EmailDaInviare } from "../applicazione/invio-email";
import { PostinoBrevo, leggiMittente, testoInHtml } from "./postino-brevo";

const email: EmailDaInviare = {
  indirizzo: "laura@example.org",
  destinatario: { utenteId: "1" },
  modello: "conferma-email",
  oggetto: "Conferma",
  testo: "Ciao Laura,\nhttps://example.org/conferma-email?token=abc",
};

describe("PostinoBrevo", () => {
  const postino = new PostinoBrevo(new ConfigService({ BREVO_CHIAVE_API: "chiave-finta", EMAIL_MITTENTE: "Effatà <noreply@example.org>" }));
  let chiamata: jest.SpyInstance;
  beforeEach(() => (chiamata = jest.spyOn(globalThis, "fetch")));
  afterEach(() => chiamata.mockRestore());

  it("manda a Brevo mittente, destinatario, oggetto e testo, con la chiave nell'intestazione", async () => {
    chiamata.mockResolvedValue(new Response('{"messageId":"1"}', { status: 201 }));
    await postino.consegna(email);
    const [url, opzioni] = chiamata.mock.calls[0];
    expect(url).toBe("https://api.brevo.com/v3/smtp/email");
    expect(opzioni.headers["api-key"]).toBe("chiave-finta");
    expect(JSON.parse(opzioni.body)).toMatchObject({
      sender: { name: "Effatà", email: "noreply@example.org" },
      to: [{ email: "laura@example.org" }],
      subject: "Conferma",
      textContent: email.testo,
    });
  });

  it("non spedisce agli indirizzi inventati degli esempi", async () => {
    await postino.consegna({ ...email, indirizzo: "paola@esempio.invalid" });
    expect(chiamata).not.toHaveBeenCalled();
  });

  it("segnala un rifiuto con stato e codice, senza dati personali né chiave", async () => {
    chiamata.mockResolvedValue(new Response('{"code":"invalid_parameter","message":"laura@example.org is not valid"}', { status: 400 }));
    await expect(postino.consegna(email)).rejects.toThrow(/^Brevo ha risposto 400 \(invalid_parameter\)$/);
  });

  it("segnala anche una risposta che non è JSON", async () => {
    chiamata.mockResolvedValue(new Response("<html>", { status: 502 }));
    await expect(postino.consegna(email)).rejects.toThrow("Brevo ha risposto 502 (nessun codice)");
  });
});

describe("leggiMittente", () => {
  it("accetta nome e indirizzo, o solo l'indirizzo", () => {
    expect(leggiMittente('"Effatà Italia" <a@example.org>')).toEqual({ name: "Effatà Italia", email: "a@example.org" });
    expect(leggiMittente("a@example.org")).toEqual({ email: "a@example.org" });
  });

  it("rifiuta un mittente mancante o sbagliato", () => {
    for (const valore of ["", "Effatà", "Effatà <>"]) expect(() => leggiMittente(valore)).toThrow("EMAIL_MITTENTE");
  });
});

describe("testoInHtml", () => {
  it("rende cliccabili i link e lascia fuori la punteggiatura", () => {
    expect(testoInHtml("Apri https://example.org/x?a=1&token=b.")).toContain('<a href="https://example.org/x?a=1&amp;token=b">https://example.org/x?a=1&amp;token=b</a>.');
  });

  it("non lascia passare HTML scritto da chi si registra", () => {
    const html = testoInHtml('Ciao <img src=x>, https://example.org/"onclick="x');
    expect(html).not.toContain("<img");
    expect(html).toContain('<a href="https://example.org/">');
  });
});
