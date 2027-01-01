import { Injectable, Logger } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import Stripe from "stripe";
import { FirmaNonValida, type NuovaSessione, Pagamenti, PagamentiNonDisponibili, type SessionePagamento } from "../applicazione/pagamenti";
import type { Metadati } from "../dominio/voci-carta";

const DETTAGLI = "payment_intent.latest_charge";
const EVENTI = ["checkout.session.completed", "checkout.session.async_payment_succeeded"];

// Pagina di pagamento di Stripe, con carta o Satispay (cap. 13.3). Senza chiave la carta resta spenta.
@Injectable()
export class PagamentiStripe extends Pagamenti {
  private readonly logger = new Logger("Stripe");
  private readonly stripe: Stripe | null;
  private readonly segreto: string | null;

  constructor(config: ConfigService) {
    super();
    const chiave = config.get<string>("STRIPE_CHIAVE_SEGRETA")?.trim() || null;
    // Fuori dal server una chiave vera incasserebbe soldi veri: si usa solo quella di prova.
    const vera = chiave !== null && !/^(sk|rk)_test_/.test(chiave);
    const spenta = vera && config.get("NODE_ENV") !== "production";
    if (spenta) this.logger.error("STRIPE_CHIAVE_SEGRETA non è una chiave di prova: i pagamenti con carta restano spenti.");
    this.stripe = chiave && !spenta ? new Stripe(chiave, { timeout: 10_000, maxNetworkRetries: 1 }) : null;
    this.segreto = config.get<string>("STRIPE_SEGRETO_WEBHOOK")?.trim() || null;
  }

  get attivi(): boolean {
    return this.stripe !== null;
  }

  async crea({ email, righe, metadati, scade, urlRitorno, urlAnnulla }: NuovaSessione): Promise<string> {
    const { url } = await this.chiama((stripe) =>
      stripe.checkout.sessions.create({
        mode: "payment",
        submit_type: "donate",
        locale: "it",
        customer_email: email, // VERIF!CO riconosce il donatore da questa email (FR-VER-01)
        line_items: righe.map((r) => ({ quantity: 1, price_data: { currency: "eur", unit_amount: r.importoCentesimi, product_data: { name: r.nome } } })),
        metadata: metadati,
        payment_intent_data: { description: "Erogazione liberale", metadata: { origine: metadati.origine! } },
        expires_at: Math.floor(scade.getTime() / 1000),
        success_url: urlRitorno,
        cancel_url: urlAnnulla,
      }),
    );
    if (!url) throw new PagamentiNonDisponibili("Stripe non ha dato l'indirizzo della pagina.");
    return url;
  }

  async leggi(id: string): Promise<SessionePagamento | null> {
    return this.chiama(async (stripe) => {
      try {
        return sessione(await stripe.checkout.sessions.retrieve(id, { expand: [DETTAGLI] }));
      } catch (errore) {
        if (errore instanceof Stripe.errors.StripeInvalidRequestError && errore.code === "resource_missing") return null;
        throw errore;
      }
    });
  }

  daNotifica(corpo: Buffer, firma: string): { id: string; metadati: Metadati } | null {
    if (!this.stripe || !this.segreto) throw new PagamentiNonDisponibili("Manca STRIPE_CHIAVE_SEGRETA o STRIPE_SEGRETO_WEBHOOK.");
    let evento: Stripe.Event;
    try {
      evento = this.stripe.webhooks.constructEvent(corpo, firma, this.segreto);
    } catch {
      throw new FirmaNonValida();
    }
    if (!EVENTI.includes(evento.type)) return null;
    const { id, metadata } = evento.data.object as Stripe.Checkout.Session;
    return { id, metadati: metadata ?? {} };
  }

  async concluseDal(giorno: Date): Promise<SessionePagamento[]> {
    if (!this.stripe) return [];
    return this.chiama(async (stripe) => {
      const trovate: SessionePagamento[] = [];
      const elenco = stripe.checkout.sessions.list({ status: "complete", created: { gte: Math.floor(giorno.getTime() / 1000) }, limit: 100, expand: [`data.${DETTAGLI}`] });
      for await (const s of elenco) trovate.push(sessione(s));
      return trovate;
    });
  }

  private async chiama<T>(lavoro: (stripe: Stripe) => Promise<T>): Promise<T> {
    if (!this.stripe) throw new PagamentiNonDisponibili("Manca STRIPE_CHIAVE_SEGRETA.");
    try {
      return await lavoro(this.stripe);
    } catch (errore) {
      if (!(errore instanceof Stripe.errors.StripeError)) throw errore;
      this.logger.error(`${errore.type} ${errore.code ?? ""} ${errore.requestId ?? ""}`.trim()); // mai il corpo: può contenere dati personali
      throw new PagamentiNonDisponibili(errore.type);
    }
  }
}

function sessione(s: Stripe.Checkout.Session): SessionePagamento {
  const pagamento = typeof s.payment_intent === "object" ? s.payment_intent : null;
  const addebito = pagamento && typeof pagamento.latest_charge === "object" ? pagamento.latest_charge : null;
  return {
    id: s.id,
    pagamentoId: typeof s.payment_intent === "string" ? s.payment_intent : (pagamento?.id ?? null),
    pagata: s.payment_status === "paid",
    importoCentesimi: s.amount_total ?? 0,
    metodo: addebito?.payment_method_details?.type === "satispay" ? "satispay" : "carta",
    pagataIl: addebito ? new Date(addebito.created * 1000) : null,
    metadati: s.metadata ?? {},
  };
}
