import { IonButton, IonContent, IonHeader, IonNote, IonPage, IonText, IonTitle, IonToolbar } from "@ionic/react";
import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { Link } from "react-router-dom";
import { api } from "../../servizi/api";
import { useSessione } from "../../sessione/ContestoSessione";

type Stato = "controllo" | "ok" | "errore";

// Pagina iniziale: porta alla vetrina o all'ingresso. Il controllo del server è provvisorio.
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
          <p>{t("vetrina.presentazione")}</p>
        </IonText>
        {sessione.fase === "autenticato" && sessione.profilo.tipo === "ospite" ? (
          <>
            {/* L'ospite vede la vetrina per 7 giorni; per donare si registra (FR-REG-05) */}
            <p>
              {sessione.profilo.scadeIl
                ? t("vetrina.ospiteFinoAl", { data: new Date(sessione.profilo.scadeIl).toLocaleDateString("it-IT", { dateStyle: "long" }) })
                : t("vetrina.ospite")}
            </p>
            <IonButton routerLink="/vetrina">{t("vetrina.apri")}</IonButton>
            <IonButton routerLink="/registrazione" fill="outline">
              {t("vetrina.registratiPerDonare")}
            </IonButton>
            <IonButton routerLink="/accesso" fill="outline">
              {t("vetrina.haiAccount")}
            </IonButton>
          </>
        ) : sessione.fase === "autenticato" ? (
          <>
            <IonButton routerLink="/vetrina">{t("vetrina.apri")}</IonButton>
            <IonButton routerLink="/area-riservata" fill="outline">
              {t("vetrina.areaRiservata")}
            </IonButton>
          </>
        ) : (
          <>
            <IonButton routerLink="/accesso">{t("vetrina.accedi")}</IonButton>
            <IonButton routerLink="/registrazione" fill="outline">
              {t("vetrina.registrati")}
            </IonButton>
            <IonButton routerLink="/benvenuto" fill="clear">
              {t("vetrina.entraOspite")}
            </IonButton>
          </>
        )}
        <h2>{t("salute.titolo")}</h2>
        <IonNote color={stato === "errore" ? "danger" : stato === "ok" ? "success" : "medium"}>
          {t(`salute.${stato}`)}
        </IonNote>
        <p>
          <Link to="/informativa-privacy">{t("informativa.titolo")}</Link>
        </p>
      </IonContent>
    </IonPage>
  );
}
