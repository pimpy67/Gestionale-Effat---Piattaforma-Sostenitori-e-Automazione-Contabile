import { spawn } from "node:child_process";
import { mkdir, rm } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { Injectable } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";

const DA_TENERE = 30; // copie giornaliere (NFR-04)
const TEMPO_MASSIMO = 100 * 60_000; // meno del tempo che la coda concede al lavoro
const SENZA_ARCHIVIO = 10; // restic: la destinazione non contiene ancora un archivio
const VARIABILI = ["COPIE_DESTINAZIONE", "COPIE_PASSWORD", "CARTELLA_FILE", "DATABASE_URL"] as const;

export class CopiaNonRiuscita extends Error {}

export interface Istantanea {
  id: string;
  del: Date;
}

// Copie di sicurezza cifrate di database e file (NFR-04, cap. 16), con restic: ogni notte parte solo quello che è cambiato.
// Una sola istantanea contiene tutti e due, così il ripristino li trova allineati.
// Non dipende dal database né dalla coda: per ripristinare deve funzionare anche quando non ci sono.
@Injectable()
export class ArchivioCopie {
  // Percorso fisso: restic riconosce la copia precedente dai percorsi.
  private readonly lavoro = path.join(os.tmpdir(), "effata-copie");
  private readonly dump = path.join(this.lavoro, "database.dump");

  constructor(private readonly config: ConfigService) {}

  attivo(): boolean {
    return Boolean(this.config.get("COPIE_DESTINAZIONE"));
  }

  async copia(): Promise<void> {
    const { CARTELLA_FILE } = this.variabili();
    await this.conCartella(async () => {
      // Prima il database, poi i file: una foto arrivata nel mezzo è in più, mai in meno.
      await this.esegui("la copia del database", "pg_dump", ["-Fc", "--no-owner", "--no-privileges", "-f", this.dump]);
      await this.esegui("il controllo della copia del database", "pg_restore", ["--list", this.dump]);
      await this.prepara();
      await this.restic("l'invio della copia", "backup", "--quiet", "--host", "gestionale", this.dump, CARTELLA_FILE);
      await this.restic("la cancellazione delle copie vecchie", "forget", "--quiet", "--prune", "--host", "gestionale", "--group-by", "host", "--keep-daily", String(DA_TENERE));
      await this.restic("il controllo dell'archivio delle copie", "check", "--quiet");
    });
  }

  async elenca(): Promise<Istantanea[]> {
    const uscita = await this.restic("la lettura delle copie", "snapshots", "--json", "--host", "gestionale");
    return (JSON.parse(uscita) as { short_id: string; time: string }[]).map((s) => ({ id: s.short_id, del: new Date(s.time) }));
  }

  // Sostituisce il database con quello della copia e rimette i file. I file più recenti della copia restano dove sono.
  async ripristina(id: string): Promise<void> {
    if (!/^(latest|[0-9a-f]{8,64})$/.test(id)) throw new CopiaNonRiuscita("Copia non valida: indica il codice che vedi nell'elenco.");
    const { CARTELLA_FILE } = this.variabili();
    await this.conCartella(async () => {
      const sql = path.join(this.lavoro, "database.sql");
      await this.restic("la lettura del database dalla copia", "restore", id, "--quiet", "--host", "gestionale", "--target", "/", "--include", this.dump);
      await this.esegui("la lettura del database dalla copia", "pg_restore", ["--no-owner", "--no-privileges", "-f", sql, this.dump]);
      await this.restic("il ripristino dei file", "restore", id, "--quiet", "--host", "gestionale", "--target", "/", "--include", CARTELLA_FILE);
      // Tutto in una transazione: se qualcosa non va, il database resta com'era.
      // Lo schema nuovo torna come PostgreSQL lo crea in un database vuoto.
      const svuota = "DROP SCHEMA IF EXISTS pgboss CASCADE; DROP SCHEMA public CASCADE; CREATE SCHEMA public; GRANT USAGE ON SCHEMA public TO PUBLIC; COMMENT ON SCHEMA public IS 'standard public schema'";
      await this.esegui("il ripristino del database", "psql", ["-X", "-q", "-1", "-v", "ON_ERROR_STOP=1", "-o", os.devNull, "-c", svuota, "-f", sql]);
    });
  }

  private variabili(): Record<(typeof VARIABILI)[number], string> {
    const mancano = VARIABILI.filter((v) => !this.config.get(v));
    if (mancano.length) throw new CopiaNonRiuscita(`Configurazione incompleta: manca ${mancano.join(", ")}.`);
    return Object.fromEntries(VARIABILI.map((v) => [v, this.config.getOrThrow<string>(v)])) as Record<(typeof VARIABILI)[number], string>;
  }

  // La prima volta crea l'archivio. Una password sbagliata o la rete assente non ne creano mai uno nuovo.
  private async prepara(): Promise<void> {
    const codice = await this.avvia("restic", ["cat", "config", "--quiet"]).then((e) => e.codice);
    if (codice === SENZA_ARCHIVIO) await this.restic("la creazione dell'archivio delle copie", "init", "--quiet");
    else if (codice !== 0) throw new CopiaNonRiuscita("Operazione non riuscita: il collegamento all'archivio delle copie.");
    else await this.restic("lo sblocco dell'archivio delle copie", "unlock", "--quiet"); // solo i blocchi lasciati da un lavoro interrotto
  }

  private async conCartella(lavoro: () => Promise<void>): Promise<void> {
    await rm(this.lavoro, { recursive: true, force: true });
    await mkdir(this.lavoro, { recursive: true, mode: 0o700 });
    try {
      await lavoro();
    } finally {
      await rm(this.lavoro, { recursive: true, force: true }); // il database in chiaro non resta sul disco
    }
  }

  private restic = (passo: string, ...argomenti: string[]) => this.esegui(passo, "restic", argomenti);

  private async esegui(passo: string, programma: string, argomenti: string[]): Promise<string> {
    const { codice, uscita, errore } = await this.avvia(programma, argomenti);
    if (codice !== 0) throw new CopiaNonRiuscita(`Operazione non riuscita: ${passo}.`, { cause: `${programma}: ${codice}. ${errore.slice(-500)}` });
    return uscita;
  }

  // Password e chiavi passano dall'ambiente: negli argomenti le vedrebbe chiunque elenchi i processi.
  protected avvia(programma: string, argomenti: string[]): Promise<{ codice: number | null; uscita: string; errore: string }> {
    const v = this.variabili();
    const db = new URL(v.DATABASE_URL);
    const ambiente = {
      PATH: process.env.PATH,
      HOME: os.tmpdir(),
      PGHOST: db.hostname,
      PGPORT: db.port || "5432",
      PGUSER: decodeURIComponent(db.username),
      PGPASSWORD: decodeURIComponent(db.password),
      PGDATABASE: db.pathname.slice(1),
      RESTIC_REPOSITORY: v.COPIE_DESTINAZIONE,
      RESTIC_PASSWORD: v.COPIE_PASSWORD,
      AWS_ACCESS_KEY_ID: this.config.get<string>("COPIE_CHIAVE_ID") ?? "",
      AWS_SECRET_ACCESS_KEY: this.config.get<string>("COPIE_CHIAVE") ?? "",
    };
    return new Promise((fatto) => {
      const processo = spawn(programma, argomenti, { env: ambiente, stdio: ["ignore", "pipe", "pipe"], timeout: TEMPO_MASSIMO });
      let uscita = "";
      let errore = "";
      processo.stdout.on("data", (d) => (uscita += d));
      processo.stderr.on("data", (d) => (errore = (errore + d).slice(-2000)));
      processo.on("error", (e) => fatto({ codice: null, uscita, errore: e.message }));
      processo.on("close", (codice) => fatto({ codice, uscita, errore }));
    });
  }
}
