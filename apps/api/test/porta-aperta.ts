import { PrismaClient } from "@prisma/client";

// Il gestionale parte a porta chiusa (FR-REG-07): qui si apre, prima di ogni gruppo di test.
beforeAll(async () => {
  const prisma = new PrismaClient();
  const chiave = "accessi.aperti";
  await prisma.impostazione.upsert({ where: { chiave }, create: { chiave, valore: "si" }, update: { valore: "si" } });
  await prisma.$disconnect();
});
