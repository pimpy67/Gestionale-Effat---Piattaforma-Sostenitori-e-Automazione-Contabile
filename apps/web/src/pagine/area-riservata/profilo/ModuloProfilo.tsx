import { IonButton } from "@ionic/react";
import type { ReactNode } from "react";
import { Avviso } from "../../../componenti/Avviso";

interface Proprieta {
  titolo: string;
  salva: string;
  inCorso: boolean;
  errore: string | null;
  fatto?: string | null;
  invia: () => void;
  children: ReactNode;
}

// Una sezione del profilo con il suo pulsante: si salva una cosa alla volta.
export function ModuloProfilo({ titolo, salva, inCorso, errore, fatto, invia, children }: Proprieta) {
  return (
    <form
      className="pagina-modulo"
      noValidate
      aria-label={titolo}
      onSubmit={(e) => {
        e.preventDefault();
        invia();
      }}
    >
      <h2>{titolo}</h2>
      {children}
      {errore && <Avviso tipo="errore">{errore}</Avviso>}
      {fatto && <Avviso tipo="successo">{fatto}</Avviso>}
      <IonButton type="submit" fill="outline" disabled={inCorso}>
        {salva}
      </IonButton>
    </form>
  );
}
