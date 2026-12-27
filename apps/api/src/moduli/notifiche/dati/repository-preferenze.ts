import { Injectable } from "@nestjs/common";
import type { TipoConsenso } from "@prisma/client";
import { PrismaService } from "../../../comune/database/prisma.service";

export interface Preferenze {
  novita: boolean;
  promemoria: boolean;
  newsletter: boolean;
}

// Finché una persona non sceglie: avvisi e promemoria riguardano chi sostiene già, quindi arrivano;
// la newsletter parte solo con il consenso dato (FR-REG-01).
const TIPI: Record<keyof Preferenze, { tipo: TipoConsenso; predefinita: boolean }> = {
  novita: { tipo: "comunicazioni_novita", predefinita: true },
  promemoria: { tipo: "promemoria", predefinita: true },
  newsletter: { tipo: "newsletter", predefinita: false },
};
const NOMI = Object.keys(TIPI) as (keyof Preferenze)[];

// Le comunicazioni a scelta (FR-COM-01): ogni scelta resta nella tabella dei consensi con la sua data.
// Conferme, ringraziamenti e comunicazioni obbligatorie non passano da qui: partono sempre.
@Injectable()
export class RepositoryPreferenze {
  constructor(private readonly prisma: PrismaService) {}

  async leggi(utenteId: string): Promise<Preferenze> {
    const righe = await this.prisma.consenso.findMany({ where: { utente_id: utenteId, tipo: { in: NOMI.map((n) => TIPI[n].tipo) } }, select: { tipo: true, revocato_il: true } });
    const scelta = (nome: keyof Preferenze) => {
      const sue = righe.filter((r) => r.tipo === TIPI[nome].tipo);
      return sue.length ? sue.some((r) => !r.revocato_il) : TIPI[nome].predefinita;
    };
    return { novita: scelta("novita"), promemoria: scelta("promemoria"), newsletter: scelta("newsletter") };
  }

  // Un sostenitore senza account (padrino storico) non ha ancora scelto: vale il valore predefinito.
  async accetta(utenteId: string | null, nome: keyof Preferenze): Promise<boolean> {
    return utenteId ? (await this.leggi(utenteId))[nome] : TIPI[nome].predefinita;
  }

  async salva(utenteId: string, scelte: Partial<Preferenze>, adesso: Date): Promise<void> {
    await this.prisma.$transaction(async (tx) => {
      await tx.$queryRaw`SELECT id FROM utente WHERE id = ${utenteId}::uuid FOR UPDATE`; // due scelte insieme si mettono in fila
      for (const nome of NOMI) {
        const vuole = scelte[nome];
        if (vuole === undefined) continue;
        const dove = { utente_id: utenteId, tipo: TIPI[nome].tipo };
        const attive = await tx.consenso.count({ where: { ...dove, revocato_il: null } });
        if (vuole && !attive) await tx.consenso.create({ data: { ...dove, dato_il: adesso } });
        if (!vuole && attive) await tx.consenso.updateMany({ where: { ...dove, revocato_il: null }, data: { revocato_il: adesso } });
        // Il no a una comunicazione che arrivava da sola: resta scritto come una revoca.
        if (!vuole && !attive && !(await tx.consenso.count({ where: dove }))) await tx.consenso.create({ data: { ...dove, dato_il: adesso, revocato_il: adesso } });
      }
    });
  }
}
