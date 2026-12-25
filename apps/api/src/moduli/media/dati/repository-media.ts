import { Injectable } from "@nestjs/common";
import { PrismaService } from "../../../comune/database/prisma.service";
import { comeModulo } from "../../famiglie/dati/repository-famiglie";
import { consensiEffettivi, moduloCorrente } from "../../famiglie/dominio/consensi";
import { ChiGuarda, ConsensiFamiglia, FotoDaVedere } from "../dominio/visibilita";

export interface FotoLetta {
  percorso: string;
  bambinoId: string;
  foto: FotoDaVedere;
  consensi: ConsensiFamiglia;
}

// Accesso ai dati delle foto (cap. 12.4 e 13): solo query e registro, nessuna regola di visibilità.
@Injectable()
export class RepositoryMedia {
  constructor(private readonly prisma: PrismaService) {}

  // I consensi sono quelli della famiglia del bambino, come risultano dal modulo più recente.
  async trovaFoto(id: string): Promise<FotoLetta | null> {
    const riga = await this.prisma.contenuto.findUnique({
      where: { id },
      include: { bambino: { include: { famiglia: { include: { moduli_consenso: true } } } } },
    });
    if (!riga?.percorso_file || !riga.bambino) return null;
    const consensi = consensiEffettivi(moduloCorrente(riga.bambino.famiglia.moduli_consenso.map(comeModulo)));
    return {
      percorso: riga.percorso_file,
      bambinoId: riga.bambino.id,
      foto: { visibilita: riga.visibilita, nascosta: riga.nascosto },
      consensi: { padrino: consensi.padrino, pubblicazione: consensi.pubblicazione },
    };
  }

  // Ruoli e permessi si leggono dal database a ogni richiesta, così una revoca vale subito.
  async caricaChi(utenteId: string, bambinoId: string): Promise<ChiGuarda> {
    const [ruoli, permesso, adozioni] = await Promise.all([
      this.prisma.ruoloUtente.findMany({ where: { utente_id: utenteId }, select: { ruolo: true } }),
      this.prisma.permessoVolontario.findUnique({
        where: { utente_id_azione: { utente_id: utenteId, azione: "aggiorna_schede" } },
      }),
      this.prisma.adozione.count({
        where: { bambino_id: bambinoId, stato: "attiva", sostenitore: { utente_id: utenteId } },
      }),
    ]);
    return {
      ruoli: ruoli.map((riga) => riga.ruolo),
      aggiornaSchede: permesso !== null,
      padrinoDelBambino: adozioni > 0,
    };
  }

  // Ogni link richiesto e ogni lettura del file finiscono nel registro (NFR-08: chi, quando, cosa).
  async registra(utenteId: string, fotoId: string, valore: string): Promise<void> {
    await this.prisma.registroModifiche.create({
      data: { utente_id: utenteId, tabella: "contenuto", record_id: fotoId, campo: "accesso", valore_nuovo: valore },
    });
  }
}
