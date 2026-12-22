// Gli errori dell'API arrivano nel formato RFC 9457 (cap. 11.3): "detail" è il messaggio
// per l'utente, "errors" elenca i campi non validi con il loro messaggio.
export interface ErroreLetto {
  messaggio: string | null;
  campi: Record<string, string>;
}

export function leggiErrore(corpo: unknown): ErroreLetto {
  const campi: Record<string, string> = {};
  if (typeof corpo !== "object" || corpo === null) return { messaggio: null, campi };

  const { detail, errors } = corpo as { detail?: unknown; errors?: unknown };
  if (Array.isArray(errors)) {
    for (const voce of errors) {
      const { campo, messaggio } = (voce ?? {}) as { campo?: unknown; messaggio?: unknown };
      // Un campo può avere più errori: si mostra il primo, il più importante.
      if (typeof campo === "string" && typeof messaggio === "string" && !(campo in campi)) campi[campo] = messaggio;
    }
  }
  return { messaggio: typeof detail === "string" && detail.trim() ? detail : null, campi };
}
