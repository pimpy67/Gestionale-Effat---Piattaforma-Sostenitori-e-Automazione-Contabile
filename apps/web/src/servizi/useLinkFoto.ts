import { useEffect, useState } from "react";
import { api } from "./api";

// I link alle foto scadono dopo 10 minuti (NFR-08): si rinnovano un minuto prima.
const MARGINE_MS = 60_000;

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
      // Almeno un minuto di attesa: con l'orologio del PC sbagliato non si chiedono link di continuo.
      if (validi.length) timer = setTimeout(() => void rinnova(), Math.max(MARGINE_MS, Math.min(...validi.map((l) => l.scadeAlle)) - Date.now() - MARGINE_MS));
    }

    void rinnova();
    return () => {
      attivo = false;
      clearTimeout(timer);
    };
  }, [chiave]);

  return link;
}
