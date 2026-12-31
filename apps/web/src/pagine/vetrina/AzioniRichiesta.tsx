import { IonButton } from "@ionic/react";
import { useTranslation } from "react-i18next";
import { Link } from "react-router-dom";
import { Avviso } from "../../componenti/Avviso";
import { useSelezione } from "./useSelezione";

// "Metti nel carrello" e "Salva nei preferiti" di una richiesta (SOS-03).
export function AzioniRichiesta({ codice, sostenuta }: { codice: string; sostenuta: boolean }) {
  const { t } = useTranslation();
  const { attiva, selezione, errore, inCorso, metti, salva, dimentica } = useSelezione();
  if (!attiva) return null;
  const nelCarrello = selezione?.carrello.voci.some((v) => v.voce === codice);
  const preferita = selezione?.preferiti.some((v) => v.voce === codice);

  return (
    <div>
      {errore && <Avviso tipo="errore">{errore}</Avviso>}
      {selezione && !sostenuta && !nelCarrello && (
        <IonButton color="secondary" disabled={inCorso} onClick={() => void metti(codice)}>
          {t("carrello.metti")}
        </IonButton>
      )}
      {selezione && !nelCarrello && !(sostenuta && !preferita) && (
        <IonButton fill="outline" disabled={inCorso} onClick={() => void (preferita ? dimentica(codice) : salva(codice))}>
          {t(preferita ? "carrello.togliPreferito" : "carrello.salva")}
        </IonButton>
      )}
      <p role="status">
        {nelCarrello && !sostenuta && (
          <>
            {t("carrello.nelCarrello")} <Link to="/carrello">{t("carrello.vai")}</Link>
          </>
        )}
      </p>
      {!sostenuta && <p className="nota">{t("carrello.nonPrenota")}</p>}
    </div>
  );
}
