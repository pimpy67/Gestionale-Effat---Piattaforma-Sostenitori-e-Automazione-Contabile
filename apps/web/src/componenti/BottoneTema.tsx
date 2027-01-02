import { IonButton, IonIcon } from "@ionic/react";
import { moonOutline, sunnyOutline } from "ionicons/icons";
import { useTranslation } from "react-i18next";
import { scegliTema, useTema } from "../tema/tema";

// Passa dal tema pastello a quello scuro e viceversa, da ogni pagina di gestione.
export function BottoneTema() {
  const { t } = useTranslation();
  const scuro = useTema() === "scuro";
  return (
    <IonButton className="bottone-tema" onClick={() => scegliTema(scuro ? "pastello" : "scuro")}>
      <IonIcon icon={scuro ? sunnyOutline : moonOutline} aria-hidden="true" />
      <span>{t(scuro ? "cornice.temaChiaro" : "cornice.temaScuro")}</span>
    </IonButton>
  );
}
