import { useIonViewWillEnter } from "@ionic/react";
import { useCallback, useEffect, useRef, useState } from "react";
import { useInvio, type RispostaApi } from "./useInvio";

// Legge un dato dall'API e lo rilegge quando si torna sulla pagina, che Ionic tiene viva.
// "chiave" dice quando il dato da leggere cambia (pagina, filtri, identificativo).
export function useLettura<T>(chiamata: () => Promise<RispostaApi<T>>, chiave: string) {
  const [dati, setDati] = useState<T | null>(null);
  const { invia, errore } = useInvio();
  const ultima = useRef(chiamata);
  ultima.current = chiamata;
  const attuale = useRef(chiave);
  attuale.current = chiave;

  const ricarica = useCallback(async () => {
    const esito = await invia(() => ultima.current());
    if (esito.ok && esito.data !== undefined && attuale.current === chiave) setDati(esito.data);
  }, [invia, chiave]);

  useEffect(() => {
    void ricarica();
  }, [ricarica]);

  const giaVista = useRef(false);
  useIonViewWillEnter(() => {
    if (giaVista.current) void ricarica();
    giaVista.current = true;
  }, [ricarica]);

  return { dati, setDati, errore, ricarica };
}
