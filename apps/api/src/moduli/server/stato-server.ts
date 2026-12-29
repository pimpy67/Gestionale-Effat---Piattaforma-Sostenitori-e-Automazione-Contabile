import { GIORNO, MINUTO } from "../../comune/orologio/orologio";

// Disco e memoria occupati, e da quando sono troppo pieni (cap. 15). È una riga interna della tabella impostazione.
export const CHIAVE_STATO = "sistema.server";
export const SOGLIA = 80; // per cento
const PAZIENZA = 7 * GIORNO; // un picco non conta: si avvisa dopo una settimana, e poi una volta a settimana
const SILENZIO = 150 * MINUTO; // il worker misura ogni ora: dopo due misure mancate è fermo

export const RISORSE = ["disco", "memoria"] as const;
export type Risorsa = (typeof RISORSE)[number];
export type Misura = Record<Risorsa, number>;
type Voce = { percento: number; pienoDal: string | null; avvisatoIl: string | null };
export type StatoServer = { misuratoIl: string } & Record<Risorsa, Voce>;

export function aggiorna(prima: StatoServer | null, misura: Misura, adesso: Date): { stato: StatoServer; daAvvisare: Risorsa[] } {
  const daAvvisare: Risorsa[] = [];
  const passata = (da: string) => adesso.getTime() - new Date(da).getTime() >= PAZIENZA;
  const voce = (risorsa: Risorsa): Voce => {
    const percento = misura[risorsa];
    if (percento <= SOGLIA) return { percento, pienoDal: null, avvisatoIl: null };
    const pienoDal = prima?.[risorsa].pienoDal ?? adesso.toISOString();
    const avvisatoIl = prima?.[risorsa].avvisatoIl ?? null;
    if (!passata(pienoDal) || (avvisatoIl && !passata(avvisatoIl))) return { percento, pienoDal, avvisatoIl };
    daAvvisare.push(risorsa);
    return { percento, pienoDal, avvisatoIl: adesso.toISOString() };
  };
  return { stato: { misuratoIl: adesso.toISOString(), disco: voce("disco"), memoria: voce("memoria") }, daAvvisare };
}

export const workerAttivo = (stato: StatoServer | null, adesso: Date) => stato !== null && adesso.getTime() - new Date(stato.misuratoIl).getTime() < SILENZIO;
