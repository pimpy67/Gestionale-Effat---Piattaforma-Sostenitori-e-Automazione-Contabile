import { IonButton, IonButtons, IonContent, IonHeader, IonPage, IonTitle, IonToolbar } from "@ionic/react";
import { useTranslation } from "react-i18next";
import { useNavigate } from "react-router-dom";
import { useSessione } from "../../sessione/ContestoSessione";
import { ElencoNotizie } from "../vetrina/ElencoNotizie";
import { puoGestire } from "../../sessione/PaginaAmministratore";

// Pagina provvisoria dell'area riservata: mostra chi è entrato e permette di uscire.
// Le sezioni vere (SOS-07, SOS-08, profilo) arriveranno con i loro moduli.
export default function AreaRiservata() {
  const { t } = useTranslation();
  const { stato, esci } = useSessione();
  const naviga = useNavigate();
  if (stato.fase !== "autenticato") return null; // la pagina è dentro <PaginaProtetta>
  const { profilo } = stato;

  async function esciDallApp() {
    await esci();
    naviga("/", { replace: true });
  }

  return (
    <IonPage>
      <IonHeader>
        <IonToolbar>
          <IonTitle>{t("areaRiservata.titolo")}</IonTitle>
          <IonButtons slot="end">
            <IonButton onClick={() => void esciDallApp()}>{t("areaRiservata.esci")}</IonButton>
          </IonButtons>
        </IonToolbar>
      </IonHeader>
      <IonContent className="ion-padding">
        <h1>{profilo.nome ? t("areaRiservata.saluto", { nome: profilo.nome }) : t("areaRiservata.salutoOspite")}</h1>
        <p>{t("areaRiservata.entratoCome", { email: profilo.email })}</p>
        <p>{t("areaRiservata.ruoli", { ruoli: profilo.ruoli.map((ruolo) => t(`ruoli.${ruolo}`, { defaultValue: ruolo })).join(", ") })}</p>
        {profilo.ruoli.includes("amministratore") && (
          <IonButton routerLink="/amministrazione/utenti">{t("utenti.titolo")}</IonButton>
        )}
        {profilo.ruoli.includes("amministratore") && (
          <IonButton routerLink="/amministrazione/famiglie">{t("famiglie.titolo")}</IonButton>
        )}
        {profilo.ruoli.some((r) => r === "amministratore" || r === "volontario") && (
          <IonButton routerLink="/amministrazione/bambini">{t("bambini.titolo")}</IonButton>
        )}
        {profilo.ruoli.includes("amministratore") && (
          <IonButton routerLink="/amministrazione/notizie">{t("notizie.titolo")}</IonButton>
        )}
        {puoGestire(profilo, "prepara_richieste") && (
          <IonButton routerLink="/amministrazione/richieste">{t("richieste.titolo")}</IonButton>
        )}
        {puoGestire(profilo, "prepara_richieste") && (
          <IonButton routerLink="/amministrazione/categorie">{t("categorie.titolo")}</IonButton>
        )}
        <IonButton routerLink="/vetrina" fill="outline">
          {t("vetrina.apri")}
        </IonButton>
        <p>{t("areaRiservata.inCostruzione")}</p>
        <ElencoNotizie />
      </IonContent>
    </IonPage>
  );
}
