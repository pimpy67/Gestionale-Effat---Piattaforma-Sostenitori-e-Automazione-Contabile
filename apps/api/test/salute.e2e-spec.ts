import { INestApplication } from "@nestjs/common";
import { Test } from "@nestjs/testing";
import request from "supertest";
import { AppModule } from "../src/app.module";
import { configuraApp } from "../src/comune/configura-app";
import { PrismaService } from "../src/comune/database/prisma.service";
import { RepositoryStatoServer } from "../src/moduli/server/repository-stato-server";
import { aggiorna, CHIAVE_STATO } from "../src/moduli/server/stato-server";

// Richiede un PostgreSQL raggiungibile con DATABASE_URL (npm run db:avvia e db:migra).
describe("API (end-to-end)", () => {
  let app: INestApplication;

  beforeAll(async () => {
    const modulo = await Test.createTestingModule({ imports: [AppModule] }).compile();
    app = modulo.createNestApplication();
    configuraApp(app);
    await app.init();
  });

  afterAll(async () => {
    await app.close();
  });

  it("GET /api/v1/salute risponde ok con database e coda collegati", async () => {
    const risposta = await request(app.getHttpServer()).get("/api/v1/salute").expect(200);
    expect(risposta.body).toEqual({ stato: "ok", database: "ok", coda: "ok" });
  });

  it("GET /api/v1/salute/lavori segue le misure del worker (cap. 16)", async () => {
    const stato = app.get(RepositoryStatoServer);
    const misurato = (oreFa: number) => stato.salva(aggiorna(null, { disco: 10, memoria: 10 }, new Date(Date.now() - oreFa * 3_600_000)).stato);
    const lavori = () => request(app.getHttpServer()).get("/api/v1/salute/lavori");
    await lavori().expect(503);
    await misurato(1);
    expect((await lavori().expect(200)).body).toEqual({ stato: "ok" });
    await misurato(5);
    expect((await lavori().expect(503)).body.detail).toBe("I lavori in background sono fermi.");
    await request(app.getHttpServer()).get("/api/v1/salute").expect(200); // il sito funziona lo stesso
    await app.get(PrismaService).impostazione.deleteMany({ where: { chiave: CHIAVE_STATO } });
  });

  it("una route inesistente risponde in formato RFC 9457", async () => {
    const risposta = await request(app.getHttpServer()).get("/api/v1/inesistente").expect(404);
    expect(risposta.headers["content-type"]).toContain("application/problem+json");
    expect(risposta.body).toMatchObject({
      status: 404,
      title: "Risorsa non trovata",
      detail: "L'indirizzo richiesto non esiste.",
      instance: "/api/v1/inesistente",
    });
  });
});
