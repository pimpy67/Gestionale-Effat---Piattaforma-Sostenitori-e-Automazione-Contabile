import { IonButton } from "@ionic/react";
import { useState, type FormEvent } from "react";
import { useTranslation } from "react-i18next";
import { Link } from "react-router-dom";
import { Avviso } from "../../../componenti/Avviso";
import { CampoTesto } from "../../../componenti/CampoTesto";
import { PaginaGestione } from "../../../componenti/PaginaGestione";
import { api, type Schemi } from "../../../servizi/api";
import { useInvio } from "../../../servizi/useInvio";
import { SCHEDE } from "./ElencoVoce";
import { AREA_GESTIONE } from "../../../sessione/PaginaAmministratore";

// Trovare subito una persona o un beneficiario (FR-REP-02). Il testo non finisce nell'indirizzo: può essere un codice fiscale.
export default function Ricerca() {
  const { t } = useTranslation();
  const [testo, setTesto] = useState("");
  const [trovati, setTrovati] = useState<Schemi["TrovatoRisposta"][] | null>(null);
  const { invia, inCorso, errore, campi } = useInvio();

  async function cerca(evento: FormEvent) {
    evento.preventDefault();
    const esito = await invia(() => api.GET("/api/v1/ricerca", { params: { query: { testo: testo.trim() } } }));
    setTrovati(esito.ok && esito.data ? esito.data : null);
  }

  return (
    <PaginaGestione titolo={t("ricerca.titolo")} indietro={AREA_GESTIONE}>
      <h1>{t("ricerca.titolo")}</h1>
      <form className="pagina-modulo" role="search" noValidate onSubmit={(e) => void cerca(e)}>
        <CampoTesto etichetta={t("ricerca.campo")} valore={testo} cambia={setTesto} name="testo" maxlength={100} errore={campi.testo} />
        <IonButton type="submit" disabled={inCorso || testo.trim().length < 2}>
          {t("ricerca.cerca")}
        </IonButton>
      </form>
      {errore && <Avviso tipo="errore">{errore}</Avviso>}
      {trovati?.length === 0 && <p role="status">{t("ricerca.vuoto")}</p>}
      {(["persona", "bambino", "famiglia"] as const).map((tipo) => {
        const righe = trovati?.filter((x) => x.tipo === tipo) ?? [];
        if (!righe.length) return null;
        return (
          <section key={tipo}>
            <h2>{t(`ricerca.tipi.${tipo}`)}</h2>
            <ul className="righe-carrello" aria-label={t(`ricerca.tipi.${tipo}`)}>
              {righe.map((x) => (
                <li key={x.id}>
                  <div>
                    <Link to={`/amministrazione/${SCHEDE[tipo]}/${x.id}`}>{x.titolo}</Link>
                    <br />
                    <span className="nota">{x.dettaglio}</span>
                  </div>
                </li>
              ))}
            </ul>
          </section>
        );
      })}
    </PaginaGestione>
  );
}
