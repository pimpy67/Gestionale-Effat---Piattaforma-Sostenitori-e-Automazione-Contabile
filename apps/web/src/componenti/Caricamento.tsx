import { IonSpinner } from "@ionic/react";

// Attesa di una pagina: la rotellina si vede, il testo lo leggono gli screen reader.
export function Caricamento({ testo }: { testo: string }) {
  return (
    <div className="caricamento-pagina" role="status">
      <IonSpinner aria-hidden="true" />
      <span className="solo-lettori">{testo}</span>
    </div>
  );
}
