import {
  barChartOutline, calendarOutline, cardOutline, checkboxOutline, constructOutline, cubeOutline, documentTextOutline, giftOutline, heartOutline,
  keyOutline, megaphoneOutline, paperPlaneOutline, peopleOutline, personCircleOutline, pricetagsOutline, searchOutline, settingsOutline, sunnyOutline,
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
// L'ordine segue il lavoro: prima che cosa c'è da fare, poi dalla famiglia alla consegna, infine numeri e strumenti.
const GRUPPI = [
  {
    nome: "panoramica",
    voci: [
      voce("oggi", "oggi.titolo", sunnyOutline),
      voce("cose-da-fare", "cose.titolo", checkboxOutline, "volontari"),
      voce("scadenze", "scadenze.titolo", calendarOutline),
      voce("ricerca", "ricerca.titolo", searchOutline),
    ],
  },
  {
    nome: "beneficiari",
    voci: [
      voce("famiglie", "famiglie.titolo", peopleOutline),
      voce("bambini", "bambini.titolo", personCircleOutline, "volontari"),
      voce("richieste", "richieste.titolo", documentTextOutline, "prepara_richieste"),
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
    nome: "consegne",
    voci: [
      voce("consegna", "consegne.titolo", cubeOutline, "carica_prove"),
      voce("interventi", "interventi.titolo", constructOutline, "carica_prove"),
      voce("notizie", "notizie.titolo", megaphoneOutline),
    ],
  },
  {
    nome: "strumenti",
    voci: [
      voce("vista-insieme", "vista.titolo", barChartOutline, "volontari"),
      voce("categorie", "categorie.titolo", pricetagsOutline, "prepara_richieste"),
      voce("bot", "bot.titolo", paperPlaneOutline),
      voce("utenti", "utenti.titolo", keyOutline),
      voce("impostazioni", "impostazioni.titolo", settingsOutline),
    ],
  },
] as const satisfies readonly { nome: string; voci: VoceMenu[] }[];

export type Sezione = (typeof GRUPPI)[number]["nome"];

// I sette passi del lavoro, nell'ordine dell'API. Ogni passo ha il colore della sezione in cui si svolge.
export const PASSI = [
  { passo: "preparare", sezione: "beneficiari", pagine: ["famiglie", "bambini", "richieste"] },
  { passo: "approvare", sezione: "beneficiari", pagine: ["richieste"] },
  { passo: "sostenere", sezione: "beneficiari", pagine: ["richieste"] },
  { passo: "incassare", sezione: "donazioni", pagine: ["donazioni"] },
  { passo: "realizzare", sezione: "consegne", pagine: ["consegna", "interventi"] },
  { passo: "raccontare", sezione: "consegne", pagine: ["interventi", "notizie"] },
  { passo: "rinnovare", sezione: "donazioni", pagine: ["adozioni", "padrini"] },
] as const satisfies readonly { passo: string; sezione: Sezione; pagine: readonly string[] }[];
export const sezioneDelPasso = (passo: string): Sezione => PASSI.find((p) => p.passo === passo)?.sezione ?? "panoramica";

const paginaDi = (pathname: string) => pathname.split("/")[2] ?? ""; // /amministrazione/richieste/1 → richieste
export const sezioneDi = (pathname: string): Sezione => GRUPPI.find((g) => g.voci.some((v) => v.indirizzo === `/amministrazione/${paginaDi(pathname)}`))?.nome ?? "panoramica";
export const passiDi = (pathname: string): string[] => PASSI.filter((p) => (p.pagine as readonly string[]).includes(paginaDi(pathname))).map((p) => p.passo);

// Solo le voci che la persona può aprire; il controllo vero lo fa sempre l'API (NFR-07).
export function menuPer(profilo: Profilo): { nome: Sezione; voci: VoceMenu[] }[] {
  const puo = (chi: VoceMenu["chi"]) =>
    chi === "amministratore" ? puoGestire(profilo) : chi === "volontari" ? puoGestire(profilo) || profilo.ruoli.includes("volontario") : puoGestire(profilo, chi);
  return GRUPPI.map(({ nome, voci }) => ({ nome, voci: voci.filter((v) => puo(v.chi)) })).filter((g) => g.voci.length > 0);
}
