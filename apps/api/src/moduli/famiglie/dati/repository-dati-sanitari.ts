import { Injectable } from "@nestjs/common";
import { PrismaService } from "../../../comune/database/prisma.service";
import { registra } from "../../../comune/database/registro-modifiche";

const TABELLA = "dato_sanitario";

// Note sanitarie, in una tabella separata (FR-RUO-02). Nel registro va il bambino e l'id della nota,
// mai il testo: altrimenti il dato sanitario uscirebbe dalla sua tabella.
@Injectable()
export class RepositoryDatiSanitari {
  constructor(private readonly prisma: PrismaService) {}

  trovaBambino(codice: string) {
    return this.prisma.bambino.findUnique({
      where: { codice },
      select: { id: true, famiglia: { select: { moduli_consenso: true } } },
    });
  }

  elenco(bambinoId: string) {
    return this.prisma.datoSanitario.findMany({ where: { bambino_id: bambinoId }, orderBy: { creato_il: "desc" } });
  }

  // Le date senza i testi: quando il consenso manca il testo non esce nemmeno dal database.
  elencoSenzaTesto(bambinoId: string) {
    return this.prisma.datoSanitario.findMany({ where: { bambino_id: bambinoId }, select: { id: true, creato_il: true }, orderBy: { creato_il: "desc" } });
  }

  registraLettura(bambinoId: string, autoreId: string) {
    return registra(this.prisma, autoreId, TABELLA, bambinoId, "accesso", null, "note sanitarie lette");
  }

  aggiungi(bambinoId: string, testo: string, autoreId: string) {
    return this.prisma.$transaction(async (tx) => {
      const nota = await tx.datoSanitario.create({ data: { bambino_id: bambinoId, testo } });
      await registra(tx, autoreId, TABELLA, bambinoId, "creazione", null, nota.id);
      return nota;
    });
  }

  // false se la nota non c'è o è di un altro bambino.
  elimina(bambinoId: string, notaId: string, autoreId: string) {
    return this.prisma.$transaction(async (tx) => {
      const { count } = await tx.datoSanitario.deleteMany({ where: { id: notaId, bambino_id: bambinoId } });
      if (count === 0) return false;
      await registra(tx, autoreId, TABELLA, bambinoId, "eliminazione", notaId, null);
      return true;
    });
  }
}
