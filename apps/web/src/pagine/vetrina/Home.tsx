import { IonContent, IonHeader, IonNote, IonPage, IonText, IonTitle, IonToolbar } from "@ionic/react";
import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { apiRaggiungibile } from "../../servizi/salute";

type Stato = "controllo" | "ok" | "errore";

// Pagina provvisoria della vetrina: mostra che l'app parte e che raggiunge l'API.
export default function Home() {
  const { t } = useTranslation();
  const [stato, setStato] = useState<Stato>("controllo");

  useEffect(() => {
    void apiRaggiungibile().then((ok) => setStato(ok ? "ok" : "errore"));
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
        <h2>{t("salute.titolo")}</h2>
        <IonNote color={stato === "errore" ? "danger" : stato === "ok" ? "success" : "medium"}>
          {t(`salute.${stato}`)}
        </IonNote>
      </IonContent>
    </IonPage>
  );
}
