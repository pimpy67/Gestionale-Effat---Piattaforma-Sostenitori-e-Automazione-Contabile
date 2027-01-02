import { useLayoutEffect, useSyncExternalStore } from "react";

// Il tema delle pagine di gestione: pastello oppure scuro. La scelta resta su questo dispositivo; non è un dato personale.
export type Tema = "pastello" | "scuro";
const CHIAVE = "effata.tema";
const ascoltatori = new Set<() => void>();

// Con la memoria del browser bloccata si parte dal pastello e la scelta vale finché la pagina resta aperta.
let attuale: Tema = "pastello";
try {
  if (localStorage.getItem(CHIAVE) === "scuro") attuale = "scuro";
} catch {
  // resta il pastello
}

export function scegliTema(tema: Tema) {
  attuale = tema;
  try {
    localStorage.setItem(CHIAVE, tema);
  } catch {
    // vale solo per adesso
  }
  ascoltatori.forEach((avvisa) => avvisa());
}

const ascolta = (avvisa: () => void) => {
  ascoltatori.add(avvisa);
  return () => void ascoltatori.delete(avvisa);
};
export const useTema = () => useSyncExternalStore(ascolta, () => attuale);

// Il tema sta su <html>: Ionic apre le finestre di conferma fuori dalla pagina. Fuori dalla gestione si toglie.
export function useTemaGestione(gestione: boolean) {
  const tema = useTema();
  useLayoutEffect(() => {
    if (!gestione) return;
    document.documentElement.dataset.tema = tema;
    return () => void delete document.documentElement.dataset.tema;
  }, [gestione, tema]);
}
