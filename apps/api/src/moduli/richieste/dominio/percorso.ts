// A che punto è una richiesta, dalla bozza a ciò che vede chi ha donato (AMM-01, FR-DON-02, FR-INT-03, FR-ADO-04).
export const TAPPE = ["preparata", "approvata", "sostenuta", "confermata", "consegnata", "raccontata"] as const;
export type Tappa = (typeof TAPPE)[number];
export const STATI_TAPPA = ["fatta", "adesso", "dopo", "saltata"] as const;

export interface SituazioneRichiesta {
  stato: "bozza" | "aperta" | "sostenuta" | "chiusa";
  creata: Date;
  daCompletare: boolean; // rimandata al volontario o senza storia
  approvata: Date | null;
  sostenuta: Date | null;
  donazioni: { stato: "impegno" | "dichiarata" | "confermata"; confermata: Date | null }[]; // mai quelle annullate
  intervento: { id: string; rendicontato: Date | null; prove: number; fatte: number } | null;
  adozione: { bambino: string | null; inizio: Date; ultimaNotizia: Date | null } | null;
}

export interface TappaCalcolata {
  tappa: Tappa;
  stato: (typeof STATI_TAPPA)[number];
  il: Date | null;
}

// Le tappe non seguono sempre l'ordine: una consegna può arrivare prima della conferma del bonifico.
// "adesso" è ogni tappa che si può fare oggi, quindi possono essere due.
export function calcolaPercorso(r: SituazioneRichiesta): TappaCalcolata[] {
  const pagate = r.donazioni.filter((d) => d.stato !== "impegno");
  const sostenuta = r.stato === "sostenuta" || (r.stato === "chiusa" && r.sostenuta !== null);
  const tutteConfermate = pagate.length > 0 && pagate.every((d) => d.stato === "confermata");
  const ultimaConferma = tutteConfermate ? pagate.reduce<Date | null>((u, d) => (d.confermata && (!u || d.confermata > u) ? d.confermata : u), null) : null;
  const fatte: Record<Tappa, { fatta: boolean; il: Date | null; prima: boolean }> = {
    preparata: { fatta: r.stato !== "bozza" || !r.daCompletare, il: r.creata, prima: true },
    approvata: { fatta: r.approvata !== null, il: r.approvata, prima: !r.daCompletare },
    sostenuta: { fatta: sostenuta, il: r.sostenuta, prima: r.approvata !== null },
    confermata: { fatta: tutteConfermate, il: ultimaConferma, prima: sostenuta },
    // Con l'adozione non c'è una consegna: il sostegno parte subito (FR-ADO-06).
    consegnata: r.adozione ? { fatta: true, il: r.adozione.inizio, prima: true } : { fatta: !!r.intervento && r.intervento.rendicontato !== null, il: r.intervento?.rendicontato ?? null, prima: sostenuta },
    raccontata: r.adozione ? { fatta: r.adozione.ultimaNotizia !== null, il: r.adozione.ultimaNotizia, prima: true } : { fatta: !!r.intervento && r.intervento.rendicontato !== null, il: r.intervento?.rendicontato ?? null, prima: false },
  };
  return TAPPE.map((tappa) => {
    const { fatta, il, prima } = fatte[tappa];
    const ferma = r.stato === "chiusa" && !sostenuta; // chiusa senza sostegno: il resto non arriverà più
    return { tappa, stato: fatta ? "fatta" : ferma ? "saltata" : prima ? "adesso" : "dopo", il: fatta ? il : null };
  });
}
