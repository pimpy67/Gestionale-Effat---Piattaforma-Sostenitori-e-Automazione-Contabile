import { IonApp, IonRouterOutlet } from "@ionic/react";
import { IonReactRouter } from "@ionic/react-router";
import { Navigate, Route } from "react-router-dom";
import Vetrina from "./pagine/vetrina/Vetrina";
import { Cornice } from "./componenti/Cornice";
import { pigra } from "./componenti/pigra";
import Benvenuto from "./pagine/vetrina/Benvenuto";
import Home from "./pagine/vetrina/Home";
import { FornitoreSessione } from "./sessione/ContestoSessione";
import { PaginaAmministratore } from "./sessione/PaginaAmministratore";
import { PaginaProtetta } from "./sessione/PaginaProtetta";

// Le prime pagine arrivano con l'app; le altre si scaricano quando si aprono (NFR-11).
const Bambini = pigra(() => import("./pagine/amministrazione/bambini/Bambini"));
const SchedaBambino = pigra(() => import("./pagine/amministrazione/bambini/SchedaBambino"));
const Bot = pigra(() => import("./pagine/amministrazione/bot/Bot"));
const Impostazioni = pigra(() => import("./pagine/amministrazione/impostazioni/Impostazioni"));
const TestiEmail = pigra(() => import("./pagine/amministrazione/impostazioni/TestiEmail"));
const Categorie = pigra(() => import("./pagine/amministrazione/categorie/Categorie"));
const SchedaCategoria = pigra(() => import("./pagine/amministrazione/categorie/SchedaCategoria"));
const Famiglie = pigra(() => import("./pagine/amministrazione/famiglie/Famiglie"));
const SchedaFamiglia = pigra(() => import("./pagine/amministrazione/famiglie/SchedaFamiglia"));
const Adozioni = pigra(() => import("./pagine/amministrazione/donazioni/Adozioni"));
const DonazioniAmministratore = pigra(() => import("./pagine/amministrazione/donazioni/Donazioni"));
const Notizie = pigra(() => import("./pagine/amministrazione/notizie/Notizie"));
const Richieste = pigra(() => import("./pagine/amministrazione/richieste/Richieste"));
const SchedaRichiesta = pigra(() => import("./pagine/amministrazione/richieste/SchedaRichiesta"));
const SchedaUtente = pigra(() => import("./pagine/amministrazione/utenti/SchedaUtente"));
const Utenti = pigra(() => import("./pagine/amministrazione/utenti/Utenti"));
const ElencoVoce = pigra(() => import("./pagine/amministrazione/vista-insieme/ElencoVoce"));
const Oggi = pigra(() => import("./pagine/amministrazione/oggi/Oggi"));
const Persona = pigra(() => import("./pagine/amministrazione/vista-insieme/Persona"));
const Ricerca = pigra(() => import("./pagine/amministrazione/vista-insieme/Ricerca"));
const Scadenze = pigra(() => import("./pagine/amministrazione/vista-insieme/Scadenze"));
const VistaInsieme = pigra(() => import("./pagine/amministrazione/vista-insieme/VistaInsieme"));
const AreaRiservata = pigra(() => import("./pagine/area-riservata/AreaRiservata"));
const Accesso = pigra(() => import("./pagine/area-riservata/accesso/Accesso"));
const ConfermaEmail = pigra(() => import("./pagine/area-riservata/accesso/ConfermaEmail"));
const ConfermaNuovaEmail = pigra(() => import("./pagine/area-riservata/accesso/ConfermaNuovaEmail"));
const Consegna = pigra(() => import("./pagine/amministrazione/interventi/Consegna"));
const CoseDaFare = pigra(() => import("./pagine/amministrazione/interventi/CoseDaFare"));
const Interventi = pigra(() => import("./pagine/amministrazione/interventi/Interventi"));
const SchedaIntervento = pigra(() => import("./pagine/amministrazione/interventi/SchedaIntervento"));
const SchedaAiuto = pigra(() => import("./pagine/donazioni/SchedaAiuto"));
const Padrini = pigra(() => import("./pagine/amministrazione/padrini/Padrini"));
const Profilo = pigra(() => import("./pagine/area-riservata/profilo/Profilo"));
const EntraConLink = pigra(() => import("./pagine/vetrina/EntraConLink"));
const EntraOspite = pigra(() => import("./pagine/area-riservata/accesso/EntraOspite"));
const NuovaPassword = pigra(() => import("./pagine/area-riservata/accesso/NuovaPassword"));
const PasswordDimenticata = pigra(() => import("./pagine/area-riservata/accesso/PasswordDimenticata"));
const Registrazione = pigra(() => import("./pagine/area-riservata/accesso/Registrazione"));
const Crediti = pigra(() => import("./pagine/donazioni/Crediti"));
const Dona = pigra(() => import("./pagine/donazioni/Dona"));
const Donazioni = pigra(() => import("./pagine/donazioni/Donazioni"));
const Pagamento = pigra(() => import("./pagine/donazioni/Pagamento"));
const SchedaDonazione = pigra(() => import("./pagine/donazioni/SchedaDonazione"));
const SchedaSostegno = pigra(() => import("./pagine/donazioni/SchedaSostegno"));
const Carrello = pigra(() => import("./pagine/vetrina/Carrello"));
const RichiestaInVetrina = pigra(() => import("./pagine/vetrina/RichiestaInVetrina"));
const InformativaPrivacy = pigra(() => import("./pagine/vetrina/InformativaPrivacy"));

// Un'unica app per tutti i ruoli (cap. 10.1): le sezioni si aggiungeranno qui,
// una per area d'uso (vetrina, area riservata, cose da fare, amministrazione).
// Le pagine riservate vanno avvolte in <PaginaProtetta>, quelle dell'amministratore in <PaginaAmministratore>.
// /benvenuto è il link promozionale (FR-REG-05); /accesso, /conferma-email, /conferma-nuova-email, /nuova-password
// e /ospite sono i percorsi dei link nelle email dell'API. /entra è il link diretto alla vetrina (FR-REG-08).
export default function App() {
  return (
    <IonApp>
      <FornitoreSessione>
        <IonReactRouter>
          <Cornice>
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
              <Route path="/entra" element={<EntraConLink />} />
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
                path="/amministrazione/oggi"
                element={
                  <PaginaAmministratore>
                    <Oggi />
                  </PaginaAmministratore>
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
          </Cornice>
        </IonReactRouter>
      </FornitoreSessione>
    </IonApp>
  );
}
