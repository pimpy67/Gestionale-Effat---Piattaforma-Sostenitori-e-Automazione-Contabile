import { useCallback } from "react";
import { type RispostaApi, useInvio } from "./useInvio";

// Scarica un file dall'API, che vuole il token: un semplice link non basterebbe.
export function useScarica() {
  const { invia, inCorso, errore } = useInvio();
  const scarica = useCallback(
    async (nome: string, chiamata: () => Promise<RispostaApi<unknown>>) => {
      const esito = await invia(chiamata);
      if (!esito.ok || !(esito.data instanceof Blob)) return;
      const url = URL.createObjectURL(esito.data);
      Object.assign(document.createElement("a"), { href: url, download: nome }).click();
      URL.revokeObjectURL(url);
    },
    [invia],
  );
  return { scarica, inCorso, errore };
}
