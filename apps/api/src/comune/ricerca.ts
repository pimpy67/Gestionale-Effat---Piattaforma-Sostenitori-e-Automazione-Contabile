// Il testo cercato, parola per parola: "grace lira" trova Grace del villaggio Lira.
export function parole(testo: string): string[] {
  return testo.trim().split(/\s+/).filter(Boolean).slice(0, 5);
}
