// L'importo di una voce fissa (SOS-03 AC-08): "quanti" serve solo a calcolarlo, quindi con un prezzo
// di listino è un suo multiplo. Senza listino l'importo è libero (FR-CAT-01).
export function erroreImporto(listinoCentesimi: number | null, importoCentesimi: number | undefined): string | null {
  if (importoCentesimi === undefined) return "Indica l'importo.";
  if (listinoCentesimi && importoCentesimi % listinoCentesimi !== 0) return "Il prezzo di questa voce è cambiato: aggiorna la pagina e riprova.";
  return null;
}

// Una voce del carrello o dei preferiti si indica con il codice della richiesta o con l'id della voce fissa.
export type Voce = { codice: string } | { categoriaId: string };

const CODICE = /^RIC-\d{4,10}$/;
const UUID = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;

export function leggiVoce(testo: string): Voce | null {
  if (CODICE.test(testo)) return { codice: testo };
  return UUID.test(testo) ? { categoriaId: testo } : null;
}
