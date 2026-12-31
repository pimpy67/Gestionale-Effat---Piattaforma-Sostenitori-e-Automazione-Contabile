import { IonButton, IonContent, IonPage } from "@ionic/react";
import { useTranslation } from "react-i18next";
import { Link } from "react-router-dom";
import villaggio from "../../componenti/immagini/villaggio.svg";
import { useSessione } from "../../sessione/ContestoSessione";
import { TestoChiuso, useChiuso } from "./AvvisoChiuso";

// Pagina iniziale: racconta in breve come si aiuta e porta alla vetrina o all'ingresso.
// È pubblica: niente foto di bambini (FR-CON-01), al loro posto un disegno. I dati sono solo quelli del PRD.
export default function Home() {
  const { t } = useTranslation();

  return (
    <IonPage>
      <IonContent>
        <section className="copertina" style={{ backgroundImage: `url("${villaggio}")` }}>
          <div>
            <h1>{t("vetrina.benvenuto")}</h1>
            <p>{t("vetrina.presentazione")}</p>
            <Azioni />
          </div>
        </section>
        <div className="pagina-gestione">
          <ul className="fatti">
            {(["scuola", "legame", "prove"] as const).map((fatto) => (
              <li key={fatto}>
                <strong>{t(`home.fatti.${fatto}.titolo`)}</strong>
                <span>{t(`home.fatti.${fatto}.testo`)}</span>
              </li>
            ))}
          </ul>
          <section className="passi" aria-labelledby="titolo-passi">
            <h2 id="titolo-passi">{t("home.passi.titolo")}</h2>
            <ol>
              {(["scegli", "sostieni", "segui"] as const).map((passo) => (
                <li key={passo}>
                  <h3>{t(`home.passi.${passo}.titolo`)}</h3>
                  <p>{t(`home.passi.${passo}.testo`)}</p>
                </li>
              ))}
            </ol>
          </section>
          <section className="famiglia-effata" aria-labelledby="titolo-famiglia">
            <h2 id="titolo-famiglia">{t("home.famiglia.titolo")}</h2>
            <p>{t("home.famiglia.testo")}</p>
          </section>
          <footer className="piede">
            <p>{t("home.piede")}</p>
            <p>
              <a href="https://effataitalia.it" target="_blank" rel="noopener noreferrer">
                {t("home.sito")}
              </a>{" "}
              · <Link to="/informativa-privacy">{t("informativa.titolo")}</Link>
            </p>
          </footer>
        </div>
      </IonContent>
    </IonPage>
  );
}

function Azioni() {
  const { t } = useTranslation();
  const { stato: sessione } = useSessione();
  if (sessione.fase !== "autenticato") return <Ingresso />;
  if (sessione.profilo.tipo !== "ospite") {
    return (
      <>
        <IonButton routerLink="/vetrina" color="secondary">
          {t("vetrina.apri")}
        </IonButton>
        <IonButton routerLink="/area-riservata" fill="outline">
          {t("vetrina.areaRiservata")}
        </IonButton>
      </>
    );
  }
  // L'ospite vede la vetrina per 7 giorni; per donare si registra (FR-REG-05)
  return (
    <>
      <p>
        {sessione.profilo.scadeIl
          ? t("vetrina.ospiteFinoAl", { data: new Date(sessione.profilo.scadeIl).toLocaleDateString("it-IT", { dateStyle: "long" }) })
          : t("vetrina.ospite")}
      </p>
      <IonButton routerLink="/vetrina" color="secondary">
        {t("vetrina.apri")}
      </IonButton>
      <IonButton routerLink="/registrazione" fill="outline">
        {t("vetrina.registratiPerDonare")}
      </IonButton>
      <IonButton routerLink="/accesso" fill="clear">
        {t("vetrina.haiAccount")}
      </IonButton>
    </>
  );
}

function Ingresso() {
  const { t } = useTranslation();
  const chiuso = useChiuso();
  return (
    <>
      {chiuso && <TestoChiuso />}
      <IonButton routerLink="/accesso" color="secondary">
        {t("vetrina.accedi")}
      </IonButton>
      <IonButton routerLink="/registrazione" fill="outline">
        {t("vetrina.registrati")}
      </IonButton>
      {!chiuso && (
        <IonButton routerLink="/benvenuto" fill="clear">
          {t("vetrina.entraOspite")}
        </IonButton>
      )}
    </>
  );
}
