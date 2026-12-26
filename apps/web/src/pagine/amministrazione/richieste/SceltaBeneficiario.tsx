import { IonButton } from "@ionic/react";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Avviso } from "../../../componenti/Avviso";
import { CampoTesto } from "../../../componenti/CampoTesto";
import { api, type Schemi } from "../../../servizi/api";
import { useInvio } from "../../../servizi/useInvio";

export type Beneficiario = Schemi["CandidatoRisposta"];

// Ricerca di chi riceve l'aiuto. Molti bambini hanno lo stesso nome: codice, nascita e villaggio li distinguono.
export function SceltaBeneficiario({ scelto, scegli, errore }: { scelto: Beneficiario | null; scegli: (b: Beneficiario | null) => void; errore?: string }) {
  const { t } = useTranslation();
  const [testo, setTesto] = useState("");
  const [trovati, setTrovati] = useState<Beneficiario[] | null>(null);
  const ricerca = useInvio();

  const descrivi = (b: Beneficiario) =>
    [
      b.nome && t(`richieste.tipi.${b.tipo}`), // senza nome il tipo è già in evidenza
      b.codice ?? t("famiglie.bambini.daConfermare"),
      b.dataNascita && t("richieste.nato", { data: new Date(b.dataNascita).toLocaleDateString("it-IT") }),
      !b.dataNascita && b.eta !== null && t("richieste.eta", { count: b.eta }), // il volontario vede solo l'età
      b.villaggio,
    ]
      .filter(Boolean)
      .join(" · ");

  async function cerca() {
    const esito = await ricerca.invia(() => api.GET("/api/v1/richieste/beneficiari", { params: { query: { testo: testo.trim() } } }));
    setTrovati(esito.ok && esito.data ? esito.data : null);
  }

  if (scelto) {
    return (
      <div className="gruppo">
        <p>
          <strong>{scelto.nome ?? t("richieste.tipi.famiglia")}</strong>
          <br />
          {descrivi(scelto)}
        </p>
        <IonButton size="small" fill="outline" onClick={() => scegli(null)}>
          {t("richieste.cambiaBeneficiario")}
        </IonButton>
      </div>
    );
  }

  return (
    <div
      role="search"
      // Invio cerca, senza inviare il modulo che contiene la ricerca.
      onKeyDown={(e) => {
        if (e.key !== "Enter") return;
        e.preventDefault();
        void cerca();
      }}
    >
      <CampoTesto etichetta={t("richieste.beneficiario")} valore={testo} cambia={setTesto} name="beneficiario" maxlength={100} aiuto={t("richieste.aiutoBeneficiario")} errore={ricerca.campi.testo ?? errore} />
      <IonButton size="small" fill="outline" disabled={ricerca.inCorso} onClick={() => void cerca()}>
        {t("richieste.cerca")}
      </IonButton>
      {ricerca.errore && !ricerca.campi.testo && <Avviso tipo="errore">{ricerca.errore}</Avviso>}
      {trovati?.length === 0 && <p role="status">{t("richieste.nessunBeneficiario")}</p>}
      {trovati && trovati.length > 0 && (
        <ul className="notizie-bambino" aria-label={t("richieste.trovati")}>
          {trovati.map((b) => (
            <li key={b.id}>
              <strong>{b.nome ?? t("richieste.tipi.famiglia")}</strong> <small>{descrivi(b)}</small>{" "}
              <IonButton size="small" fill="clear" aria-label={t("richieste.scegliPersona", { nome: [b.nome, descrivi(b)].filter(Boolean).join(", ") })} onClick={() => scegli(b)}>
                {t("richieste.scegli")}
              </IonButton>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
