import { ConfigService } from "@nestjs/config";
import Stripe from "stripe";
import { FirmaNonValida, PagamentiNonDisponibili } from "../applicazione/pagamenti";
import { PagamentiStripe } from "./pagamenti-stripe";

// Chiavi inventate: nessuna chiamata esce da qui.
const CHIAVE = ["sk", "test", "inventata"].join("_");
const SEGRETO = "whsec_inventato";
const crea = (variabili: Record<string, string>) => new PagamentiStripe(new ConfigService(variabili));
const evento = (type: string) => Buffer.from(JSON.stringify({ id: "evt_1", object: "event", type, data: { object: { id: "cs_test_1", metadata: { origine: "x" } } } }));
const firma = (corpo: Buffer, segreto = SEGRETO) => new Stripe(CHIAVE).webhooks.generateTestHeaderString({ payload: corpo.toString(), secret: segreto });

describe("Stripe (cap. 13.3)", () => {
  const acceso = crea({ STRIPE_CHIAVE_SEGRETA: CHIAVE, STRIPE_SEGRETO_WEBHOOK: SEGRETO });

  it("accetta una notifica firmata e ignora gli altri eventi", () => {
    for (const tipo of ["checkout.session.completed", "checkout.session.async_payment_succeeded"]) {
      expect(acceso.daNotifica(evento(tipo), firma(evento(tipo)))).toEqual({ id: "cs_test_1", metadati: { origine: "x" } });
    }
    expect(acceso.daNotifica(evento("charge.refunded"), firma(evento("charge.refunded")))).toBeNull();
  });
  it("rifiuta firme sbagliate, di un altro segreto o di un corpo cambiato", () => {
    const corpo = evento("checkout.session.completed");
    expect(() => acceso.daNotifica(corpo, "t=1,v1=finta")).toThrow(FirmaNonValida);
    expect(() => acceso.daNotifica(corpo, firma(corpo, "whsec_altro"))).toThrow(FirmaNonValida);
    expect(() => acceso.daNotifica(Buffer.from(corpo.toString().replace("cs_test_1", "cs_test_2")), firma(corpo))).toThrow(FirmaNonValida);
  });
  it("senza chiave, o con una chiave vera fuori dal server, la carta è spenta", async () => {
    for (const chiave of ["", ["sk", "live", "inventata"].join("_")]) {
      const spento = crea({ STRIPE_CHIAVE_SEGRETA: chiave, STRIPE_SEGRETO_WEBHOOK: SEGRETO, NODE_ENV: "development" });
      expect(spento.attivi).toBe(false);
      await expect(spento.leggi("cs_test_1")).rejects.toThrow(PagamentiNonDisponibili);
      expect(() => spento.daNotifica(Buffer.from("{}"), "x")).toThrow(PagamentiNonDisponibili);
      expect(await spento.concluseDal(new Date())).toEqual([]);
    }
  });
});
