import { IonButton } from "@ionic/react";
import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { Avviso } from "../../../componenti/Avviso";
import { api, type Schemi } from "../../../servizi/api";
import { useInvio } from "../../../servizi/useInvio";
import { useLinkFoto } from "../../../servizi/useLinkFoto";

type Risposta = Schemi["FotoRichiestaRisposta"];

// Le foto della richiesta in vetrina (AMM-01 AC-06): si scelgono tra quelle pubbliche del beneficiario,
// si ordinano, e la prima è la copertina. Ogni cambiamento si salva subito.
export function FotoRichiesta({ richiestaId, modificabile, perFamiglia }: { richiestaId: string; modificabile: boolean; perFamiglia: boolean }) {
  const { t } = useTranslation();
  const [dati, setDati] = useState<Risposta | null>(null);
  const { invia: leggi, errore: erroreLettura } = useInvio();
  const salvataggio = useInvio();
  const link = useLinkFoto(dati?.foto.map((f) => f.id) ?? []);

  useEffect(() => {
    let attuale = true;
    void leggi(() => api.GET("/api/v1/richieste/{id}/foto", { params: { path: { id: richiestaId } } })).then((esito) => {
      if (attuale && esito.ok && esito.data) setDati(esito.data);
    });
    return () => {
      attuale = false;
    };
  }, [leggi, richiestaId]);

  if (!dati) return erroreLettura ? <Avviso tipo="errore">{erroreLettura}</Avviso> : null;

  // Il numero di una foto non cambia quando si sposta: così i pulsanti restano riconoscibili.
  const numero = new Map(dati.foto.map((f, i) => [f.id, i + 1]));
  const nome = (id: string) => t("richieste.foto.nome", { numero: numero.get(id) });
  const scelte = dati.foto
    .filter((f) => f.posizione !== null)
    .sort((a, b) => a.posizione! - b.posizione!)
    .map((f) => f.id);
  const altre = dati.foto.filter((f) => f.posizione === null).map((f) => f.id);

  async function salva(contenutoIds: string[]) {
    const esito = await salvataggio.invia(() => api.PATCH("/api/v1/richieste/{id}/foto", { params: { path: { id: richiestaId } }, body: { contenutoIds } }));
    if (esito.ok && esito.data) setDati(esito.data);
  }

  // Toglie la foto da dov'è e la rimette nel posto indicato.
  function sposta(id: string, posto: number) {
    const nuove = scelte.filter((s) => s !== id);
    nuove.splice(posto, 0, id);
    void salva(nuove);
  }

  const immagine = (id: string) => (link[id] ? <img src={link[id]} alt={nome(id)} /> : <span className="nota">{nome(id)}</span>);
  const pulsante = (testo: string, id: string, azione: () => void, spento = false) => (
    <IonButton size="small" fill="clear" disabled={salvataggio.inCorso || spento} aria-label={`${testo}: ${nome(id)}`} onClick={azione}>
      {testo}
    </IonButton>
  );

  return (
    <section className="pagina-modulo" aria-labelledby="titolo-foto-richiesta">
      <h2 id="titolo-foto-richiesta">{t("richieste.foto.titolo")}</h2>
      {!dati.consensoPubblicazione && <p className="nota">{t("richieste.foto.senzaConsenso")}</p>}
      {dati.consensoPubblicazione && dati.foto.length === 0 && <p className="nota">{t(perFamiglia ? "richieste.foto.nessunaFamiglia" : "richieste.foto.nessuna")}</p>}
      {dati.foto.length > 0 && (
        <>
          {modificabile && <p className="nota">{t("richieste.foto.nota")}</p>}
          {scelte.length === 0 ? (
            <p>{t("richieste.foto.nessunaScelta")}</p>
          ) : (
            <ol className="griglia-foto" aria-label={t("richieste.foto.scelte")}>
              {scelte.map((id, i) => (
                <li key={id}>
                  {immagine(id)}
                  {i === 0 && <strong>{t("richieste.foto.copertina")}</strong>}
                  {modificabile && (
                    <div>
                      {i > 0 && pulsante(t("richieste.foto.usaCopertina"), id, () => sposta(id, 0))}
                      {pulsante(t("richieste.foto.prima"), id, () => sposta(id, i - 1), i === 0)}
                      {pulsante(t("richieste.foto.dopo"), id, () => sposta(id, i + 1), i === scelte.length - 1)}
                      {pulsante(t("richieste.foto.togli"), id, () => void salva(scelte.filter((s) => s !== id)))}
                    </div>
                  )}
                </li>
              ))}
            </ol>
          )}
          {modificabile && altre.length > 0 && (
            <>
              <h3>{t("richieste.foto.altre")}</h3>
              <ul className="griglia-foto" aria-label={t("richieste.foto.altre")}>
                {altre.map((id) => (
                  <li key={id}>
                    {immagine(id)}
                    <div>{pulsante(t("richieste.foto.aggiungi"), id, () => void salva([...scelte, id]))}</div>
                  </li>
                ))}
              </ul>
            </>
          )}
        </>
      )}
      {salvataggio.errore && <Avviso tipo="errore">{salvataggio.errore}</Avviso>}
    </section>
  );
}
