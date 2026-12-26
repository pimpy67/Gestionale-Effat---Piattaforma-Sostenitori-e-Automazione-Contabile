import { IonButton } from "@ionic/react";
import { useState, type FormEvent } from "react";
import { useTranslation } from "react-i18next";
import { Avviso } from "../../../componenti/Avviso";
import { CampoTesto } from "../../../componenti/CampoTesto";
import { api, type Schemi } from "../../../servizi/api";
import { useInvio } from "../../../servizi/useInvio";

type Voce = Schemi["VoceChecklistRisposta"];

// Le prove richieste per rendicontare un intervento di questa categoria (FR-INT-03): si aggiungono,
// si ordinano e si tolgono. "voci" arriva già in ordine; dopo ogni modifica si rilegge dall'API.
export function ChecklistCategoria({ categoriaId, voci, ricarica }: { categoriaId: string; voci: Voce[]; ricarica: () => Promise<void> }) {
  const { t } = useTranslation();
  const [nome, setNome] = useState("");
  const { invia, inCorso, errore, campi } = useInvio();

  async function aggiungi(evento: FormEvent) {
    evento.preventDefault();
    if (!nome.trim()) return;
    const ordine = Math.max(0, ...voci.map((v) => v.ordine)) + 1; // in fondo
    const esito = await invia(() =>
      api.POST("/api/v1/categorie/{id}/voci-checklist", { params: { path: { id: categoriaId } }, body: { nome: nome.trim(), ordine } }),
    );
    if (!esito.ok) return;
    setNome("");
    await ricarica();
  }

  // Due voci possono avere lo stesso numero d'ordine: si rinumera da 1 e si salvano solo quelle cambiate.
  async function sposta(da: number, a: number) {
    const nuove = [...voci];
    nuove.splice(a, 0, ...nuove.splice(da, 1));
    for (const [indice, voce] of nuove.entries()) {
      if (voce.ordine === indice + 1) continue;
      const esito = await invia(() =>
        api.PATCH("/api/v1/categorie/{id}/voci-checklist/{voceId}", {
          params: { path: { id: categoriaId, voceId: voce.id } },
          body: { ordine: indice + 1 },
        }),
      );
      if (!esito.ok) break;
    }
    await ricarica(); // anche dopo un errore: si vede l'ordine davvero salvato
  }

  async function togli(voce: Voce) {
    const esito = await invia(() =>
      api.DELETE("/api/v1/categorie/{id}/voci-checklist/{voceId}", { params: { path: { id: categoriaId, voceId: voce.id } } }),
    );
    if (esito.ok) await ricarica();
  }

  return (
    <section className="pagina-modulo" aria-labelledby="titolo-checklist">
      <h2 id="titolo-checklist">{t("categorie.checklist.titolo")}</h2>
      <p className="nota">{t("categorie.checklist.nota")}</p>
      {voci.length === 0 ? (
        <p>{t("categorie.checklist.vuota")}</p>
      ) : (
        <ol className="voci-checklist">
          {voci.map((voce, i) => (
            <li key={voce.id}>
              <span>{voce.nome}</span>
              <IonButton fill="clear" size="small" disabled={inCorso || i === 0} aria-label={t("categorie.checklist.su", { nome: voce.nome })} onClick={() => void sposta(i, i - 1)}>
                ↑
              </IonButton>
              <IonButton fill="clear" size="small" disabled={inCorso || i === voci.length - 1} aria-label={t("categorie.checklist.giu", { nome: voce.nome })} onClick={() => void sposta(i, i + 1)}>
                ↓
              </IonButton>
              <IonButton fill="clear" size="small" color="danger" disabled={inCorso} aria-label={t("categorie.checklist.togliVoce", { nome: voce.nome })} onClick={() => void togli(voce)}>
                {t("categorie.checklist.togli")}
              </IonButton>
            </li>
          ))}
        </ol>
      )}
      {errore && <Avviso tipo="errore">{errore}</Avviso>}
      <form onSubmit={aggiungi} noValidate aria-label={t("categorie.checklist.aggiungi")}>
        <CampoTesto etichetta={t("categorie.checklist.nuova")} valore={nome} cambia={setNome} name="voce" maxlength={200} aiuto={t("categorie.checklist.esempio")} errore={campi.nome} />
        <IonButton type="submit" fill="outline" disabled={inCorso || !nome.trim()}>
          {t("categorie.checklist.aggiungi")}
        </IonButton>
      </form>
    </section>
  );
}
