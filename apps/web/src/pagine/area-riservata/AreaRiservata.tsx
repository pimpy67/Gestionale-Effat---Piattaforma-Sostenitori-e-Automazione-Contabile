import { IonButton, IonButtons, IonContent, IonHeader, IonIcon, IonPage, IonTitle, IonToolbar } from "@ionic/react";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Link, useNavigate } from "react-router-dom";
import villaggio from "../../componenti/immagini/villaggio.svg";
import { useSessione } from "../../sessione/ContestoSessione";
import { RichiamoCarrello } from "../vetrina/RichiamoCarrello";
import { ElencoNotizie } from "../vetrina/ElencoNotizie";
import { Sostegni } from "../donazioni/Sostegni";
import { puoDonare } from "../../sessione/PaginaAmministratore";
import { menuPer } from "../amministrazione/menu";

// L'area riservata: le sezioni dipendono dai ruoli. Chi dona trova i suoi sostegni (SOS-07); chi ha un account trova il suo profilo (SOS-09).
export default function AreaRiservata() {
  const { t } = useTranslation();
  const { stato, esci } = useSessione();
  const naviga = useNavigate();
  const [nomi, setNomi] = useState<string[]>([]);
  if (stato.fase !== "autenticato") return null; // la pagina è dentro <PaginaProtetta>
  const { profilo } = stato;
  const menu = menuPer(profilo);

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
      <IonContent>
        <section className="copertina-area" style={{ backgroundImage: `url("${villaggio}")` }}>
          <div>
            <h1>{profilo.nome ? t("areaRiservata.saluto", { nome: profilo.nome }) : t("areaRiservata.salutoOspite")}</h1>
            {puoDonare(profilo) && <p>{nomi.length > 0 ? t("areaRiservata.crescono", { count: nomi.length, nomi: new Intl.ListFormat("it").format(nomi) }) : t("areaRiservata.grazie")}</p>}
          </div>
        </section>
        <div className="pagina-gestione pagina-area">
          {puoDonare(profilo) && <RichiamoCarrello />}
          {puoDonare(profilo) && <Sostegni conNomi={setNomi} />}
          <ElencoNotizie />
          {menu.length > 0 && (
            <nav className="menu-area" aria-label={t("cornice.menuGestione")}>
              {menu.map((gruppo) => (
                <section key={gruppo.nome} aria-labelledby={`area-${gruppo.nome}`}>
                  <h2 id={`area-${gruppo.nome}`}>{t(`cornice.gruppi.${gruppo.nome}`)}</h2>
                  <ul>
                    {gruppo.voci.map((v) => (
                      <li key={v.indirizzo}>
                        <Link to={v.indirizzo}>
                          <IonIcon icon={v.icona} aria-hidden="true" />
                          {t(v.titolo)}
                        </Link>
                      </li>
                    ))}
                  </ul>
                </section>
              ))}
            </nav>
          )}
          <IonButton routerLink="/vetrina" fill="outline">
            {t("vetrina.apri")}
          </IonButton>
          {profilo.tipo === "utente" && (
            <IonButton routerLink="/profilo" fill="outline">
              {t("profilo.titolo")}
            </IonButton>
          )}
          <p className="nota">
            {profilo.email && t("areaRiservata.entratoCome", { email: profilo.email })} {t("areaRiservata.ruoli", { ruoli: profilo.ruoli.map((ruolo) => t(`ruoli.${ruolo}`, { defaultValue: ruolo })).join(", ") })}
          </p>
        </div>
      </IonContent>
    </IonPage>
  );
}
