import { useState } from "react";
import { useTranslation } from "react-i18next";
import { useParams } from "react-router-dom";
import { Avviso } from "../../componenti/Avviso";
import { Caricamento } from "../../componenti/Caricamento";
import { PaginaGestione } from "../../componenti/PaginaGestione";
import { Paginazione } from "../../componenti/Paginazione";
import { api } from "../../servizi/api";
import { dataLeggibile } from "../../servizi/date";
import { useLettura } from "../../servizi/useLettura";
import { useLinkFoto } from "../../servizi/useLinkFoto";
import { TabellaPagelle } from "./TabellaPagelle";

const TIPI = ["foto", "notizia", "pagella"] as const;

// Foto, notizie e pagelle del bambino che sostengo (SOS-07). Che cosa si vede lo decide l'API.
export default function SchedaSostegno() {
  const { t } = useTranslation();
  const { codice = "" } = useParams();
  const { dati } = useLettura(() => api.GET("/api/v1/me/sostegni"), "sostegni");
  const nome = dati?.adozioni.find((a) => a.codiceBambino === codice)?.nomeBambino;
  return (
    <PaginaGestione titolo={t("sostegni.scheda")} indietro="/area-riservata">
      <h1>{nome ? t("sostegni.album", { nome }) : t("sostegni.scheda")}</h1>
      <p className="nota">{t("sostegni.avvisoMinore")}</p>
      {TIPI.map((tipo) => (
        <Contenuti key={tipo} codice={codice} tipo={tipo} />
      ))}
    </PaginaGestione>
  );
}

function Contenuti({ codice, tipo }: { codice: string; tipo: (typeof TIPI)[number] }) {
  const { t } = useTranslation();
  const [pagina, setPagina] = useState(1);
  const { dati, errore } = useLettura(() => api.GET("/api/v1/bambini/{codice}/contenuti", { params: { path: { codice }, query: { tipo, page: pagina } } }), `${codice}/${tipo}/${pagina}`);
  const link = useLinkFoto(tipo === "notizia" ? [] : (dati?.items.map((c) => c.id) ?? []));
  const titolo = t(`sostegni.contenuti.${tipo}`);
  return (
    <section aria-label={titolo}>
      <h2>{titolo}</h2>
      {errore && <Avviso tipo="errore">{errore}</Avviso>}
      {!dati && !errore && <Caricamento testo={t("comune.caricamento")} />}
      {dati?.items.length === 0 && <p className="nota">{t("sostegni.contenuti.vuoto")}</p>}
      {dati && dati.items.length > 0 && tipo === "pagella" && <TabellaPagelle pagelle={dati.items} link={link} />}
      {dati && dati.items.length > 0 && tipo !== "pagella" && (
        <ul className={tipo === "foto" ? "foto-album" : "notizie-album"} aria-label={titolo}>
          {dati.items.map((c) => (
            <li key={c.id}>
              {tipo === "foto" && link[c.id] && <img src={link[c.id]} alt={t("sostegni.contenuti.altFoto", { data: dataLeggibile(c.data) })} />}
              {c.testo && <p className="a-capo">{c.testo}</p>}
              <span className="nota">{dataLeggibile(c.data)}</span>{" "}
              {tipo === "foto" && link[c.id] && (
                <a href={link[c.id]} target="_blank" rel="noopener noreferrer">
                  {t("sostegni.contenuti.apriFoto")}
                </a>
              )}
            </li>
          ))}
        </ul>
      )}
      {dati && dati.totalItems > dati.pageSize && <Paginazione pagina={dati.page} dimensione={dati.pageSize} totale={dati.totalItems} vai={setPagina} />}
    </section>
  );
}
