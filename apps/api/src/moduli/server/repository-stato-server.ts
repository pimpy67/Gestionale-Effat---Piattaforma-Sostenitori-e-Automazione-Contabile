import { Injectable } from "@nestjs/common";
import { PrismaService } from "../../comune/database/prisma.service";
import { CHIAVE_STATO, type StatoServer } from "./stato-server";

@Injectable()
export class RepositoryStatoServer {
  constructor(private readonly prisma: PrismaService) {}

  async leggi(): Promise<StatoServer | null> {
    const riga = await this.prisma.impostazione.findUnique({ where: { chiave: CHIAVE_STATO } });
    return (riga?.valore as unknown as StatoServer) ?? null;
  }

  async salva(valore: StatoServer): Promise<void> {
    await this.prisma.impostazione.upsert({ where: { chiave: CHIAVE_STATO }, create: { chiave: CHIAVE_STATO, valore }, update: { valore } });
  }
}
