import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { api, type Schemi } from "../../servizi/api";
import { useInvio } from "../../servizi/useInvio";
import { useLinkFoto } from "../../servizi/useLinkFoto";
import { FotoVetrina } from "./FotoVetrina";

// Le notizie dell'associazione nella vetrina e nell'area riservata (FR-INF-01).
// Se non si caricano, la pagina intorno funziona lo stesso.
export function ElencoNotizie() {
  const { t } = useTranslation();
  const [notizie, setNotizie] = useState<Schemi["NotiziaRisposta"][]>([]);
  const link = useLinkFoto(notizie.flatMap((n) => n.fotoId ?? []));
  const { invia: leggi } = useInvio();

  useEffect(() => {
    void leggi(() => api.GET("/api/v1/notizie")).then((esito) => {
      if (esito.ok && esito.data) setNotizie(esito.data);
    });
  }, [leggi]);

  if (notizie.length === 0) return null;
  return (
    <section aria-label={t("notizie.titolo")}>
      <h2>{t("notizie.titolo")}</h2>
      {notizie.map((n) => (
        <article key={n.id} className="gruppo">
          <h3>{n.titolo}</h3>
          {n.fotoId && (
            <div className="foto-notizia">
              <FotoVetrina url={link[n.fotoId]} descrizione={t("notizie.foto.alt", { titolo: n.titolo })} />
            </div>
          )}
          <p style={{ whiteSpace: "pre-line" }}>{n.testo}</p>
          {n.link && (
            <p>
              <a href={n.link} target="_blank" rel="noopener noreferrer">
                {t("notizie.leggi")}
                <span className="solo-lettori">: {n.titolo}</span>
              </a>
            </p>
          )}
          <p className="nota">{new Date(n.pubblicataIl).toLocaleDateString("it-IT", { dateStyle: "long" })}</p>
        </article>
      ))}
    </section>
  );
}
