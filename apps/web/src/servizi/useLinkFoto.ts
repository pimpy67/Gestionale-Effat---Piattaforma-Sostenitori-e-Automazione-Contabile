import { useEffect, useState } from "react";
import { api } from "./api";

// I link alle foto scadono dopo 10 minuti (NFR-08): si rinnovano un minuto prima.
const MARGINE_MS = 60_000;
const MASSIMO_MS = 3_600_000;

// Un link firmato per ogni foto, rinnovato da solo. Una foto che non si può più vedere resta senza link.
export function useLinkFoto(ids: string[]): Record<string, string> {
  const [link, setLink] = useState<Record<string, string>>({});
  const chiave = [...ids].sort().join(","); // cambiare solo l'ordine non richiede link nuovi

  useEffect(() => {
    let attivo = true;
    let timer: ReturnType<typeof setTimeout> | undefined;

    async function chiedi(id: string) {
      try {
        const { response, data } = await api.GET("/api/v1/media/{id}", { params: { path: { id } } });
        return response.ok && data ? { id, url: data.url, scadeAlle: Date.parse(data.scadeAlle) } : null;
      } catch {
        return null; // rete assente: manca la foto, non la pagina
      }
    }

    async function rinnova() {
      const validi = (await Promise.all(chiave.split(",").filter(Boolean).map(chiedi))).filter((l) => l !== null);
      if (!attivo) return;
      setLink(Object.fromEntries(validi.map((l) => [l.id, l.url])));
      // Al massimo un'ora: un'attesa troppo lunga per setTimeout scatterebbe subito, senza fermarsi più.
      // Almeno un minuto: con l'orologio del PC sbagliato non si chiedono link di continuo.
      const attesa = Math.min(...validi.map((l) => l.scadeAlle)) - Date.now() - MARGINE_MS;
      if (validi.length) timer = setTimeout(() => void rinnova(), Math.min(MASSIMO_MS, Math.max(MARGINE_MS, attesa)));
    }

    void rinnova();
    return () => {
      attivo = false;
      clearTimeout(timer);
    };
  }, [chiave]);

  return link;
}
