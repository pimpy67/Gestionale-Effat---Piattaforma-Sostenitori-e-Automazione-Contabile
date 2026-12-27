// Le adozioni nate prima del gestionale (AMM-09): anni sostenuti e anni da aprire.
export function erroreAnni(dal: number, ultimoPagato: number, annoCorrente: number): { campo: "dal" | "ultimoAnnoPagato"; messaggio: string } | null {
  if (dal > annoCorrente) return { campo: "dal", messaggio: "L'anno di inizio non può essere nel futuro." };
  if (ultimoPagato < dal) return { campo: "ultimoAnnoPagato", messaggio: "L'ultimo anno pagato non può venire prima dell'inizio." };
  if (ultimoPagato > annoCorrente + 1) return { campo: "ultimoAnnoPagato", messaggio: "Si paga al massimo per l'anno prossimo." };
  if (ultimoPagato < annoCorrente - 1) return { campo: "ultimoAnnoPagato", messaggio: "Non paga da più di un anno: l'adozione non è più attiva." };
  return null;
}

// L'ultimo anno pagato, più quello in corso se manca ancora: così compare fra i rinnovi da seguire.
export function annualitaIniziali(ultimoPagato: number, annoCorrente: number): { anno: number; stato: "pagata" | "in_attesa" }[] {
  const pagata = { anno: ultimoPagato, stato: "pagata" as const };
  return ultimoPagato < annoCorrente ? [pagata, { anno: annoCorrente, stato: "in_attesa" }] : [pagata];
}
