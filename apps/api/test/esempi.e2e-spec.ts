import { randomBytes } from "node:crypto";
import { existsSync, mkdtempSync, readdirSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { ConfigService } from "@nestjs/config";
import { PrismaClient } from "@prisma/client";
import { ArchivioFile } from "../src/comune/archivio/archivio-file";
import { oggiInItalia } from "../src/moduli/famiglie/dominio/uscita";
import { elimina, inserisci, PREFISSO } from "../src/esempi";
import { PASSI, RepositoryVista } from "../src/moduli/vista-insieme/dati/repository-vista";

// Gli esempi della prova interna (cap. 16): c'è un caso per ogni voce, e tolti gli esempi il database è quello di prima.
describe("esempi della prova interna", () => {
  const prisma = new PrismaClient();
  const cartella = mkdtempSync(path.join(tmpdir(), "esempi-"));
  const archivio = new ArchivioFile(new ConfigService({ CARTELLA_FILE: cartella }));
  const porta = (valore: string) => prisma.impostazione.update({ where: { chiave: "accessi.aperti" }, data: { valore } });
  const file = () => (existsSync(cartella) ? readdirSync(cartella, { recursive: true, withFileTypes: true }).filter((f) => f.isFile()).length : 0);
  async function conteggi() {
    const tabelle = await prisma.$queryRaw<{ t: string }[]>`SELECT table_name AS t FROM information_schema.tables WHERE table_schema = 'public' AND table_type = 'BASE TABLE' ORDER BY 1`;
    return Object.fromEntries(await Promise.all(tabelle.map(async ({ t }) => [t, Number((await prisma.$queryRawUnsafe<{ n: bigint }[]>(`SELECT count(*) AS n FROM "${t}"`))[0]!.n)])));
  }
  const vista = new RepositoryVista(prisma as never);
  const oggi = oggiInItalia(new Date());
  const filtri = { periodo: { dal: `${Number(oggi.slice(0, 4)) - 1}-01-01`, al: oggi }, adesso: new Date() };
  const numeri = async () => Object.fromEntries([...(await vista.numeri(filtri as never, false)).map((n) => [n.voce, n.numero]), ...(await vista.flusso(filtri as never)).flatMap((p) => p.voci.map((v) => [v.voce, v.numero]))]) as Record<string, number>;

  beforeAll(async () => {
    const capitolo_id = (await prisma.capitolo.upsert({ where: { nome: "Esempi" }, create: { nome: "Esempi" }, update: {} })).id;
    for (const [nome, tipo, costo, adozione] of [["Adozione scolastica", "richiesta_personale", 18000, true], ["Carrozzina", "richiesta_personale", 15000, false], ["Costruzione casa", "richiesta_personale", 150000, false], ["Un materasso", "voce_fissa", 1000, false], ["Una capretta", "voce_fissa", 4000, false]] as const)
      await prisma.categoria.upsert({ where: { nome }, create: { nome, tipo, adozione, capitolo_id, costo_listino_centesimi: costo }, update: {} });
  });
  afterEach(async () => void (await elimina(prisma, archivio)));
  afterAll(async () => {
    await porta("si");
    await prisma.$disconnect();
    rmSync(cartella, { recursive: true, force: true });
  });

  it("a porta aperta non inserisce niente", async () => {
    await porta("si");
    const prima = await conteggi();
    await expect(inserisci(prisma, archivio)).rejects.toThrow("solo a porta chiusa");
    expect(await conteggi()).toEqual(prima);
    expect(file()).toBe(0);
  });

  it("aggiunge almeno un caso a ogni voce del flusso e della vista d'insieme, e si tolgono senza lasciare niente", async () => {
    await porta("no");
    const [prima, vociPrima] = [await conteggi(), await numeri()];
    await inserisci(prisma, archivio);
    const voci = await numeri();
    const ferme = Object.keys(voci).filter((v) => voci[v]! <= vociPrima[v]!);
    // Il numero conta i tipi di aiuto o gli ospiti diventati sostenitori: qui basta che il caso ci sia.
    expect(ferme.filter((v) => !["ospiti_sostenitori"].includes(v) && !(v === "consegne_da_fare" && voci[v]! > 0))).toEqual([]);
    expect((await vista.flusso(filtri as never)).map((p) => p.passo)).toEqual([...PASSI]);
    expect(file()).toBeGreaterThan(10);
    await expect(inserisci(prisma, archivio)).rejects.toThrow("ci sono già");
    await elimina(prisma, archivio);
    expect(await conteggi()).toEqual(prima);
    expect(file()).toBe(0);
  });

  it("se a un esempio si collega una donazione vera non cancella niente", async () => {
    await porta("no");
    await inserisci(prisma, archivio);
    const richiesta = await prisma.richiesta.findFirstOrThrow({ where: { codice: "RIC-9001" }, include: { categoria: true } });
    const vero = await prisma.sostenitore.create({ data: { nome: "Vero", cognome: "Donatore", email: `vero.${randomBytes(4).toString("hex")}@example.org` } });
    const donazione = await prisma.donazione.create({ data: { sostenitore_id: vero.id, importo_centesimi: 18000, metodo: "carta", stato: "confermata", pagata_il: new Date(), quote: { create: { capitolo_id: richiesta.categoria.capitolo_id, richiesta_id: richiesta.id, importo_centesimi: 18000 } } } });
    const piene = await conteggi();
    await expect(elimina(prisma, archivio)).rejects.toThrow("non ho cancellato niente");
    expect(await conteggi()).toEqual(piene);
    await prisma.quotaDonazione.deleteMany({ where: { donazione_id: donazione.id } });
    await prisma.donazione.delete({ where: { id: donazione.id } });
    await prisma.sostenitore.delete({ where: { id: vero.id } });
  });

  it("le persone inventate non hanno una password e hanno solo indirizzi .invalid", async () => {
    await porta("no");
    await inserisci(prisma, archivio);
    const utenti = (await prisma.utente.findMany()).filter((u) => u.id.startsWith(PREFISSO));
    expect(utenti.length).toBeGreaterThan(5);
    for (const u of utenti) expect([u.hash_password, u.email.endsWith(".invalid")]).toEqual(["!non-impostata", true]);
  });
});
