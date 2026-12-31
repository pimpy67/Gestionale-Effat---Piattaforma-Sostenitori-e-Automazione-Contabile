// Chi può vedere una foto (FR-FOTO-01, FR-CON-01, NFR-08). Regola pura: i dati arrivano già letti dal database.

export interface ChiGuarda {
  ruoli: string[];
  // Il volontario vede le foto pubbliche solo con il permesso di aggiornare le schede.
  aggiornaSchede: boolean;
  // Oppure con quello di preparare le richieste, per scegliere le foto della vetrina (AMM-01).
  preparaRichieste: boolean;
  // Il padrino ha un'adozione attiva per il bambino della foto, oppure chiusa dopo che la foto è arrivata (FR-ADO-03).
  padrinoDelBambino: boolean;
}

export interface FotoDaVedere {
  visibilita: "pubblica" | "riservata";
  nascosta: boolean;
  // È una foto caricata da chi guarda, dal bot o dal gestionale.
  sua: boolean;
}

export interface ConsensiFamiglia {
  padrino: boolean;
  pubblicazione: boolean;
}

// Senza consenso della famiglia nessuno vede la foto, nemmeno l'amministratore (FR-CON-01).
// Le foto nascoste le vede solo l'amministratore. Le riservate il padrino, l'amministratore e il volontario che le ha caricate.
export function puoVedere(chi: ChiGuarda, foto: FotoDaVedere, consensi: ConsensiFamiglia): boolean {
  const amministratore = chi.ruoli.includes("amministratore");
  const volontario = chi.ruoli.includes("volontario");
  const caricataDaLui = volontario && foto.sua;

  if (foto.nascosta && !amministratore) return false;

  if (foto.visibilita === "riservata") {
    return consensi.padrino && (amministratore || chi.padrinoDelBambino || caricataDaLui);
  }

  if (!consensi.pubblicazione) return false;
  if (volontario && !amministratore && !caricataDaLui && !chi.aggiornaSchede && !chi.preparaRichieste) return false;
  return true;
}

// Gli stessi livelli di puoVedere, in forma che il database può filtrare: così la paginazione resta giusta.
// "qualsiasi" vuol dire che anche le foto nascoste sono incluse (solo amministratore).
export interface LivelloVisibile {
  visibilita: FotoDaVedere["visibilita"];
  nascosta: boolean | "qualsiasi";
  soloSue: boolean; // solo le foto caricate da chi guarda
}

// Per gestire le foto l'amministratore le elenca tutte, anche senza consenso: vede che ci sono, non l'immagine.
export const TUTTI_I_LIVELLI: LivelloVisibile[] = [
  { visibilita: "pubblica", nascosta: "qualsiasi", soloSue: false },
  { visibilita: "riservata", nascosta: "qualsiasi", soloSue: false },
];

export function livelliVisibili(chi: ChiGuarda, consensi: ConsensiFamiglia): LivelloVisibile[] {
  const amministratore = chi.ruoli.includes("amministratore");
  const volontario = chi.ruoli.includes("volontario");
  const livelli: LivelloVisibile[] = [];
  const nascostaPer = (): boolean | "qualsiasi" => (amministratore ? "qualsiasi" : false);
  if (consensi.pubblicazione && (amministratore || !volontario || chi.aggiornaSchede || chi.preparaRichieste)) {
    livelli.push({ visibilita: "pubblica", nascosta: nascostaPer(), soloSue: false });
  } else if (consensi.pubblicazione) {
    livelli.push({ visibilita: "pubblica", nascosta: false, soloSue: true });
  }
  if (consensi.padrino && (amministratore || chi.padrinoDelBambino)) {
    livelli.push({ visibilita: "riservata", nascosta: nascostaPer(), soloSue: false });
  } else if (consensi.padrino && volontario) {
    livelli.push({ visibilita: "riservata", nascosta: false, soloSue: true });
  }
  return livelli;
}
