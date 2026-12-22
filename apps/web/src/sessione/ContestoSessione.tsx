import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { api, type Schemi } from "../servizi/api";
import { ascolta, esci as esciDallaSessione, impostaSessione, rinnova, type DatiSessione } from "../servizi/sessione";

export type Profilo = Schemi["ProfiloRisposta"];

export type StatoSessione =
  | { fase: "avvio" } // si sta provando a riprendere la sessione con il cookie di rinnovo
  | { fase: "anonimo" }
  | { fase: "autenticato"; profilo: Profilo };

interface ValoreSessione {
  stato: StatoSessione;
  entra: (sessione: DatiSessione) => void;
  esci: () => Promise<void>;
  aggiornaProfilo: () => Promise<void>;
}

const Contesto = createContext<ValoreSessione | null>(null);

// Il profilo (nome, ruoli, permessi) arriva da GET /me, non dal token (cap. 13.1).
export function FornitoreSessione({ children }: { children: ReactNode }) {
  const [stato, setStato] = useState<StatoSessione>({ fase: "avvio" });

  const aggiornaProfilo = useCallback(async () => {
    const { data } = await api.GET("/api/v1/me");
    setStato(data ? { fase: "autenticato", profilo: data } : { fase: "anonimo" });
  }, []);

  useEffect(() => {
    const smetti = ascolta((nuova, precedente) => {
      if (!nuova) setStato({ fase: "anonimo" });
      else if (!precedente) {
        // Appena entrati il profilo non c'è ancora: "avvio" evita che una pagina protetta
        // rimandi all'accesso mentre GET /me risponde. I rinnovi successivi non lo ricaricano.
        setStato({ fase: "avvio" });
        void aggiornaProfilo();
      }
    });
    // All'apertura dell'app si riprende la sessione, se il cookie di rinnovo è ancora valido.
    void rinnova().then((ok) => {
      if (!ok) setStato((attuale) => (attuale.fase === "avvio" ? { fase: "anonimo" } : attuale));
    });
    return () => {
      smetti();
    };
  }, [aggiornaProfilo]);

  const valore = useMemo<ValoreSessione>(
    () => ({ stato, entra: impostaSessione, esci: esciDallaSessione, aggiornaProfilo }),
    [stato, aggiornaProfilo],
  );
  return <Contesto.Provider value={valore}>{children}</Contesto.Provider>;
}

export function useSessione(): ValoreSessione {
  const valore = useContext(Contesto);
  if (!valore) throw new Error("useSessione va usato dentro FornitoreSessione");
  return valore;
}
