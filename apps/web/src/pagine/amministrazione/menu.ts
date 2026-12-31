import {
  calendarOutline, cardOutline, checkboxOutline, constructOutline, documentTextOutline, giftOutline, heartOutline, homeOutline,
  keyOutline, megaphoneOutline, paperPlaneOutline, peopleOutline, personCircleOutline, pricetagsOutline, searchOutline, settingsOutline,
} from "ionicons/icons";
import type { Profilo } from "../../sessione/ContestoSessione";
import { puoGestire } from "../../sessione/PaginaAmministratore";

export interface VoceMenu {
  indirizzo: string;
  titolo: string; // chiave delle traduzioni
  icona: string;
  chi: "amministratore" | "volontari" | "prepara_richieste" | "carica_prove"; // "volontari" = anche senza azioni abilitate
}

const voce = (pagina: string, titolo: string, icona: string, chi: VoceMenu["chi"] = "amministratore"): VoceMenu => ({ indirizzo: `/amministrazione/${pagina}`, titolo, icona, chi });

// Le pagine di gestione, in un posto solo: le usano la barra laterale (dal PC) e l'area riservata (dal telefono).
const GRUPPI = [
  {
    nome: "panoramica",
    voci: [
      voce("vista-insieme", "vista.titolo", homeOutline, "volontari"),
      voce("ricerca", "ricerca.titolo", searchOutline),
      voce("scadenze", "scadenze.titolo", calendarOutline),
      voce("cose-da-fare", "cose.titolo", checkboxOutline, "volontari"),
    ],
  },
  {
    nome: "beneficiari",
    voci: [
      voce("famiglie", "famiglie.titolo", peopleOutline),
      voce("bambini", "bambini.titolo", personCircleOutline, "volontari"),
      voce("richieste", "richieste.titolo", documentTextOutline, "prepara_richieste"),
      voce("interventi", "interventi.titolo", constructOutline, "carica_prove"),
    ],
  },
  {
    nome: "donazioni",
    voci: [
      voce("donazioni", "gestioneDonazioni.titolo", cardOutline),
      voce("adozioni", "adozioni.titolo", heartOutline),
      voce("padrini", "padrini.titolo", giftOutline),
    ],
  },
  {
    nome: "strumenti",
    voci: [
      voce("notizie", "notizie.titolo", megaphoneOutline),
      voce("categorie", "categorie.titolo", pricetagsOutline, "prepara_richieste"),
      voce("bot", "bot.titolo", paperPlaneOutline),
      voce("utenti", "utenti.titolo", keyOutline),
      voce("impostazioni", "impostazioni.titolo", settingsOutline),
    ],
  },
] as const satisfies readonly { nome: string; voci: VoceMenu[] }[];

// Solo le voci che la persona può aprire; il controllo vero lo fa sempre l'API (NFR-07).
export function menuPer(profilo: Profilo): { nome: string; voci: VoceMenu[] }[] {
  const puo = (chi: VoceMenu["chi"]) =>
    chi === "amministratore" ? puoGestire(profilo) : chi === "volontari" ? puoGestire(profilo) || profilo.ruoli.includes("volontario") : puoGestire(profilo, chi);
  return GRUPPI.map(({ nome, voci }) => ({ nome, voci: voci.filter((v) => puo(v.chi)) })).filter((g) => g.voci.length > 0);
}
