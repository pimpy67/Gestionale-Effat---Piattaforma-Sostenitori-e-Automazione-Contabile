// Esce dall'app verso un altro sito, come la pagina di pagamento di Stripe.
export function vaiA(indirizzo: string): void {
  window.location.assign(indirizzo);
}
