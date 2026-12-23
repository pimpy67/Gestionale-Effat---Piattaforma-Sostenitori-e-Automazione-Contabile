import { Navigate, useLocation } from "react-router-dom";
import { percorsoRitorno } from "./ritorno";

// Dopo l'accesso riporta alla pagina di partenza (SOS-01 AC-02).
// Ionic tiene viva la pagina di accesso mentre passa alla successiva: fuori da /accesso l'indirizzo
// non contiene più "ritorno", e senza questo controllo si finirebbe sempre nell'area riservata.
export function TornaDopoAccesso() {
  const { pathname, search } = useLocation();
  if (pathname !== "/accesso") return null;
  return <Navigate to={percorsoRitorno(new URLSearchParams(search).get("ritorno"))} replace />;
}
