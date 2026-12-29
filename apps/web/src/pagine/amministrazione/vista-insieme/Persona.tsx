import { Fragment, type ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { Link, useParams } from "react-router-dom";
import { Avviso } from "../../../componenti/Avviso";
import { Caricamento } from "../../../componenti/Caricamento";
import { PaginaGestione } from "../../../componenti/PaginaGestione";
import { api } from "../../../servizi/api";
import { dataLeggibile } from "../../../servizi/date";
import { inEuro } from "../../../servizi/importi";
import { useLettura } from "../../../servizi/useLettura";

// Tutto quello che riguarda una persona, in una pagina sola (AMM-07, FR-REP-02).
export default function Persona() {
  const { t } = useTranslation();
  const { id = "" } = useParams();
  const { dati: p, errore } = useLettura(() => api.GET("/api/v1/persone/{id}", { params: { path: { id } } }), id);
  if (!p) {
    return (
      <PaginaGestione titolo={t("persona.titolo")} indietro="/amministrazione/ricerca">
        {errore ? <Avviso tipo="errore">{errore}</Avviso> : <Caricamento testo={t("comune.caricamento")} />}
      </PaginaGestione>
    );
  }
  const segni = [p.padrinoStorico && t("persona.padrinoStorico"), p.archiviato && t("persona.archiviato")].filter(Boolean).join(" · ");
  const campi = [
    [t("campi.email"), p.email],
    [t("persona.telefono"), p.telefono],
    [t("persona.provincia"), p.provincia],
    [t("persona.codiceFiscale"), p.codiceFiscale],
    [t("persona.aventeDiritto"), p.aventeDiritto],
    [t("persona.iban"), p.iban.join(", ")],
    [t("persona.ruoli"), p.utenteId ? p.ruoli.map((r) => t(`ruoli.${r}`, { defaultValue: r })).join(", ") : t("persona.senzaAccount")],
  ].filter(([, valore]) => valore);
  return (
    <PaginaGestione titolo={t("persona.titolo")} indietro="/amministrazione/ricerca">
      <h1>{p.nome}</h1>
      {segni && <p className="nota">{segni}</p>}
      <dl className="dati">
        {campi.map(([nome, valore]) => (
          <Fragment key={nome}>
            <dt>{nome}</dt>
            <dd>{valore}</dd>
          </Fragment>
        ))}
      </dl>
      {p.utenteId && <Link to={`/amministrazione/utenti/${p.utenteId}`}>{t("persona.account")}</Link>}

      <Parte nome="donazioni" totale={p.totaleDonazioni}>
        {p.donazioni.map((d) => (
          <Riga key={d.id} titolo={d.voci.join(", ")} nota={[dataLeggibile(d.data), t(`donazioni.metodi.${d.metodo}`), t(`donazioni.stati.${d.stato}`)]} importo={d.importoCentesimi} />
        ))}
      </Parte>
      <Parte nome="adozioni" totale={p.adozioni.length}>
        {p.adozioni.map((a) => (
          <Riga
            key={a.id}
            titolo={a.codiceBambino ? <Link to={`/amministrazione/bambini/${a.codiceBambino}`}>{a.nomeBambino}</Link> : a.nomeBambino}
            nota={[a.fine ? t("persona.chiusa", { data: dataLeggibile(a.fine) }) : t("persona.attiva", { data: dataLeggibile(a.inizio) }), a.motivoChiusura, ...a.annualita.map((x) => `${x.anno}: ${t(`sostegni.annualita.${x.stato}`)}`)]}
          />
        ))}
      </Parte>
      <Parte nome="interventi" totale={p.totaleInterventi}>
        {p.interventi.map((i) => (
          <Riga key={i.id} titolo={<Link to={`/amministrazione/interventi/${i.id}`}>{i.titolo}</Link>} nota={[i.beneficiario, t(`sostegni.stati.${i.stato}`)]} />
        ))}
      </Parte>
      <Parte nome="crediti" totale={p.crediti.length}>
        {p.crediti.map((c) => (
          <Riga key={c.id} titolo={c.categoria} nota={[t(`persona.creditoStati.${c.stato}`, { data: dataLeggibile(c.scadeIl) })]} importo={c.importoCentesimi} />
        ))}
      </Parte>
      <Parte nome="comunicazioni" totale={p.totaleComunicazioni}>
        {p.comunicazioni.map((e) => (
          <Riga key={e.id} titolo={t(`persona.modelli.${e.modello}`, { defaultValue: e.modello })} nota={[dataLeggibile(e.data), t(`persona.emailStati.${e.stato}`)]} />
        ))}
      </Parte>
    </PaginaGestione>
  );
}

function Parte({ nome, totale, children }: { nome: string; totale: number; children: ReactNode[] }) {
  const { t } = useTranslation();
  const titolo = t(`persona.${nome}`, { count: totale });
  return (
    <section aria-label={titolo}>
      <h2>{titolo}</h2>
      {totale === 0 ? <p className="nota">{t("persona.nessuno")}</p> : <ul className="righe-carrello">{children}</ul>}
      {totale > children.length && <p className="nota">{t("persona.ultime", { quante: children.length })}</p>}
    </section>
  );
}

function Riga({ titolo, nota, importo }: { titolo: ReactNode; nota: (string | null)[]; importo?: number }) {
  return (
    <li>
      <div>
        {titolo}
        <br />
        <span className="nota">{nota.filter(Boolean).join(" · ")}</span>
      </div>
      {importo !== undefined && <strong>{inEuro(importo)}</strong>}
    </li>
  );
}
