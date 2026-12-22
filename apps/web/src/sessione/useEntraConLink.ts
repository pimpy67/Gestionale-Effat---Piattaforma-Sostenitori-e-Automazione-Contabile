import { useEffect, useRef, useState } from "react";
import type { DatiSessione } from "../servizi/sessione";
import { useInvio, type RispostaApi } from "../servizi/useInvio";
import { useSessione } from "./ContestoSessione";

// Un link dell'email che apre una sessione (conferma dell'email, accesso ospite).
// "chiamata" deve essere una funzione stabile, definita fuori dal componente.
export function useEntraConLink(token: string | null, chiamata: (token: string) => Promise<RispostaApi<DatiSessione>>) {
  const { stato, entra } = useSessione();
  const { errore, invia } = useInvio();
  const giaInviato = useRef(false);
  const [entrato, setEntrato] = useState(false);

  useEffect(() => {
    // Il link è monouso: in sviluppo React esegue gli effetti due volte, e la seconda
    // chiamata troverebbe il link già usato.
    if (!token || giaInviato.current) return;
    giaInviato.current = true;
    void invia(() => chiamata(token)).then((esito) => {
      if (!esito.ok || !esito.data) return;
      entra(esito.data);
      setEntrato(true);
    });
  }, [token, chiamata, entra, invia]);

  return {
    errore,
    // Si va avanti solo quando il profilo della nuova sessione è caricato: chi era già
    // entrato (per esempio come ospite) non deve passare con il profilo vecchio.
    pronto: entrato && stato.fase === "autenticato",
  };
}
