import QRCode from "qrcode";
import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";

// QR code del collegamento otpauth (cap. 13.1, verifica in due passaggi): si scansiona
// con l'app di autenticazione. Il collegamento resta anche come link, per chi usa il telefono.
export function CodiceQr({ testo }: { testo: string }) {
  const { t } = useTranslation();
  const [immagine, setImmagine] = useState<string | null>(null);

  useEffect(() => {
    let attivo = true;
    QRCode.toDataURL(testo, { margin: 1, width: 220 }).then((url) => {
      if (attivo) setImmagine(url);
    });
    return () => {
      attivo = false;
    };
  }, [testo]);

  if (!immagine) return null;
  return <img src={immagine} width={220} height={220} alt={t("accesso.attivazione.qrAlt")} />;
}
