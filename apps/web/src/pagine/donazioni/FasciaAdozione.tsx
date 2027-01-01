import { IonButton } from "@ionic/react";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { api, type Schemi } from "../../servizi/api";
import { dataLeggibile, giornoEMese } from "../../servizi/date";
import { inEuro } from "../../servizi/importi";
import { useLettura } from "../../servizi/useLettura";
import { useLinkFoto } from "../../servizi/useLinkFoto";
import { FotoVetrina } from "../vetrina/FotoVetrina";
import { ScegliMetodo } from "./ScegliMetodo";
import { usePagamento } from "./usePagamento";

type Adozione = Schemi["AdozioneMiaRisposta"];
type Contenuto = Schemi["ContenutoRisposta"];
const PAGINA = 100;

// L'elenco va dal più vecchio al più recente: gli ultimi stanno nell'ultima pagina.
async function leggiTipo(codice: string, tipo: Contenuto["tipo"]) {
  const leggi = (page: number) => api.GET("/api/v1/bambini/{codice}/contenuti", { params: { path: { codice }, query: { tipo, page, pageSize: PAGINA } } });
  const prima = await leggi(1);
  const pagine = Math.ceil((prima.data?.totalItems ?? 0) / PAGINA);
  return pagine > 1 ? leggi(pagine) : prima;
}

const ultimoCon = (elenco: Contenuto[], campo: "testo" | "pagella") => elenco.filter((c) => c[campo]).at(-1);

// Ciò che è arrivato di recente. Se manca qualcosa la fascia si vede lo stesso: l'errore lo dà già la pagina del bambino.
async function leggiRecenti(codice: string | null) {
  const risposte = codice ? await Promise.all([leggiTipo(codice, "foto"), leggiTipo(codice, "notizia"), leggiTipo(codice, "pagella")]) : [];
  const [foto = [], notizie = [], pagelle = []] = risposte.map((r) => r.data?.items ?? []);
  const data = { foto: foto.slice(-4).reverse(), notizia: ultimoCon(notizie, "testo"), pagella: ultimoCon(pagelle, "pagella")?.pagella };
  return { data, response: new Response(null, { status: 200 }) };
}

// Un bambino che sostengo, come la pagina di un album: l'ultima foto, l'ultima pagella, l'ultima notizia (SOS-07).
export function FasciaAdozione({ adozione: a }: { adozione: Adozione }) {
  const { t } = useTranslation();
  const [rinnova, setRinnova] = useState(false);
  const { dati: recenti } = useLettura(() => leggiRecenti(a.codiceBambino), a.codiceBambino ?? "");
  const link = useLinkFoto(recenti?.foto.map((f) => f.id) ?? []);
  const [grande, ...piccole] = recenti?.foto ?? [];
  const pagella = recenti?.pagella;
  const notizia = recenti?.notizia;
  const dettagli = [t("sostegni.anni", { count: a.eta }), a.distretto, a.scuola, a.classe, a.compleanno && t("sostegni.compleanno", { giorno: giornoEMese(a.compleanno) })];
  return (
    <li className="fascia">
      <FotoVetrina url={link[grande?.id ?? ""]} descrizione={t("sostegni.ultimaFoto", { nome: a.nomeBambino })} senzaFoto={recenti !== null && !grande} />
      <div className="fascia-testo">
        <h3>{a.nomeBambino}</h3>
        <p className="nota">{dettagli.filter(Boolean).join(" · ")}</p>
        <dl className="cifre">
          {pagella?.totale && (
            <div>
              <dt>{t("sostegni.pagelle.trimestre", { numero: pagella.trimestre, anno: pagella.anno })}</dt>
              <dd>{t("sostegni.pagelle.su", { valore: pagella.totale.punti, massimo: pagella.totale.massimo })}</dd>
            </div>
          )}
          {pagella?.posizione && (
            <div>
              <dt>{t("sostegni.pagelle.posizione")}</dt>
              <dd>{pagella.alunni ? t("sostegni.pagelle.su", { valore: pagella.posizione, massimo: pagella.alunni }) : pagella.posizione}</dd>
            </div>
          )}
          <div>
            <dt>{t("sostegni.insieme")}</dt>
            <dd>{a.inizio.slice(0, 4)}</dd>
          </div>
        </dl>
        <p>
          {a.annualita.map((x) => `${x.anno}: ${t(`sostegni.annualita.${x.stato}`)}`).join(" · ")}
          {a.fine && ` · ${t("sostegni.chiusa", { data: dataLeggibile(a.fine) })}`}
        </p>
        {a.storia && <p className="a-capo">{a.storia}</p>}
        {notizia && (
          <blockquote>
            <p className="a-capo">{notizia.testo}</p>
            <span className="nota">{dataLeggibile(notizia.data)}</span>
          </blockquote>
        )}
        {!a.consensoFoto && a.stato === "attiva" && <p className="nota">{t("sostegni.senzaFoto")}</p>}
        {piccole.length > 0 && (
          <div className="foto-piccole">
            {piccole.map((f) => (
              <FotoVetrina key={f.id} url={link[f.id]} descrizione={t("sostegni.contenuti.altFoto", { data: dataLeggibile(f.data) })} />
            ))}
          </div>
        )}
        <div className="fascia-azioni">
          {a.codiceBambino && <IonButton routerLink={`/sostegni/${a.codiceBambino}`}>{t("sostegni.apriAlbum", { nome: a.nomeBambino })}</IonButton>}
          {a.annoDaRinnovare !== null && !rinnova && (
            <IonButton color="secondary" onClick={() => setRinnova(true)}>
              {t("sostegni.rinnova", { anno: a.annoDaRinnovare })}
            </IonButton>
          )}
        </div>
        {a.annoDaRinnovare !== null && rinnova && <Rinnovo adozione={a} />}
      </div>
    </li>
  );
}

function Rinnovo({ adozione }: { adozione: Adozione }) {
  const { t } = useTranslation();
  const { paga, inCorso, errore } = usePagamento();
  return (
    <div>
      <p>{t("sostegni.rinnovoSpiega", { nome: adozione.nomeBambino, anno: adozione.annoDaRinnovare, importo: inEuro(adozione.importoAnnualeCentesimi) })}</p>
      <ScegliMetodo inCorso={inCorso} errore={errore} paga={(metodo) => void paga(() => api.POST("/api/v1/me/adozioni/{id}/rinnovo", { params: { path: { id: adozione.id } }, body: { regolaAccettata: true, metodo } }))} />
    </div>
  );
}
