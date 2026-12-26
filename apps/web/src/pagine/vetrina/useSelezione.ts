import { useIonViewWillEnter } from "@ionic/react";
import { useCallback, useEffect, useRef, useState } from "react";
import { api, type Schemi } from "../../servizi/api";
import { useInvio } from "../../servizi/useInvio";
import { useSessione } from "../../sessione/ContestoSessione";

export type VoceScelta = Schemi["VoceSceltaRisposta"];
interface Selezione {
  carrello: Schemi["CarrelloRisposta"];
  preferiti: VoceScelta[];
}

// Carrello e preferiti di chi è entrato (SOS-03). Ogni cambiamento si salva subito sul server e si rilegge.
// Il solo volontario non li usa (cap. 13.2): "attiva" è falso e i pulsanti non compaiono.
export function useSelezione() {
  const { stato } = useSessione();
  const attiva = stato.fase === "autenticato" && stato.profilo.ruoli.some((r) => r !== "volontario");
  const [selezione, setSelezione] = useState<Selezione | null>(null);
  const lettura = useInvio();
  const modifica = useInvio();
  const { invia: leggi } = lettura;
  const { invia: scrivi } = modifica;

  const ricarica = useCallback(async () => {
    if (!attiva) return;
    const [carrello, preferiti] = [await leggi(() => api.GET("/api/v1/me/carrello")), await leggi(() => api.GET("/api/v1/me/preferiti"))];
    if (carrello.ok && carrello.data && preferiti.ok && preferiti.data) setSelezione({ carrello: carrello.data, preferiti: preferiti.data });
  }, [attiva, leggi]);

  useEffect(() => {
    void ricarica();
  }, [ricarica]);

  // Ionic tiene viva la pagina: tornando qui il carrello può essere cambiato altrove.
  const giaVista = useRef(false);
  useIonViewWillEnter(() => {
    if (giaVista.current) void ricarica();
    giaVista.current = true;
  }, [ricarica]);

  // Anche dopo un errore si rilegge: per esempio, la richiesta è appena stata sostenuta da altri.
  async function fai(chiamata: Parameters<typeof scrivi>[0]): Promise<boolean> {
    const esito = await scrivi(chiamata);
    await ricarica();
    return esito.ok;
  }

  return {
    attiva,
    selezione,
    errore: modifica.errore ?? lettura.errore,
    inCorso: modifica.inCorso,
    metti: (voce: string, importoCentesimi?: number) => fai(() => api.POST("/api/v1/me/carrello", { body: { voce, importoCentesimi } })),
    togli: (voce: string) => fai(() => api.DELETE("/api/v1/me/carrello/{voce}", { params: { path: { voce } } })),
    salva: (voce: string) => fai(() => api.POST("/api/v1/me/preferiti", { body: { voce } })),
    dimentica: (voce: string) => fai(() => api.DELETE("/api/v1/me/preferiti/{voce}", { params: { path: { voce } } })),
  };
}

export type UsoSelezione = ReturnType<typeof useSelezione>;
