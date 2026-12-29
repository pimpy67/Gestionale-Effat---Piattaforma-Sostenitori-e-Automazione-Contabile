import { IonApp, IonRouterOutlet } from "@ionic/react";
import { IonReactRouter } from "@ionic/react-router";
import { Navigate, Route } from "react-router-dom";
import Bambini from "./pagine/amministrazione/bambini/Bambini";
import SchedaBambino from "./pagine/amministrazione/bambini/SchedaBambino";
import Bot from "./pagine/amministrazione/bot/Bot";
import Impostazioni from "./pagine/amministrazione/impostazioni/Impostazioni";
import TestiEmail from "./pagine/amministrazione/impostazioni/TestiEmail";
import Categorie from "./pagine/amministrazione/categorie/Categorie";
import SchedaCategoria from "./pagine/amministrazione/categorie/SchedaCategoria";
import Famiglie from "./pagine/amministrazione/famiglie/Famiglie";
import SchedaFamiglia from "./pagine/amministrazione/famiglie/SchedaFamiglia";
import Adozioni from "./pagine/amministrazione/donazioni/Adozioni";
import DonazioniAmministratore from "./pagine/amministrazione/donazioni/Donazioni";
import Notizie from "./pagine/amministrazione/notizie/Notizie";
import Richieste from "./pagine/amministrazione/richieste/Richieste";
import SchedaRichiesta from "./pagine/amministrazione/richieste/SchedaRichiesta";
import SchedaUtente from "./pagine/amministrazione/utenti/SchedaUtente";
import Utenti from "./pagine/amministrazione/utenti/Utenti";
import ElencoVoce from "./pagine/amministrazione/vista-insieme/ElencoVoce";
import Persona from "./pagine/amministrazione/vista-insieme/Persona";
import Ricerca from "./pagine/amministrazione/vista-insieme/Ricerca";
import Scadenze from "./pagine/amministrazione/vista-insieme/Scadenze";
import VistaInsieme from "./pagine/amministrazione/vista-insieme/VistaInsieme";
import AreaRiservata from "./pagine/area-riservata/AreaRiservata";
import Accesso from "./pagine/area-riservata/accesso/Accesso";
import ConfermaEmail from "./pagine/area-riservata/accesso/ConfermaEmail";
import ConfermaNuovaEmail from "./pagine/area-riservata/accesso/ConfermaNuovaEmail";
import Consegna from "./pagine/amministrazione/interventi/Consegna";
import CoseDaFare from "./pagine/amministrazione/interventi/CoseDaFare";
import Interventi from "./pagine/amministrazione/interventi/Interventi";
import SchedaIntervento from "./pagine/amministrazione/interventi/SchedaIntervento";
import SchedaAiuto from "./pagine/donazioni/SchedaAiuto";
import Padrini from "./pagine/amministrazione/padrini/Padrini";
import Profilo from "./pagine/area-riservata/profilo/Profilo";
import EntraOspite from "./pagine/area-riservata/accesso/EntraOspite";
import NuovaPassword from "./pagine/area-riservata/accesso/NuovaPassword";
import PasswordDimenticata from "./pagine/area-riservata/accesso/PasswordDimenticata";
import Registrazione from "./pagine/area-riservata/accesso/Registrazione";
import Crediti from "./pagine/donazioni/Crediti";
import Dona from "./pagine/donazioni/Dona";
import Donazioni from "./pagine/donazioni/Donazioni";
import Pagamento from "./pagine/donazioni/Pagamento";
import SchedaDonazione from "./pagine/donazioni/SchedaDonazione";
import SchedaSostegno from "./pagine/donazioni/SchedaSostegno";
import Carrello from "./pagine/vetrina/Carrello";
import RichiestaInVetrina from "./pagine/vetrina/RichiestaInVetrina";
import Vetrina from "./pagine/vetrina/Vetrina";
import Benvenuto from "./pagine/vetrina/Benvenuto";
import Home from "./pagine/vetrina/Home";
import InformativaPrivacy from "./pagine/vetrina/InformativaPrivacy";
import { FornitoreSessione } from "./sessione/ContestoSessione";
import { PaginaAmministratore } from "./sessione/PaginaAmministratore";
import { PaginaProtetta } from "./sessione/PaginaProtetta";

// Un'unica app per tutti i ruoli (cap. 10.1): le sezioni si aggiungeranno qui,
// una per area d'uso (vetrina, area riservata, cose da fare, amministrazione).
// Le pagine riservate vanno avvolte in <PaginaProtetta>, quelle dell'amministratore in <PaginaAmministratore>.
// /benvenuto è il link promozionale (FR-REG-05); /accesso, /conferma-email, /conferma-nuova-email, /nuova-password
// e /ospite sono i percorsi dei link nelle email dell'API.
export default function App() {
  return (
    <IonApp>
      <FornitoreSessione>
        <IonReactRouter>
          <IonRouterOutlet>
            <Route path="/" element={<Home />} />
            <Route path="/benvenuto" element={<Benvenuto />} />
            <Route
              path="/vetrina"
              element={
                <PaginaProtetta ingresso="/benvenuto">
                  <Vetrina />
                </PaginaProtetta>
              }
            />
            <Route
              path="/vetrina/:codice"
              element={
                <PaginaProtetta ingresso="/benvenuto">
                  <RichiestaInVetrina />
                </PaginaProtetta>
              }
            />
            <Route
              path="/carrello"
              element={
                <PaginaProtetta ingresso="/benvenuto">
                  <Carrello />
                </PaginaProtetta>
              }
            />
            <Route path="/informativa-privacy" element={<InformativaPrivacy />} />
            <Route path="/ospite" element={<EntraOspite />} />
            <Route path="/accesso" element={<Accesso />} />
            <Route path="/registrazione" element={<Registrazione />} />
            <Route path="/conferma-email" element={<ConfermaEmail />} />
            <Route path="/conferma-nuova-email" element={<ConfermaNuovaEmail />} />
            <Route
              path="/profilo"
              element={
                <PaginaProtetta>
                  <Profilo />
                </PaginaProtetta>
              }
            />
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
            <Route
              path="/amministrazione/ricerca"
              element={
                <PaginaAmministratore>
                  <Ricerca />
                </PaginaAmministratore>
              }
            />
            <Route
              path="/amministrazione/persone/:id"
              element={
                <PaginaAmministratore>
                  <Persona />
                </PaginaAmministratore>
              }
            />
            <Route
              path="/amministrazione/scadenze"
              element={
                <PaginaAmministratore>
                  <Scadenze />
                </PaginaAmministratore>
              }
            />
            <Route
              path="/amministrazione/vista-insieme"
              element={
                <PaginaAmministratore volontari>
                  <VistaInsieme />
                </PaginaAmministratore>
              }
            />
            <Route
              path="/amministrazione/vista-insieme/:voce"
              element={
                <PaginaAmministratore>
                  <ElencoVoce />
                </PaginaAmministratore>
              }
            />
            <Route
              path="/amministrazione/utenti"
              element={
                <PaginaAmministratore>
                  <Utenti />
                </PaginaAmministratore>
              }
            />
            <Route
              path="/amministrazione/utenti/:id"
              element={
                <PaginaAmministratore>
                  <SchedaUtente />
                </PaginaAmministratore>
              }
            />
            <Route
              path="/amministrazione/impostazioni"
              element={
                <PaginaAmministratore>
                  <Impostazioni />
                </PaginaAmministratore>
              }
            />
            <Route
              path="/amministrazione/impostazioni/email"
              element={
                <PaginaAmministratore>
                  <TestiEmail />
                </PaginaAmministratore>
              }
            />
            <Route
              path="/amministrazione/bot"
              element={
                <PaginaAmministratore>
                  <Bot />
                </PaginaAmministratore>
              }
            />
            <Route
              path="/amministrazione/famiglie"
              element={
                <PaginaAmministratore>
                  <Famiglie />
                </PaginaAmministratore>
              }
            />
            <Route
              path="/amministrazione/famiglie/:id"
              element={
                <PaginaAmministratore>
                  <SchedaFamiglia />
                </PaginaAmministratore>
              }
            />
            <Route
              path="/amministrazione/bambini"
              element={
                <PaginaAmministratore volontari>
                  <Bambini />
                </PaginaAmministratore>
              }
            />
            <Route
              path="/amministrazione/bambini/:codice"
              element={
                <PaginaAmministratore volontari>
                  <SchedaBambino />
                </PaginaAmministratore>
              }
            />
            <Route
              path="/amministrazione/notizie"
              element={
                <PaginaAmministratore>
                  <Notizie />
                </PaginaAmministratore>
              }
            />
            <Route
              path="/amministrazione/categorie"
              element={
                <PaginaAmministratore permesso="prepara_richieste">
                  <Categorie />
                </PaginaAmministratore>
              }
            />
            <Route
              path="/amministrazione/categorie/:id"
              element={
                <PaginaAmministratore permesso="prepara_richieste">
                  <SchedaCategoria />
                </PaginaAmministratore>
              }
            />
            <Route
              path="/amministrazione/richieste"
              element={
                <PaginaAmministratore permesso="prepara_richieste">
                  <Richieste />
                </PaginaAmministratore>
              }
            />
            <Route
              path="/amministrazione/richieste/:id"
              element={
                <PaginaAmministratore permesso="prepara_richieste">
                  <SchedaRichiesta />
                </PaginaAmministratore>
              }
            />
            <Route
              path="/dona"
              element={
                <PaginaProtetta>
                  <Dona />
                </PaginaProtetta>
              }
            />
            <Route
              path="/pagamento"
              element={
                <PaginaProtetta>
                  <Pagamento />
                </PaginaProtetta>
              }
            />
            <Route
              path="/donazioni"
              element={
                <PaginaProtetta>
                  <Donazioni />
                </PaginaProtetta>
              }
            />
            <Route
              path="/donazioni/:id"
              element={
                <PaginaProtetta>
                  <SchedaDonazione />
                </PaginaProtetta>
              }
            />
            <Route
              path="/crediti"
              element={
                <PaginaProtetta>
                  <Crediti />
                </PaginaProtetta>
              }
            />
            <Route
              path="/sostegni/aiuti/:id"
              element={
                <PaginaProtetta>
                  <SchedaAiuto />
                </PaginaProtetta>
              }
            />
            <Route
              path="/amministrazione/cose-da-fare"
              element={
                <PaginaAmministratore volontari>
                  <CoseDaFare />
                </PaginaAmministratore>
              }
            />
            <Route
              path="/amministrazione/consegna"
              element={
                <PaginaAmministratore permesso="carica_prove">
                  <Consegna />
                </PaginaAmministratore>
              }
            />
            <Route
              path="/amministrazione/interventi"
              element={
                <PaginaAmministratore permesso="carica_prove">
                  <Interventi />
                </PaginaAmministratore>
              }
            />
            <Route
              path="/amministrazione/interventi/:id"
              element={
                <PaginaAmministratore permesso="carica_prove">
                  <SchedaIntervento />
                </PaginaAmministratore>
              }
            />
            <Route
              path="/sostegni/:codice"
              element={
                <PaginaProtetta>
                  <SchedaSostegno />
                </PaginaProtetta>
              }
            />
            <Route
              path="/amministrazione/donazioni"
              element={
                <PaginaAmministratore>
                  <DonazioniAmministratore />
                </PaginaAmministratore>
              }
            />
            <Route
              path="/amministrazione/adozioni"
              element={
                <PaginaAmministratore>
                  <Adozioni />
                </PaginaAmministratore>
              }
            />
            <Route
              path="/amministrazione/padrini"
              element={
                <PaginaAmministratore>
                  <Padrini />
                </PaginaAmministratore>
              }
            />
            <Route path="*" element={<Navigate to="/" replace />} />
          </IonRouterOutlet>
        </IonReactRouter>
      </FornitoreSessione>
    </IonApp>
  );
}
