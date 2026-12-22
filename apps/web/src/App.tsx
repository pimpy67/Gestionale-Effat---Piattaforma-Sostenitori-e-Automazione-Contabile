import { IonApp, IonRouterOutlet } from "@ionic/react";
import { IonReactRouter } from "@ionic/react-router";
import { Navigate, Route } from "react-router-dom";
import AreaRiservata from "./pagine/area-riservata/AreaRiservata";
import Accesso from "./pagine/area-riservata/accesso/Accesso";
import ConfermaEmail from "./pagine/area-riservata/accesso/ConfermaEmail";
import NuovaPassword from "./pagine/area-riservata/accesso/NuovaPassword";
import PasswordDimenticata from "./pagine/area-riservata/accesso/PasswordDimenticata";
import Registrazione from "./pagine/area-riservata/accesso/Registrazione";
import Home from "./pagine/vetrina/Home";
import { FornitoreSessione } from "./sessione/ContestoSessione";
import { PaginaProtetta } from "./sessione/PaginaProtetta";

// Un'unica app per tutti i ruoli (cap. 10.1): le sezioni si aggiungeranno qui,
// una per area d'uso (vetrina, area riservata, cose da fare, amministrazione).
// Le pagine riservate vanno avvolte in <PaginaProtetta>.
// I percorsi di accesso, conferma e nuova password sono quelli dei link nelle email dell'API.
export default function App() {
  return (
    <IonApp>
      <FornitoreSessione>
        <IonReactRouter>
          <IonRouterOutlet>
            <Route path="/" element={<Home />} />
            <Route path="/accesso" element={<Accesso />} />
            <Route path="/registrazione" element={<Registrazione />} />
            <Route path="/conferma-email" element={<ConfermaEmail />} />
            <Route path="/password-dimenticata" element={<PasswordDimenticata />} />
            <Route path="/nuova-password" element={<NuovaPassword />} />
            <Route
              path="/area-riservata"
              element={
                <PaginaProtetta>
                  <AreaRiservata />
                </PaginaProtetta>
              }
            />
            <Route path="*" element={<Navigate to="/" replace />} />
          </IonRouterOutlet>
        </IonReactRouter>
      </FornitoreSessione>
    </IonApp>
  );
}
