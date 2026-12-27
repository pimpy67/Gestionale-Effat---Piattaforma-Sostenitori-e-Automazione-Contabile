import { useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { Link, useSearchParams } from "react-router-dom";
import { Avviso } from "../../../componenti/Avviso";
import { Caricamento } from "../../../componenti/Caricamento";
import { PaginaModulo } from "../../../componenti/PaginaModulo";
import { api } from "../../../servizi/api";
import { useInvio } from "../../../servizi/useInvio";
import { useSessione } from "../../../sessione/ContestoSessione";

// Il link arrivato alla nuova email (SOS-09 AC-02). Vale anche da un dispositivo dove non si è entrati.
export default function ConfermaNuovaEmail() {
  const { t } = useTranslation();
  const token = useSearchParams()[0].get("token");
  const { stato, aggiornaProfilo } = useSessione();
  const { errore, invia } = useInvio();
  const giaInviato = useRef(false); // il link si usa una volta: in sviluppo React esegue gli effetti due volte
  const [fatto, setFatto] = useState(false);

  useEffect(() => {
    if (!token || giaInviato.current) return;
    giaInviato.current = true;
    void invia(() => api.POST("/api/v1/auth/cambio-email/conferma", { body: { token } })).then((esito) => setFatto(esito.ok));
  }, [token, invia]);

  const dentro = stato.fase === "autenticato";
  useEffect(() => {
    if (fatto && dentro) void aggiornaProfilo();
  }, [fatto, dentro, aggiornaProfilo]);

  const problema = token ? errore : t("confermaEmail.linkMancante");
  return (
    <PaginaModulo titolo={t("profilo.email.titolo")}>
      <h1>{t("profilo.email.titolo")}</h1>
      {problema && <Avviso tipo="errore">{problema}</Avviso>}
      {!problema && !fatto && <Caricamento testo={t("comune.caricamento")} />}
      {fatto && <Avviso tipo="successo">{t("profilo.email.confermata")}</Avviso>}
      {(problema || fatto) && (
        <p className="collegamenti-modulo">
          <Link to={dentro ? "/profilo" : "/accesso"}>{t(dentro ? "profilo.titolo" : "accesso.titolo")}</Link>
        </p>
      )}
    </PaginaModulo>
  );
}
