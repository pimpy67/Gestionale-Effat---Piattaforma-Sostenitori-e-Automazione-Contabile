import type { ReactNode } from "react";

// Colore di ogni stato: verde = fatto, ambra = aspetta qualcosa, azzurro = in cammino, rosso = serve un'azione, grigio = finito.
const TONI = {
  sostenuta: "fatto", confermata: "fatto", rendicontato: "fatto", realizzato: "fatto", attivo: "fatto",
  bozza: "attesa", impegno: "attesa", in_attesa_di_consegna: "attesa",
  aperta: "cammino", dichiarata: "cammino", pagato: "cammino", in_corso: "cammino",
  annullata: "azione", disattivato: "azione",
  chiusa: "finito", archiviato: "finito",
} as const;

// Lo stato di una richiesta, di una donazione, di un intervento o di un account. Il testo dice già tutto: il colore aiuta soltanto.
export function Distintivo({ stato, children }: { stato: string; children: ReactNode }) {
  return <span className={`distintivo distintivo-${TONI[stato as keyof typeof TONI] ?? "finito"}`}>{children}</span>;
}
