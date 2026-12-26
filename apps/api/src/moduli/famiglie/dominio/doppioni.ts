// Due bambini sono un possibile doppione se hanno stesso nome e stessa data di nascita (AMM-02 AC-03).
// Maiuscole, accenti e spazi in più non contano: "grace " e "Grace" sono lo stesso nome.
export function nomeConfrontabile(nome: string): string {
  return nome.normalize("NFD").replace(/\p{M}/gu, "").trim().replace(/\s+/g, " ").toLowerCase();
}

export interface PossibileDoppione {
  nome: string;
  cognome: string | null;
  codice: string | null;
  famiglia: { codice: string | null; genitore_tutore: string };
}

// I bambini passati sono già quelli nati lo stesso giorno.
export function possibiliDoppioni<T extends { nome: string }>(nome: string, natiLoStessoGiorno: T[]): T[] {
  const cercato = nomeConfrontabile(nome);
  return natiLoStessoGiorno.filter((b) => nomeConfrontabile(b.nome) === cercato);
}

// Dice quali bambini ci sono già, così l'amministratore può controllare prima di decidere.
export function messaggioDoppione(doppioni: PossibileDoppione[]): string {
  const elenco = doppioni.map((b) => {
    const nome = b.cognome ? `${b.nome} ${b.cognome}` : b.nome;
    return `${nome} (${b.codice ?? "da confermare"}), famiglia ${b.famiglia.codice ?? "senza codice"} di ${b.famiglia.genitore_tutore}`;
  });
  return `Possibile doppione: stesso nome e stessa data di nascita di ${elenco.join("; ")}.`;
}
