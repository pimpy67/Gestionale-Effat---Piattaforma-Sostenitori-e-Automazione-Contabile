import { IonButton } from "@ionic/react";
import { useEffect, useId, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { Avviso } from "../../componenti/Avviso";
import { useLinkFoto } from "../../servizi/useLinkFoto";
import { disegnaCartolina } from "./disegnaCartolina";

interface Regalo {
  categoria: string;
  fotoId: string;
}

// "Regala questo aiuto" (FR-CAT-03): una cartolina con la foto dell'aiuto, per chi riceve il regalo.
// Nome e dedica restano nel browser: sono dati di un'altra persona e il gestionale non li salva.
export function Cartolina({ regali }: { regali: Regalo[] }) {
  const { t } = useTranslation();
  const id = useId();
  const [aperta, setAperta] = useState(false);
  const [scelto, setScelto] = useState(0);
  const [nome, setNome] = useState("");
  const [da, setDa] = useState("");
  const [dedica, setDedica] = useState("");
  const [errore, setErrore] = useState(false);
  const [pronta, setPronta] = useState(false);
  const tela = useRef<HTMLCanvasElement>(null);
  const regalo = regali[scelto] ?? regali[0];
  const link = useLinkFoto(aperta && regalo ? [regalo.fotoId] : []);
  const url = regalo && link[regalo.fotoId];

  useEffect(() => {
    if (!aperta || !url || !regalo || !tela.current) return;
    let attuale = true;
    setPronta(false);
    const testi = {
      titolo: nome.trim() ? t("cartolina.per", { nome: nome.trim() }) : t("cartolina.perTe"),
      testo: t("cartolina.testo", { aiuto: regalo.categoria }),
      dedica: dedica.trim(),
      firma: da.trim() ? t("cartolina.firma", { nome: da.trim() }) : "",
      associazione: t("cartolina.associazione"),
    };
    disegnaCartolina(tela.current, url, testi, () => attuale).then(
      () => {
        if (!attuale) return;
        setErrore(false);
        setPronta(true);
      },
      () => attuale && setErrore(true),
    );
    return () => {
      attuale = false;
    };
  }, [aperta, url, regalo, nome, da, dedica, t]);

  function scarica() {
    tela.current?.toBlob(
      (immagine) => {
        if (!immagine) return setErrore(true);
        const indirizzo = URL.createObjectURL(immagine);
        const a = document.createElement("a");
        a.href = indirizzo;
        a.download = "cartolina-effata.jpg";
        a.click();
        setTimeout(() => URL.revokeObjectURL(indirizzo), 1000);
      },
      "image/jpeg",
      0.9,
    );
  }

  if (!regalo) return null;
  return (
    <section aria-labelledby={`${id}-titolo`}>
      <h2 id={`${id}-titolo`}>{t("cartolina.titolo")}</h2>
      <p>{t("cartolina.spiegazione")}</p>
      {!aperta && (
        <IonButton fill="outline" color="secondary" onClick={() => setAperta(true)}>
          {t("cartolina.prepara")}
        </IonButton>
      )}
      {aperta && (
        <div className="cartolina">
          {regali.length > 1 && (
            <div className="campo-file">
              <label htmlFor={`${id}-aiuto`}>{t("cartolina.aiuto")}</label>
              <select id={`${id}-aiuto`} value={scelto} onChange={(e) => setScelto(Number(e.target.value))}>
                {regali.map((r, i) => (
                  <option key={i} value={i}>
                    {r.categoria}
                  </option>
                ))}
              </select>
            </div>
          )}
          <div className="campo-file">
            <label htmlFor={`${id}-nome`}>{t("cartolina.nome")}</label>
            <input id={`${id}-nome`} type="text" maxLength={40} autoComplete="off" value={nome} onChange={(e) => setNome(e.target.value)} />
          </div>
          <div className="campo-file">
            <label htmlFor={`${id}-dedica`}>{t("cartolina.dedica")}</label>
            <textarea id={`${id}-dedica`} rows={3} maxLength={160} value={dedica} onChange={(e) => setDedica(e.target.value)} />
          </div>
          <div className="campo-file">
            <label htmlFor={`${id}-da`}>{t("cartolina.da")}</label>
            <input id={`${id}-da`} type="text" maxLength={40} autoComplete="off" value={da} onChange={(e) => setDa(e.target.value)} />
          </div>
          <p className="nota">{t("cartolina.nonSalvati")}</p>
          <canvas ref={tela} width={1748} height={1240} role="img" aria-label={t("cartolina.anteprima", { aiuto: regalo.categoria })} />
          {errore && <Avviso tipo="errore">{t("cartolina.errore")}</Avviso>}
          <IonButton color="secondary" disabled={!pronta} onClick={scarica}>
            {t("cartolina.scarica")}
          </IonButton>
        </div>
      )}
    </section>
  );
}
