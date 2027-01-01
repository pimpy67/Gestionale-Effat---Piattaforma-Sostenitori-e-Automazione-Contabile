import { IonAlert, IonButton } from "@ionic/react";
import { useCallback, useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { useNavigate, useParams } from "react-router-dom";
import { Avviso } from "../../../componenti/Avviso";
import { Caricamento } from "../../../componenti/Caricamento";
import { PaginaGestione } from "../../../componenti/PaginaGestione";
import { api, type Schemi } from "../../../servizi/api";
import { useInvio } from "../../../servizi/useInvio";
import { ChecklistCategoria } from "./ChecklistCategoria";
import { FotoCategoria } from "./FotoCategoria";
import { FormCategoria, type DatiCategoria } from "./FormCategoria";

type Categoria = Schemi["CategoriaRisposta"];
const ELENCO = "/amministrazione/categorie";

// Scheda di una categoria (FR-CAT-01, FR-INT-04): si modifica, si nasconde dalla vetrina e,
// solo se non è mai stata usata, si cancella. Chi può farlo lo ricontrolla l'API.
export default function SchedaCategoria() {
  const { t } = useTranslation();
  const { id = "" } = useParams();
  const naviga = useNavigate();
  const [categoria, setCategoria] = useState<Categoria | null>(null);
  const [mancante, setMancante] = useState(false);
  const [salvata, setSalvata] = useState(false);
  const [chiediCancella, setChiediCancella] = useState(false);
  const { invia: leggi, errore: erroreLettura } = useInvio();
  const modifica = useInvio();

  // L'API non ha la lettura di una sola categoria: sono poche, si cerca nell'elenco.
  const carica = useCallback(async () => {
    const esito = await leggi(() => api.GET("/api/v1/categorie", { params: { query: { nascoste: true } } }));
    if (!esito.ok || !esito.data) return;
    const trovata = esito.data.find((c) => c.id === id);
    if (trovata) setCategoria(trovata);
    else setMancante(true);
  }, [leggi, id]);

  useEffect(() => {
    void carica();
  }, [carica]);

  const percorso = { params: { path: { id } } };

  async function salva(dati: DatiCategoria) {
    setSalvata(false);
    const esito = await modifica.invia(() => api.PATCH("/api/v1/categorie/{id}", { ...percorso, body: dati }));
    if (!esito.ok || !esito.data) return;
    setCategoria(esito.data);
    setSalvata(true);
  }

  async function cancella() {
    setSalvata(false);
    const esito = await modifica.invia(() => api.DELETE("/api/v1/categorie/{id}", percorso));
    if (esito.ok) naviga(ELENCO, { replace: true });
  }

  return (
    <PaginaGestione titolo={t("categorie.scheda")} indietro={ELENCO}>
      {erroreLettura && <Avviso tipo="errore">{erroreLettura}</Avviso>}
      {mancante && <Avviso tipo="errore">{t("categorie.nonTrovata")}</Avviso>}
      {!categoria && !mancante && !erroreLettura && <Caricamento testo={t("comune.caricamento")} />}
      {categoria && (
        <>
          <h1>{categoria.nome}</h1>
          <FormCategoria key={categoria.id} titolo={t("categorie.scheda")} iniziale={categoria} invio={modifica} testoSalva={t("categorie.salva")} salva={(dati) => void salva(dati)}>
            {salvata && <Avviso tipo="successo">{t("categorie.salvata")}</Avviso>}
          </FormCategoria>
          {categoria.tipo !== "solo_social" && <FotoCategoria categoria={categoria} aggiorna={carica} />}
          <ChecklistCategoria categoriaId={categoria.id} voci={categoria.vociChecklist} ricarica={carica} />
          <div className="pagina-modulo">
            <IonButton color="danger" fill="outline" disabled={modifica.inCorso} onClick={() => setChiediCancella(true)}>
              {t("categorie.cancella")}
            </IonButton>
          </div>
          <IonAlert
            isOpen={chiediCancella}
            header={t("categorie.cancellaTitolo")}
            message={t("categorie.cancellaDomanda", { nome: categoria.nome })}
            buttons={[
              { text: t("comune.annulla"), role: "cancel" },
              { text: t("categorie.cancella"), role: "destructive", handler: () => void cancella() },
            ]}
            onDidDismiss={() => setChiediCancella(false)}
          />
        </>
      )}
    </PaginaGestione>
  );
}
