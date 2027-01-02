import { IonIcon } from "@ionic/react";
import { cartOutline, eyeOutline, heartOutline, personOutline } from "ionicons/icons";
import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { Link, NavLink, useLocation } from "react-router-dom";
import { menuPer, PASSI, passiDi, sezioneDi } from "../pagine/amministrazione/menu";
import { useSessione, type Profilo } from "../sessione/ContestoSessione";
import { AREA_GESTIONE, areaDiGestione, puoDonare, puoGestire } from "../sessione/PaginaAmministratore";
import { useTemaGestione } from "../tema/tema";
import { Marchio } from "./Marchio";

// Ciò che sta intorno a ogni pagina: la barra dei sostenitori in alto oppure, per chi gestisce, il menu a sinistra (cap. 10.1).
export function Cornice({ children }: { children: ReactNode }) {
  const { pathname, search } = useLocation();
  const { stato } = useSessione();
  const profilo = stato.fase === "autenticato" ? stato.profilo : null;
  const gestisce = profilo !== null && menuPer(profilo).length > 0;
  const gestione = gestisce && (pathname.startsWith("/amministrazione") || (pathname === "/area-riservata" && areaDiGestione(profilo, search)));
  useTemaGestione(gestione);

  return (
    <div className={`cornice ${gestione ? "cornice-gestione" : "cornice-sostenitori"}`} data-sezione={gestione ? sezioneDi(pathname) : undefined}>
      {gestione ? <MenuGestione profilo={profilo} /> : <BarraSostenitori profilo={profilo} />}
      <div className="cornice-corpo">
        {gestione && puoGestire(profilo) && passiDi(pathname).length > 0 && <Binario attivi={passiDi(pathname)} />}
        <div className="cornice-pagina">{children}</div>
      </div>
    </div>
  );
}

function BarraSostenitori({ profilo }: { profilo: Profilo | null }) {
  const { t } = useTranslation();
  return (
    <header className="barra-sostenitori">
      <div>
        <Link to="/" aria-label={t("cornice.inizio")}>
          <Marchio />
        </Link>
        <nav aria-label={t("cornice.menu")}>
          {profilo && (
            <NavLink to="/vetrina">
              <IonIcon icon={heartOutline} aria-hidden="true" />
              <span>{t("cornice.vetrina")}</span>
            </NavLink>
          )}
          {profilo && (profilo.tipo === "ospite" || puoDonare(profilo)) && (
            <NavLink to="/carrello">
              <IonIcon icon={cartOutline} aria-hidden="true" />
              <span>{t("cornice.carrello")}</span>
            </NavLink>
          )}
          <NavLink to={profilo ? "/area-riservata" : "/accesso"} className="voce-forte">
            <IonIcon icon={personOutline} aria-hidden="true" />
            <span>{t(profilo ? "vetrina.areaRiservata" : "vetrina.accedi")}</span>
          </NavLink>
        </nav>
      </div>
    </header>
  );
}

// I sette passi sopra le pagine di lavoro: dicono in quale passo ci si trova e portano a quello che aspetta negli altri.
// Solo sugli schermi larghi e solo per l'amministratore, che è l'unico ad aprire "Oggi".
function Binario({ attivi }: { attivi: string[] }) {
  const { t } = useTranslation();
  return (
    <nav className="binario-pagina" aria-label={t("cornice.passi")}>
      <ol>
        {PASSI.map(({ passo, sezione }) => (
          <li key={passo} data-sezione={sezione}>
            <Link to={`/amministrazione/oggi?passo=${passo}`} aria-current={attivi.includes(passo) ? "step" : undefined}>
              {t(`oggi.passi.${passo}.titolo`)}
            </Link>
          </li>
        ))}
      </ol>
    </nav>
  );
}

// Si vede solo sugli schermi larghi: dal telefono le stesse voci sono nell'area riservata.
function MenuGestione({ profilo }: { profilo: Profilo }) {
  const { t } = useTranslation();
  return (
    <aside className="menu-gestione">
      <Link to={AREA_GESTIONE} aria-label={t("cornice.tuaArea")}>
        <Marchio />
      </Link>
      <nav aria-label={t("cornice.menuGestione")}>
        {menuPer(profilo).map((gruppo) => (
          <div key={gruppo.nome} data-sezione={gruppo.nome}>
            <p id={`menu-${gruppo.nome}`}>{t(`cornice.gruppi.${gruppo.nome}`)}</p>
            <ul aria-labelledby={`menu-${gruppo.nome}`}>
              {gruppo.voci.map((v) => (
                <li key={v.indirizzo}>
                  <NavLink to={v.indirizzo}>
                    <IonIcon icon={v.icona} aria-hidden="true" />
                    {t(v.titolo)}
                  </NavLink>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </nav>
      <p className="menu-persona">
        {puoDonare(profilo) && (
          <Link to="/area-riservata">
            <IonIcon icon={personOutline} aria-hidden="true" /> {t("cornice.areaSostenitore")}
          </Link>
        )}
        <Link to="/vetrina">
          <IonIcon icon={eyeOutline} aria-hidden="true" /> {t("cornice.guardaVetrina")}
        </Link>
      </p>
    </aside>
  );
}
