// Le voci scelte viaggiano con il pagamento di Stripe e tornano con la conferma: finché non si paga il
// gestionale non registra nulla (SOS-04 AC-02). Solo identificativi e importi, mai nomi o codici fiscali.
export type VoceCarta = { tipo: "richiesta" | "categoria" | "annualita"; id: string; importo: number };
export type Metadati = Record<string, string>;

const ORIGINE = "gestionale-effata"; // lo stesso account Stripe serve anche il calendario solidale (FR-CAN-03)
const PER_CHIAVE = 8; // un valore di Stripe tiene 500 caratteri
const VOCE = /^([rca]):([0-9a-f-]{36}):([1-9]\d{0,8})$/;
const SIGLE = { richiesta: "r", categoria: "c", annualita: "a" } as const;
const TIPI = { r: "richiesta", c: "categoria", a: "annualita" } as const;

export function scriviMetadati(utenteId: string, voci: VoceCarta[]): Metadati {
  const metadati: Metadati = { origine: ORIGINE, utente: utenteId };
  for (let i = 0; i < voci.length; i += PER_CHIAVE) {
    metadati[`voci_${i / PER_CHIAVE}`] = voci.slice(i, i + PER_CHIAVE).map((v) => `${SIGLE[v.tipo]}:${v.id}:${v.importo}`).join(",");
  }
  return metadati;
}

// null se il pagamento non è del gestionale, o se non si capisce.
export function leggiMetadati(metadati: Metadati): { utenteId: string; voci: VoceCarta[] } | null {
  if (metadati.origine !== ORIGINE || !metadati.utente) return null;
  const voci: VoceCarta[] = [];
  for (let i = 0; metadati[`voci_${i}`]; i++) {
    for (const testo of metadati[`voci_${i}`]!.split(",")) {
      const letta = VOCE.exec(testo);
      if (!letta) return null;
      voci.push({ tipo: TIPI[letta[1] as keyof typeof TIPI], id: letta[2]!, importo: Number(letta[3]) });
    }
  }
  return voci.length ? { utenteId: metadati.utente, voci } : null;
}
