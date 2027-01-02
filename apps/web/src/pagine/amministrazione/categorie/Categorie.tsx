import { IonButton, useIonViewWillEnter } from "@ionic/react";
import { useCallback, useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { Link, useNavigate } from "react-router-dom";
import { Avviso } from "../../../componenti/Avviso";
import { Caricamento } from "../../../componenti/Caricamento";
import { PaginaGestione } from "../../../componenti/PaginaGestione";
import { api, type Schemi } from "../../../servizi/api";
import { inEuro } from "../../../servizi/importi";
import { useInvio } from "../../../servizi/useInvio";
import { FormCategoria, type DatiCategoria } from "./FormCategoria";
import { AREA_GESTIONE } from "../../../sessione/PaginaAmministratore";

type Categoria = Schemi["CategoriaRisposta"];
const ELENCO = "/amministrazione/categorie";

// Elenco delle categorie con il listino (FR-CAT-01, FR-INT-04), comprese quelle nascoste dalla vetrina.
export default function Categorie() {
  const { t } = useTranslation();
  const [elenco, setElenco] = useState<Categoria[] | null>(null);
  const [nuova, setNuova] = useState(false);
  const naviga = useNavigate();
  const { invia: leggi, errore } = useInvio();
  const creazione = useInvio();

  const carica = useCallback(async () => {
    const esito = await leggi(() => api.GET("/api/v1/categorie", { params: { query: { nascoste: true } } }));
    if (esito.ok && esito.data) setElenco(esito.data);
  }, [leggi]);

  useEffect(() => {
    void carica();
  }, [carica]);

  // Ionic tiene viva la pagina: tornando dalla scheda di una categoria l'elenco va riletto.
  const giaVista = useRef(false);
  useIonViewWillEnter(() => {
    if (giaVista.current) void carica();
    giaVista.current = true;
  }, [carica]);

  async function crea(dati: DatiCategoria) {
    const esito = await creazione.invia(() => api.POST("/api/v1/categorie", { body: dati }));
    if (!esito.ok || !esito.data) return;
    setNuova(false); // la pagina resta viva: tornando indietro il modulo è chiuso e vuoto
    naviga(`${ELENCO}/${esito.data.id}`);
  }

  return (
    <PaginaGestione titolo={t("categorie.titolo")} indietro={AREA_GESTIONE}>
      <h1>{t("categorie.titolo")}</h1>
      <IonButton onClick={() => setNuova((aperta) => !aperta)} aria-expanded={nuova}>
        {t("categorie.nuova")}
      </IonButton>
      {nuova && <FormCategoria titolo={t("categorie.nuova")} invio={creazione} testoSalva={t("categorie.crea")} salva={(dati) => void crea(dati)} />}
      {errore && <Avviso tipo="errore">{errore}</Avviso>}
      {!elenco && !errore && <Caricamento testo={t("comune.caricamento")} />}
      {elenco && (
        <>
          <p role="status">{t("categorie.trovate", { count: elenco.length })}</p>
          {elenco.length > 0 && (
            <table className="tabella">
              <thead>
                <tr>
                  <th scope="col">{t("categorie.nome")}</th>
                  <th scope="col">{t("categorie.gruppo")}</th>
                  <th scope="col">{t("categorie.tipo")}</th>
                  <th scope="col">{t("categorie.costo")}</th>
                  <th scope="col">{t("categorie.vetrina")}</th>
                </tr>
              </thead>
              <tbody>
                {elenco.map((c) => (
                  <tr key={c.id}>
                    <td>
                      <Link to={`${ELENCO}/${c.id}`}>{c.nome}</Link>
                    </td>
                    <td>{c.gruppo ?? "—"}</td>
                    <td>{t(`categorie.tipi.${c.tipo}`)}</td>
                    <td>{c.costoListinoCentesimi === null ? t("categorie.importoLibero") : inEuro(c.costoListinoCentesimi)}</td>
                    <td>{t(c.inVetrina ? "categorie.visibile" : "categorie.nascosta")}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </>
      )}
    </PaginaGestione>
  );
}
