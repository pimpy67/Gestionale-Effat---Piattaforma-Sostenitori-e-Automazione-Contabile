// CSV che Excel in italiano apre con un doppio clic: punto e virgola, virgola nei decimali, segno iniziale per gli accenti.
export const SEGNO_INIZIALE = "\uFEFF";
export const righeCsv = (righe: (string | null)[][]): string => righe.map((r) => `${r.map(campo).join(";")}\r\n`).join("");

// Un testo che comincia come una formula verrebbe eseguito da Excel: l'apostrofo lo fa restare testo.
function campo(valore: string | null): string {
  const testo = valore ?? "";
  const sicuro = /^[=+\-@\t\r]/.test(testo) ? `'${testo}` : testo;
  return /[";\r\n]/.test(sicuro) ? `"${sicuro.replace(/"/g, '""')}"` : sicuro;
}
