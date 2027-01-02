import { IonIcon } from "@ionic/react";
import { cartOutline, eyeOutline, heartOutline, personOutline } from "ionicons/icons";
import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { Link, NavLink, useLocation } from "react-router-dom";
import { menuPer } from "../pagine/amministrazione/menu";
import { useSessione, type Profilo } from "../sessione/ContestoSessione";
import { AREA_GESTIONE, areaDiGestione, puoDonare } from "../sessione/PaginaAmministratore";
import { Marchio } from "./Marchio";

// Ciò che sta intorno a ogni pagina: la barra dei sostenitori in alto oppure, per chi gestisce, il menu a sinistra (cap. 10.1).
export function Cornice({ children }: { children: ReactNode }) {
  const { pathname, search } = useLocation();
  const { stato } = useSessione();
  const profilo = stato.fase === "autenticato" ? stato.profilo : null;
  const gestisce = profilo !== null && menuPer(profilo).length > 0;
  const gestione = gestisce && (pathname.startsWith("/amministrazione") || (pathname === "/area-riservata" && areaDiGestione(profilo, search)));

  return (
    <div className={`cornice ${gestione ? "cornice-gestione" : "cornice-sostenitori"}`}>
      {gestione ? <MenuGestione profilo={profilo} /> : <BarraSostenitori profilo={profilo} />}
      <div className="cornice-pagina">{children}</div>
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
          <div key={gruppo.nome}>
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
