// Gli anni compiuti "oggi"; le date sono AAAA-MM-GG. Chi non è amministratore vede l'età, mai la data (Allegato B).
export function anniCompiuti(nascita: string, oggi: string): number {
  const anni = Number(oggi.slice(0, 4)) - Number(nascita.slice(0, 4));
  return oggi.slice(5) < nascita.slice(5) ? anni - 1 : anni;
}
