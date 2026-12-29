import { IonButton } from "@ionic/react";
import { type ComponentType, lazy, Suspense } from "react";
import { useTranslation } from "react-i18next";
import { Avviso } from "./Avviso";
import { Caricamento } from "./Caricamento";
import { PaginaModulo } from "./PaginaModulo";

const RICARICATA = "effata.pagina-ricaricata";
const ATTESA = 60_000;

// Una pagina che si scarica solo quando la si apre: chi guarda la vetrina non scarica l'amministrazione (NFR-11).
export function pigra(importa: () => Promise<{ default: ComponentType }>): ComponentType {
  const Pagina = lazy(() => importa().catch(() => ({ default: ricaricaUnaVolta() ? Attesa : PaginaNonScaricata })));
  return function PaginaPigra() {
    return (
      <Suspense fallback={<Attesa />}>
        <Pagina />
      </Suspense>
    );
  };
}

// Dopo un rilascio i file della versione aperta non ci sono più: ricaricando si passa a quella nuova.
// Una volta sola al minuto, altrimenti senza rete la pagina si ricaricherebbe di continuo.
function ricaricaUnaVolta(): boolean {
  if (!navigator.onLine || Date.now() - Number(sessionStorage.getItem(RICARICATA) ?? 0) < ATTESA) return false;
  sessionStorage.setItem(RICARICATA, String(Date.now()));
  window.location.reload();
  return true;
}

function Attesa() {
  const { t } = useTranslation();
  return <Caricamento testo={t("comune.caricamento")} />;
}

function PaginaNonScaricata() {
  const { t } = useTranslation();
  return (
    <PaginaModulo titolo={t("nonScaricata.titolo")}>
      <Avviso tipo="errore">{t("nonScaricata.testo")}</Avviso>
      <IonButton onClick={() => window.location.reload()}>{t("nonScaricata.riprova")}</IonButton>
    </PaginaModulo>
  );
}
