import { IonAlert, IonButton } from "@ionic/react";
import { useCallback, useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { Avviso } from "../../../componenti/Avviso";
import { Caricamento } from "../../../componenti/Caricamento";
import { PaginaGestione } from "../../../componenti/PaginaGestione";
import { api, type Schemi } from "../../../servizi/api";
import { useInvio } from "../../../servizi/useInvio";
import { useLinkFoto } from "../../../servizi/useLinkFoto";
import { FotoNotizia } from "./FotoNotizia";
import { FormNotizia, type DatiNotizia } from "./FormNotizia";
import { AREA_GESTIONE } from "../../../sessione/PaginaAmministratore";

type Notizia = Schemi["NotiziaRisposta"];

// Le notizie della vetrina (FR-INF-01): l'amministratore le pubblica, le corregge e le cancella.
export default function Notizie() {
  const { t } = useTranslation();
  const [elenco, setElenco] = useState<Notizia[] | null>(null);
  const [aperta, setAperta] = useState<string | null>(null); // l'id di quella che si corregge, o "nuova"
  const [daCancellare, setDaCancellare] = useState<Notizia | null>(null);
  const link = useLinkFoto(elenco?.flatMap((n) => n.fotoId ?? []) ?? []);
  const { invia: leggi, errore } = useInvio();
  const salvataggio = useInvio();
  const cancellazione = useInvio();

  const carica = useCallback(async () => {
    const esito = await leggi(() => api.GET("/api/v1/notizie/tutte"));
    if (esito.ok && esito.data) setElenco(esito.data);
  }, [leggi]);

  useEffect(() => {
    void carica();
  }, [carica]);

  async function salva(dati: DatiNotizia, id?: string) {
    const esito = await salvataggio.invia(() =>
      id ? api.PATCH("/api/v1/notizie/{id}", { params: { path: { id } }, body: dati }) : api.POST("/api/v1/notizie", { body: dati }),
    );
    if (!esito.ok) return;
    setAperta(null);
    await carica();
  }

  async function cancella({ id }: Notizia) {
    await cancellazione.invia(() => api.DELETE("/api/v1/notizie/{id}", { params: { path: { id } } }));
    await carica();
  }

  const oggi = new Intl.DateTimeFormat("sv-SE", { timeZone: "Europe/Rome" }).format(new Date());
  const data = (testo: string) => new Date(testo).toLocaleDateString("it-IT");

  return (
    <PaginaGestione titolo={t("notizie.titolo")} indietro={AREA_GESTIONE}>
      <h1>{t("notizie.titolo")}</h1>
      <p>{t("notizie.spiegazione")}</p>
      <p className="nota">{t("notizie.foto.dopo")}</p>
      <IonButton onClick={() => setAperta(aperta === "nuova" ? null : "nuova")} aria-expanded={aperta === "nuova"}>
        {t("notizie.nuova")}
      </IonButton>
      {aperta === "nuova" && <FormNotizia titolo={t("notizie.nuova")} testoSalva={t("notizie.pubblica")} invio={salvataggio} salva={(dati) => void salva(dati)} />}
      {(errore ?? cancellazione.errore) && <Avviso tipo="errore">{errore ?? cancellazione.errore}</Avviso>}
      {!elenco && !errore && <Caricamento testo={t("comune.caricamento")} />}
      {elenco?.length === 0 && <p>{t("notizie.nessuna")}</p>}
      {elenco?.map((n) => (
        <article key={n.id} className="gruppo" aria-label={n.titolo}>
          <h2>{n.titolo}</h2>
          <p style={{ whiteSpace: "pre-line" }}>{n.testo}</p>
          {n.link && <p>{n.link}</p>}
          <p className="nota">
            {t("notizie.pubblicataIl", { data: data(n.pubblicataIl) })}{" "}
            {n.fineIl && t(n.fineIl < oggi ? "notizie.finitaIl" : "notizie.finoAl", { data: data(n.fineIl) })}
          </p>
          <FotoNotizia notizia={n} url={link[n.fotoId ?? ""]} aggiorna={carica} />
          <IonButton size="small" fill="outline" onClick={() => setAperta(aperta === n.id ? null : n.id)} aria-expanded={aperta === n.id}>
            {t("notizie.correggi")}
          </IonButton>
          <IonButton size="small" fill="clear" disabled={cancellazione.inCorso} onClick={() => setDaCancellare(n)}>
            {t("notizie.cancella")}
          </IonButton>
          {aperta === n.id && <FormNotizia titolo={t("notizie.correggi")} testoSalva={t("notizie.salva")} notizia={n} invio={salvataggio} salva={(dati) => void salva(dati, n.id)} />}
        </article>
      ))}
      <IonAlert
        isOpen={daCancellare !== null}
        header={t("notizie.cancellaDomanda")}
        message={daCancellare?.titolo}
        onDidDismiss={() => setDaCancellare(null)}
        buttons={[
          { text: t("notizie.annulla"), role: "cancel" },
          { text: t("notizie.cancella"), role: "destructive", handler: () => void (daCancellare && cancella(daCancellare)) },
        ]}
      />
    </PaginaGestione>
  );
}
