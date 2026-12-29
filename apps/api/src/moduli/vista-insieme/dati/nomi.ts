interface Persona {
  nome: string | null;
  cognome: string | null;
  ragione_sociale?: string | null;
  email: string | null;
}

export const nome = (p: Persona) => p.ragione_sociale || [p.nome, p.cognome].filter(Boolean).join(" ") || p.email || "—";
export const unisci = (...parti: (string | null | undefined | false)[]) => parti.filter(Boolean).join(" · ") || null;
