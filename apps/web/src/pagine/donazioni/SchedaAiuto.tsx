import { useTranslation } from "react-i18next";
import { useParams } from "react-router-dom";
import { Avviso } from "../../componenti/Avviso";
import { Caricamento } from "../../componenti/Caricamento";
import { PaginaGestione } from "../../componenti/PaginaGestione";
import { api } from "../../servizi/api";
import { dataLeggibile } from "../../servizi/date";
import { useLettura } from "../../servizi/useLettura";
import { useLinkFoto } from "../../servizi/useLinkFoto";

// Un aiuto che ho sostenuto, con le prove che è arrivato (SOS-07 AC-02, AC-03).
export default function SchedaAiuto() {
  const { t } = useTranslation();
  const { id = "" } = useParams();
  const { dati, errore } = useLettura(() => api.GET("/api/v1/me/interventi/{id}", { params: { path: { id } } }), id);
  const link = useLinkFoto(dati?.prove.flatMap((p) => p.file.map((f) => f.id)) ?? []);

  return (
    <PaginaGestione titolo={t("aiuto.titolo")} indietro="/area-riservata">
      {errore && <Avviso tipo="errore">{errore}</Avviso>}
      {!dati && !errore && <Caricamento testo={t("comune.caricamento")} />}
      {dati && (
        <>
          <h1>{dati.titolo ?? dati.categoria}</h1>
          <p>{[dati.nomeBambino, dati.titolo && dati.categoria, t(dati.consegna ? "aiuto.consegnatoIl" : "aiuto.dal", { data: dataLeggibile(dati.dal) })].filter(Boolean).join(" · ")}</p>
          <p>
            <strong>{t(`aiuto.stati.${dati.stato}`)}</strong>
          </p>
          {dati.consensoFoto ? <p className="nota">{t("sostegni.avvisoMinore")}</p> : <p className="nota">{t("sostegni.senzaFoto")}</p>}
          {dati.prove.map((p) => (
            <section key={p.id} aria-label={p.nome}>
              <h2>{p.nome}</h2>
              <p>{p.completataIl ? t("aiuto.arrivata", { data: dataLeggibile(p.completataIl) }) : t("aiuto.inAttesa")}</p>
              {p.file.length > 0 && (
                <ul className="foto-richiesta" aria-label={p.nome}>
                  {p.file.map((f) => (
                    <li key={f.id}>
                      {f.tipo === "foto" && link[f.id] && <img src={link[f.id]} alt={t("sostegni.contenuti.altFoto", { data: dataLeggibile(f.creatoIl) })} />}
                      {f.testo && <p style={{ whiteSpace: "pre-line" }}>{f.testo}</p>}
                      {link[f.id] && (
                        <a href={link[f.id]} target="_blank" rel="noopener noreferrer">
                          {t(f.tipo === "foto" ? "sostegni.contenuti.apriFoto" : "interventi.apriDocumento")}
                        </a>
                      )}
                    </li>
                  ))}
                </ul>
              )}
            </section>
          ))}
        </>
      )}
    </PaginaGestione>
  );
}
