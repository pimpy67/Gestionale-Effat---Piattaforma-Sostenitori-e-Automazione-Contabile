import { IonButton, IonCheckbox } from "@ionic/react";
import { useId, useState, type FormEvent } from "react";
import { useTranslation } from "react-i18next";
import { Avviso } from "../../../componenti/Avviso";
import { CampoTesto } from "../../../componenti/CampoTesto";
import { api, type Schemi } from "../../../servizi/api";
import { oggi } from "../../../servizi/date";
import { inCentesimi } from "../../../servizi/importi";
import { useInvio } from "../../../servizi/useInvio";

const QUOTA = "180";

// Il padrino e il suo bambino, con la conferma della referente (AMM-09 AC-04).
export function FormAbbinamento({ padrino, annulla, fatto }: { padrino: Schemi["PadrinoRisposta"]; annulla: () => void; fatto: (bambino: string) => void }) {
  const { t } = useTranslation();
  const idScelta = useId();
  const ricerca = useInvio();
  const invio = useInvio();
  const [testo, setTesto] = useState("");
  const [trovati, setTrovati] = useState<Schemi["PaginaBambiniLiberiRisposta"] | null>(null);
  const [codice, setCodice] = useState("");
  const annoCorrente = oggi().slice(0, 4);
  const [dal, setDal] = useState(annoCorrente);
  const [ultimo, setUltimo] = useState(annoCorrente);
  const [importo, setImporto] = useState(QUOTA);
  const [confermato, setConfermato] = useState(false);
  const scelto = trovati?.items.find((b) => b.codice === codice);
  const importoCentesimi = inCentesimi(importo);

  async function cerca() {
    const esito = await ricerca.invia(() => api.GET("/api/v1/abbinamenti/bambini", { params: { query: { testo: testo.trim() || undefined } } }));
    if (!esito.ok || !esito.data) return;
    setTrovati(esito.data);
    setCodice("");
  }

  async function abbina(evento: FormEvent) {
    evento.preventDefault();
    // Invio nel campo di ricerca cerca, non salva.
    if (!scelto) return cerca();
    const body = { sostenitoreId: padrino.id, codiceBambino: codice, dal: Number(dal), ultimoAnnoPagato: Number(ultimo), importoCentesimi: importoCentesimi ?? 0, confermatoDallaReferente: confermato };
    const esito = await invio.invia(() => api.POST("/api/v1/abbinamenti", { body }));
    if (esito.ok) fatto(scelto.nome);
  }

  return (
    <form className="pagina-modulo" noValidate aria-label={t("padrini.abbinaDi", { nome: `${padrino.nome} ${padrino.cognome}` })} onSubmit={(e) => void abbina(e)}>
      <CampoTesto etichetta={t("padrini.cercaBambino")} valore={testo} cambia={setTesto} name="bambino" autocomplete="off" maxlength={100} />
      <IonButton size="small" fill="outline" disabled={ricerca.inCorso} onClick={() => void cerca()}>
        {t("richieste.cerca")}
      </IonButton>
      {ricerca.errore && <Avviso tipo="errore">{ricerca.errore}</Avviso>}
      {trovati && <p role="status">{t("padrini.bambiniTrovati", { count: trovati.totalItems })}</p>}
      {trovati && trovati.totalItems > trovati.items.length && <p className="nota">{t("padrini.troppi")}</p>}
      {trovati && trovati.items.length > 0 && (
        <div className="campo-file">
          <label htmlFor={idScelta}>{t("padrini.scegli")}</label>
          <select id={idScelta} value={codice} onChange={(e) => setCodice(e.target.value)}>
            <option value="">{t("padrini.nessunoScelto")}</option>
            {trovati.items.map((b) => (
              <option key={b.codice} value={b.codice}>
                {[[b.nome, b.cognome].filter(Boolean).join(" "), t("richieste.eta", { count: b.eta }), b.villaggio, b.codice].join(" · ")}
              </option>
            ))}
          </select>
        </div>
      )}
      {scelto && (
        <>
          {scelto.inVetrina && <Avviso tipo="attenzione">{t("padrini.escePerche", { nome: scelto.nome })}</Avviso>}
          <CampoTesto etichetta={t("padrini.dal")} valore={dal} cambia={setDal} name="dal" inputmode="numeric" maxlength={4} errore={invio.campi.dal} />
          <CampoTesto etichetta={t("padrini.ultimo")} valore={ultimo} cambia={setUltimo} name="ultimo" inputmode="numeric" maxlength={4} errore={invio.campi.ultimoAnnoPagato} />
          <CampoTesto etichetta={t("padrini.importo")} valore={importo} cambia={setImporto} name="importo" inputmode="decimal" errore={invio.campi.importoCentesimi} />
          <IonCheckbox className="casella-modulo" labelPlacement="end" justify="start" checked={confermato} onIonChange={(e) => setConfermato(e.detail.checked)}>
            {t("padrini.referente", { nome: scelto.nome })}
          </IonCheckbox>
          {invio.errore && <Avviso tipo="errore">{invio.errore}</Avviso>}
          <IonButton type="submit" size="small" disabled={invio.inCorso || !confermato}>
            {t("padrini.conferma")}
          </IonButton>
        </>
      )}
      <IonButton size="small" fill="clear" onClick={annulla}>
        {t("comune.annulla")}
      </IonButton>
    </form>
  );
}
