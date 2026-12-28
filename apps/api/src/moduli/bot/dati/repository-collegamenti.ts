import { Injectable } from "@nestjs/common";
import { PrismaService } from "../../../comune/database/prisma.service";
import { registra } from "../../../comune/database/registro-modifiche";
import { eCollisione } from "../../catalogo/dati/repository-categorie";

const CHIAVE_TOKEN = "bot.token";
const VOLONTARIO = { id: true, nome: true, cognome: true, stato: true, ruoli: { select: { ruolo: true } }, permessi: { select: { azione: true } } } as const;

// Il token del bot e gli account Telegram dei volontari (FR-BOT-02, cap. 13.1).
@Injectable()
export class RepositoryCollegamenti {
  constructor(private readonly prisma: PrismaService) {}

  // Del token si salva solo l'impronta: chi legge il database non può usarlo.
  async token(): Promise<{ impronta: string; creatoIl: Date } | null> {
    const riga = await this.prisma.impostazione.findUnique({ where: { chiave: CHIAVE_TOKEN } });
    return riga && typeof riga.valore === "string" ? { impronta: riga.valore, creatoIl: riga.aggiornato_il } : null;
  }

  async salvaToken(impronta: string, autoreId: string): Promise<void> {
    await this.prisma.$transaction(async (tx) => {
      const { id } = await tx.impostazione.upsert({ where: { chiave: CHIAVE_TOKEN }, create: { chiave: CHIAVE_TOKEN, valore: impronta }, update: { valore: impronta } });
      await registra(tx, autoreId, "impostazione", id, CHIAVE_TOKEN, null, "token del bot generato");
    });
  }

  // null se l'account non è collegato, è disattivato o non è più di un volontario: letto a ogni richiesta, quindi vale subito.
  async volontario(telegramId: string) {
    const utente = await this.prisma.utente.findUnique({ where: { telegram_id: telegramId }, select: VOLONTARIO });
    return utente?.stato === "attivo" && utente.ruoli.some((r) => r.ruolo === "volontario" || r.ruolo === "amministratore") ? utente : null;
  }

  // false se quell'account Telegram è già di un'altra persona.
  async collega(utenteId: string, telegramId: string): Promise<boolean> {
    try {
      await this.prisma.$transaction(async (tx) => {
        await tx.utente.update({ where: { id: utenteId }, data: { telegram_id: telegramId } });
        await registra(tx, utenteId, "utente", utenteId, "telegram_id", null, "collegato");
      });
      return true;
    } catch (errore) {
      if (eCollisione(errore)) return false;
      throw errore;
    }
  }

  // false se non c'era nessun account collegato.
  scollega(utenteId: string, autoreId: string): Promise<boolean> {
    return this.prisma.$transaction(async (tx) => {
      const { count } = await tx.utente.updateMany({ where: { id: utenteId, telegram_id: { not: null } }, data: { telegram_id: null } });
      if (count) await registra(tx, autoreId, "utente", utenteId, "telegram_id", "collegato", null);
      return count > 0;
    });
  }
}
