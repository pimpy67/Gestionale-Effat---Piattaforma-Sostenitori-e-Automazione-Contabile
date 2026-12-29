import { IonButton, IonButtons, IonContent, IonHeader, IonPage, IonTitle, IonToolbar } from "@ionic/react";
import { useTranslation } from "react-i18next";
import { useNavigate } from "react-router-dom";
import { useSessione } from "../../sessione/ContestoSessione";
import { ElencoNotizie } from "../vetrina/ElencoNotizie";
import { Sostegni } from "../donazioni/Sostegni";
import { puoDonare, puoGestire } from "../../sessione/PaginaAmministratore";

// L'area riservata: le sezioni dipendono dai ruoli. Chi dona trova i suoi sostegni (SOS-07); chi ha un account trova il suo profilo (SOS-09).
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
        {profilo.ruoli.some((r) => r === "amministratore" || r === "volontario") && (
          <IonButton routerLink="/amministrazione/vista-insieme">{t("vista.titolo")}</IonButton>
        )}
        {profilo.ruoli.includes("amministratore") && <IonButton routerLink="/amministrazione/ricerca">{t("ricerca.titolo")}</IonButton>}
        {profilo.ruoli.includes("amministratore") && <IonButton routerLink="/amministrazione/scadenze">{t("scadenze.titolo")}</IonButton>}
        {profilo.ruoli.some((r) => r === "amministratore" || r === "volontario") && (
          <IonButton routerLink="/amministrazione/cose-da-fare">{t("cose.titolo")}</IonButton>
        )}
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
        {profilo.ruoli.includes("amministratore") && (
          <IonButton routerLink="/amministrazione/donazioni">{t("gestioneDonazioni.titolo")}</IonButton>
        )}
        {profilo.ruoli.includes("amministratore") && (
          <IonButton routerLink="/amministrazione/adozioni">{t("adozioni.titolo")}</IonButton>
        )}
        {profilo.ruoli.includes("amministratore") && (
          <IonButton routerLink="/amministrazione/padrini">{t("padrini.titolo")}</IonButton>
        )}
        {profilo.ruoli.includes("amministratore") && (
          <IonButton routerLink="/amministrazione/bot">{t("bot.titolo")}</IonButton>
        )}
        {profilo.ruoli.includes("amministratore") && (
          <IonButton routerLink="/amministrazione/impostazioni">{t("impostazioni.titolo")}</IonButton>
        )}
        {puoGestire(profilo, "carica_prove") && (
          <IonButton routerLink="/amministrazione/interventi">{t("interventi.titolo")}</IonButton>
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
        {profilo.tipo === "utente" && (
          <IonButton routerLink="/profilo" fill="outline">
            {t("profilo.titolo")}
          </IonButton>
        )}
        {puoDonare(profilo) && <Sostegni />}
        <ElencoNotizie />
      </IonContent>
    </IonPage>
  );
}
