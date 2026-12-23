import type { ReactNode } from "react";

// Messaggio d'esito di un modulo: gli errori vengono annunciati subito dagli screen reader,
// le conferme quando l'utente ha finito quello che sta facendo.
export function Avviso({ tipo, children }: { tipo: "errore" | "successo" | "attenzione"; children: ReactNode }) {
  return (
    <div className={`avviso avviso-${tipo}`} role={tipo === "errore" ? "alert" : "status"}>
      {children}
    </div>
  );
}
