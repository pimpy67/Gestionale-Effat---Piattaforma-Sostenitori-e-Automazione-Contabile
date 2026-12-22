import { IonBackButton, IonButtons, IonContent, IonHeader, IonPage, IonTitle, IonToolbar } from "@ionic/react";
import type { ReactNode } from "react";

// Pagina con un solo modulo al centro (accesso, registrazione, password…): stretta e leggibile
// anche dal computer, a tutta larghezza sul telefono.
export function PaginaModulo({ titolo, children }: { titolo: string; children: ReactNode }) {
  return (
    <IonPage>
      <IonHeader>
        <IonToolbar>
          <IonButtons slot="start">
            <IonBackButton defaultHref="/" />
          </IonButtons>
          <IonTitle>{titolo}</IonTitle>
        </IonToolbar>
      </IonHeader>
      <IonContent className="ion-padding">
        <div className="pagina-modulo">{children}</div>
      </IonContent>
    </IonPage>
  );
}
