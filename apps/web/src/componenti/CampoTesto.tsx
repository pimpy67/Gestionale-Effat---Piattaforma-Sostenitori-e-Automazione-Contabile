import { IonInput } from "@ionic/react";
import type { ComponentProps } from "react";

type Proprieta = {
  etichetta: string;
  valore: string;
  cambia: (valore: string) => void;
  errore?: string;
  aiuto?: string;
} & Pick<ComponentProps<typeof IonInput>, "type" | "autocomplete" | "inputmode" | "name" | "required" | "maxlength">;

// Campo di testo con l'etichetta sempre visibile e l'errore sotto, letto anche dagli screen reader.
export function CampoTesto({ etichetta, valore, cambia, errore, aiuto, ...altre }: Proprieta) {
  return (
    <IonInput
      {...altre}
      className={`campo-modulo${errore ? " ion-invalid ion-touched" : ""}`}
      label={etichetta}
      labelPlacement="stacked"
      fill="outline"
      value={valore}
      onIonInput={(evento) => cambia(String(evento.detail.value ?? ""))}
      helperText={aiuto}
      errorText={errore}
    />
  );
}
