import { IonApp, IonRouterOutlet } from "@ionic/react";
import { IonReactRouter } from "@ionic/react-router";
import { Navigate, Route } from "react-router-dom";
import Home from "./pagine/vetrina/Home";

// Un'unica app per tutti i ruoli (cap. 10.1): le sezioni si aggiungeranno qui,
// una per area d'uso (vetrina, area riservata, cose da fare, amministrazione).
export default function App() {
  return (
    <IonApp>
      <IonReactRouter>
        <IonRouterOutlet>
          <Route path="/" element={<Home />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </IonRouterOutlet>
      </IonReactRouter>
    </IonApp>
  );
}
