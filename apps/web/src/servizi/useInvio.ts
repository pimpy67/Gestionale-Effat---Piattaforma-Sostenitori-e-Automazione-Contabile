import { useCallback, useState } from "react";
import { useTranslation } from "react-i18next";
import { leggiErrore } from "./errori";

// La risposta di openapi-fetch: "data" se è andata bene, "error" con il corpo dell'errore.
export interface RispostaApi<T> {
  data?: T;
  error?: unknown;
  response: Response;
}

export type EsitoInvio<T> = { ok: true; data: T | undefined } | { ok: false };

// Stato comune dei moduli: invio in corso, messaggio d'errore generale ed errori per campo.
export function useInvio() {
  const { t } = useTranslation();
  const [inCorso, setInCorso] = useState(false);
  const [errore, setErrore] = useState<string | null>(null);
  const [campi, setCampi] = useState<Record<string, string>>({});

  const invia = useCallback(
    async <T>(chiamata: () => Promise<RispostaApi<T>>): Promise<EsitoInvio<T>> => {
      setInCorso(true);
      setErrore(null);
      setCampi({});
      try {
        const { data, error, response } = await chiamata();
        if (response.ok) return { ok: true, data };
        const letto = leggiErrore(error);
        setErrore(letto.messaggio ?? t("comune.erroreGenerico"));
        setCampi(letto.campi);
        return { ok: false };
      } catch {
        setErrore(t("comune.erroreRete"));
        return { ok: false };
      } finally {
        setInCorso(false);
      }
    },
    [t],
  );

  return { inCorso, errore, campi, invia };
}
