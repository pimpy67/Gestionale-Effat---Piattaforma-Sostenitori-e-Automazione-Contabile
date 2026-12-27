import { useNavigate } from "react-router-dom";
import type { Schemi } from "../../servizi/api";
import { type RispostaApi, useInvio } from "../../servizi/useInvio";
import { vaiA } from "../../servizi/vai";

export type Metodo = "carta" | "bonifico";
type Checkout = Schemi["ImpegnoRisposta"] | Schemi["PaginaPagamentoRisposta"];

// Dopo la conferma: con la carta si va su Stripe, con il bonifico ai dati per farlo (SOS-04, SOS-05).
export function usePagamento() {
  const naviga = useNavigate();
  const { invia, inCorso, errore } = useInvio();

  async function paga(chiamata: () => Promise<RispostaApi<Checkout>>, opzioni?: { replace: boolean }): Promise<boolean> {
    const esito = await invia(chiamata);
    if (!esito.ok || !esito.data) return false;
    if ("urlPagamento" in esito.data) vaiA(esito.data.urlPagamento);
    else naviga(`/donazioni/${esito.data.id}`, opzioni);
    return true;
  }
  return { paga, inCorso, errore };
}
