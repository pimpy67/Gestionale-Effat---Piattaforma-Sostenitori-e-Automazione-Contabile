import { componi, email, erroriModello, MODELLI, type Modello, parole } from "./modelli";

describe("testi delle email (FR-IMP-01)", () => {
  it.each(Object.keys(MODELLI) as Modello[])("%s: il modello iniziale rispetta le sue regole", (modello) => {
    expect(erroriModello(modello, MODELLI[modello])).toEqual([]);
  });

  it("una parola senza valore non lascia righe vuote, e un valore non viene interpretato", () => {
    expect(componi({ oggetto: "Per {{nome}}", testo: "Ciao {{nome}},\n\n{{crediti}}\n\nFine {{ link }}" }, { nome: "", link: "{{nome}}$&" })).toEqual({ oggetto: "Per", testo: "Ciao,\n\nFine {{nome}}$&" });
  });

  it("l'oggetto resta su una riga anche se un valore va a capo", () => {
    expect(email("adozione-chiusa", { nome: "Mario", bambino: "Grace\r\nBcc: x", link: "l" }).oggetto).toBe("Grazie per quello che hai fatto per Grace Bcc: x");
  });

  it("rifiuta un testo senza il link, con una parola sconosciuta o con le graffe aperte", () => {
    const { oggetto } = MODELLI["conferma-email"];
    expect(erroriModello("conferma-email", { oggetto, testo: "Ciao {{nome}}" })).toEqual([{ campo: "testo", messaggio: "Nel testo deve restare {{link}}." }]);
    expect(erroriModello("conferma-email", { oggetto: "Per {{cognome}}", testo: "{{link}}" })).toEqual([{ campo: "oggetto", messaggio: "Il gestionale non conosce {{cognome}}." }]);
    expect(erroriModello("conferma-email", { oggetto, testo: "{{link}} {{nome}" })).toEqual([{ campo: "testo", messaggio: "Controlla le doppie graffe: ne manca una." }]);
    expect(parole(MODELLI["conferma-email"])).toEqual(["nome", "link"]);
  });
});
