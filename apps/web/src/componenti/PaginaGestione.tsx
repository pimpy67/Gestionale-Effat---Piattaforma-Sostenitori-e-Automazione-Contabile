import { IonBackButton, IonButtons, IonContent, IonHeader, IonPage, IonTitle, IonToolbar } from "@ionic/react";
import type { ReactNode } from "react";

// Pagina di lavoro dell'amministratore: larga, pensata per il PC ma leggibile dal telefono (cap. 10.1).
export function PaginaGestione({ titolo, indietro, children }: { titolo: string; indietro: string; children: ReactNode }) {
  return (
    <IonPage>
      <IonHeader>
        <IonToolbar>
          <IonButtons slot="start">
            <IonBackButton defaultHref={indietro} />
          </IonButtons>
          <IonTitle>{titolo}</IonTitle>
        </IonToolbar>
      </IonHeader>
      <IonContent className="ion-padding">
        <div className="pagina-gestione">{children}</div>
      </IonContent>
    </IonPage>
  );
}
