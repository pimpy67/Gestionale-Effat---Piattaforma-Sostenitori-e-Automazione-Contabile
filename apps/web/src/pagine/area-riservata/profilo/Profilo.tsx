import { useTranslation } from "react-i18next";
import { Avviso } from "../../../componenti/Avviso";
import { PaginaGestione } from "../../../componenti/PaginaGestione";
import { api } from "../../../servizi/api";
import { useLettura } from "../../../servizi/useLettura";
import { useSessione } from "../../../sessione/ContestoSessione";
import { puoDonare } from "../../../sessione/PaginaAmministratore";
import { DatiFiscali } from "../../donazioni/DatiFiscali";
import { CambiaEmail } from "./CambiaEmail";
import { CambiaPassword } from "./CambiaPassword";
import { CancellaAccount } from "./CancellaAccount";
import { CollegaTelegram } from "./CollegaTelegram";
import { Comunicazioni } from "./Comunicazioni";
import { DuePassaggi } from "./DuePassaggi";
import { NomeCognome } from "./NomeCognome";

// Il profilo di chi ha un account (SOS-09): dati, comunicazioni, sicurezza e cancellazione.
export default function Profilo() {
  const { t } = useTranslation();
  const { stato } = useSessione();
  if (stato.fase !== "autenticato") return null; // la pagina è dentro <PaginaProtetta>
  const { profilo } = stato;
  return (
    <PaginaGestione titolo={t("profilo.titolo")} indietro="/area-riservata">
      <h1>{t("profilo.titolo")}</h1>
      {profilo.tipo === "ospite" ? (
        <Avviso tipo="attenzione">{t("profilo.soloRegistrati")}</Avviso>
      ) : (
        <>
          <NomeCognome profilo={profilo} />
          {puoDonare(profilo) && <Detrazione />}
          <Comunicazioni />
          <CambiaEmail attuale={profilo.email!} />
          <CambiaPassword />
          <DuePassaggi profilo={profilo} />
          {profilo.ruoli.some((r) => r === "volontario" || r === "amministratore") && <CollegaTelegram profilo={profilo} />}
          <CancellaAccount />
        </>
      )}
    </PaginaGestione>
  );
}

function Detrazione() {
  const { dati, setDati, errore } = useLettura(() => api.GET("/api/v1/me/dati-fiscali"), "dati");
  if (errore) return <Avviso tipo="errore">{errore}</Avviso>;
  return dati && <DatiFiscali dati={dati} salvati={setDati} />;
}
