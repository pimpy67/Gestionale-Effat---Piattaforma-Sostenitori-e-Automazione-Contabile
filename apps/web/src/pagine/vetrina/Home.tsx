import { IonButton, IonContent, IonHeader, IonNote, IonPage, IonText, IonTitle, IonToolbar } from "@ionic/react";
import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { api } from "../../servizi/api";
import { useSessione } from "../../sessione/ContestoSessione";

type Stato = "controllo" | "ok" | "errore";

// Pagina provvisoria della vetrina: mostra che l'app parte e che raggiunge l'API.
export default function Home() {
  const { t } = useTranslation();
  const [stato, setStato] = useState<Stato>("controllo");
  const { stato: sessione } = useSessione();

  useEffect(() => {
    api
      .GET("/api/v1/salute")
      .then(({ response }) => setStato(response.ok ? "ok" : "errore"))
      .catch(() => setStato("errore"));
  }, []);

  return (
    <IonPage>
      <IonHeader>
        <IonToolbar>
          <IonTitle>{t("app.nome")}</IonTitle>
        </IonToolbar>
      </IonHeader>
      <IonContent className="ion-padding">
        <h1>{t("vetrina.benvenuto")}</h1>
        <IonText>
          <p>{t("vetrina.inCostruzione")}</p>
        </IonText>
        {sessione.fase === "autenticato" ? (
          <IonButton routerLink="/area-riservata">{t("vetrina.areaRiservata")}</IonButton>
        ) : (
          <>
            <IonButton routerLink="/accesso">{t("vetrina.accedi")}</IonButton>
            <IonButton routerLink="/registrazione" fill="outline">
              {t("vetrina.registrati")}
            </IonButton>
          </>
        )}
        <h2>{t("salute.titolo")}</h2>
        <IonNote color={stato === "errore" ? "danger" : stato === "ok" ? "success" : "medium"}>
          {t(`salute.${stato}`)}
        </IonNote>
      </IonContent>
    </IonPage>
  );
}
