import type { DonazioneCompleta } from "../dati/repository-donazioni";

type Quota = DonazioneCompleta["quote"][number];

// Come si chiama una quota per chi ha donato: mai il cognome del bambino (FR-RUO-04).
export function nomeQuota(quota: Quota): string {
  if (quota.annualita_adozione) return `Adozione di ${quota.annualita_adozione.adozione.bambino.nome}, anno ${quota.annualita_adozione.anno}`;
  if (quota.richiesta) return quota.richiesta.bambino ? `${quota.richiesta.categoria.nome}: ${quota.richiesta.bambino.nome}` : `${quota.richiesta.categoria.nome}: ${quota.richiesta.titolo}`;
  return quota.categoria?.nome ?? quota.capitolo.nome;
}
