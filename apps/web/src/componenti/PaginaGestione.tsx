import { IonBackButton, IonButton, IonButtons, IonContent, IonHeader, IonPage, IonTitle, IonToolbar } from "@ionic/react";
import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { AREA_GESTIONE } from "../sessione/PaginaAmministratore";
import { BottoneTema } from "./BottoneTema";

// Pagina di lavoro dell'amministratore: larga, pensata per il PC ma leggibile dal telefono (cap. 10.1).
export function PaginaGestione({ titolo, indietro, children }: { titolo: string; indietro: string; children: ReactNode }) {
  const { t } = useTranslation();
  // Dal telefono il menu non si vede: da ogni pagina di gestione si riapre con un tocco.
  const gestione = indietro === AREA_GESTIONE || indietro.startsWith("/amministrazione");
  return (
    <IonPage>
      <IonHeader>
        <IonToolbar>
          <IonButtons slot="start">
            <IonBackButton defaultHref={indietro} />
          </IonButtons>
          <IonTitle>{titolo}</IonTitle>
          {gestione && (
            <IonButtons slot="end">
              <BottoneTema />
              <IonButton className="apri-menu" routerLink={AREA_GESTIONE} routerDirection="root">
                {t("cornice.menu")}
              </IonButton>
            </IonButtons>
          )}
        </IonToolbar>
      </IonHeader>
      <IonContent className="ion-padding">
        <div className="pagina-gestione">{children}</div>
      </IonContent>
    </IonPage>
  );
}
