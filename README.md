# Gestionale Effatà

**Piattaforma per sostenitori, adozioni a distanza e rendicontazione di Effatà Italia ODV**

Progetto personale di Andrea Pavan per l'ITS (2° anno), sviluppato con la metodologia della traccia "ScuolaChill": prima il PRD, poi il codice.

> 📄 **[Leggi il PRD v3.13](docs/PRD.md)** · **[Allegati](docs/PRD_allegati.md)** · **Presentazione: [PowerPoint](docs/Presentazione_PRD_v2.1.pptx) · [PDF](docs/Presentazione_PRD_v2.1.pdf)** · **[Diagramma ER](docs/Diagramma_ER_PRD_v2.3.svg)**

## Stato del progetto

**Fase attuale: PRD validato (v3.0, oggi alla v3.19), sviluppo della fase 1 in corso.** Le milestone sono nel capitolo 17 del PRD. Il gestionale è online (versione 0.8.3) **a porta chiusa**: entrano solo gli amministratori e le persone invitate.

- **M1, accessi:** registrazione, accesso, verifica in due passaggi, ruoli e permessi, app web, pubblicazione sul server.
- **M2, beneficiari e richieste:** famiglie, bambini, consensi, categorie, richieste con approvazione, notizie, vetrina, carrello e preferiti.
- **M3, donazioni:** pronti pagamento con carta, bonifico con quietanza, credito solidale, adozioni con rinnovo, area e profilo del sostenitore, padrini storici inseriti a mano, avviso per le richieste salvate.
- **M4, rendicontazione e bot (in corso):** interventi con checklist e prove, visibili a chi ha donato. Pronte anche le consegne delle voci fisse e le “Cose da fare” dei volontari. Il bot di prova è collegato al gestionale online e la prima richiesta con foto è arrivata: manca il passaggio al bot in uso.
- **M5, vista d'insieme e impostazioni:** pronte la conferma a mano dei bonifici, la vista d'insieme con elenchi e file CSV, le Scadenze e la ricerca con la situazione completa di una persona, le impostazioni e l'email giornaliera delle bozze da approvare. L'estratto conto e il file per VERIF!CO sono un extra finale.
- **M6, collaudo e consegna (in corso):** app installabile, porta chiusa e copie di sicurezza notturne pronte. In corso la prova interna; restano le prove con i volontari e i sostenitori.

## Avviare il database in locale

Servono Docker Desktop e Node.js.

```bash
cp .env.example .env      # poi scegli una password tua: il file .env non va mai nella repository
npm install               # installa Prisma e gli strumenti del monorepo
npm run db:avvia          # avvia PostgreSQL 16 in Docker (docker-compose.yml)
npm run db:migra          # crea le 39 tabelle con vincoli, sequenze dei codici e viste
npm run db:seed           # inserisce i dati di fantasia (mai dati reali)
```

- Schema: [`apps/api/prisma/schema.prisma`](apps/api/prisma/schema.prisma).
- Migrazione iniziale, con i vincoli che Prisma non sa esprimere (uno e uno solo, adozione attiva unica, importi positivi, codici BAM/FAM/RIC, viste materializzate): [`apps/api/prisma/migrations`](apps/api/prisma/migrations).
- Per ripartire da zero: `npm run db:reset` (cancella i dati, riapplica la migrazione e il seed).

## Avviare l'API in locale

Con il database avviato:

```bash
npm run api:dev           # API NestJS con ricarica automatica su http://localhost:3000/api/v1
npm run api:test          # test unitari (Jest)
npm run api:test:e2e      # test end-to-end sull'API vera (serve il database)
```

- Controllo di salute: `GET http://localhost:3000/api/v1/salute`.
- Documentazione OpenAPI generata dal codice: `http://localhost:3000/api/v1/docs` (solo in sviluppo).
- Tutti gli errori in formato RFC 9457, con messaggi in italiano (PRD cap. 11.3).
- In `.env` servono anche `APP_URL`, `JWT_SEGRETO` e `TOTP_CHIAVE` (vedi `.env.example`): senza, l'API non parte.

- Per provare il bonifico serve `ASSOCIAZIONE_IBAN`: in `.env.example` c'è un IBAN inventato. Senza, il bonifico resta spento.

## Avviare l'app web in locale

Con l'API avviata, in un secondo terminale:

```bash
npm run web:dev           # app React e Ionic su http://localhost:5173
npm run web:test          # test (Vitest)
npm run web:build         # build di produzione
```

- L'app chiama l'API passando da `/api`: in sviluppo il collegamento lo fa Vite.
- I tipi delle chiamate sono generati dalla specifica OpenAPI. Dopo una modifica all'API: `npm run api:openapi`, poi `npm run postman:genera`.
- La collezione Postman è in `postman/`: si importa `gestionale-effata.postman_collection.json`. I test delle cartelle 1, 2 e 3 girano da soli a ogni push; `postman/dati-di-prova.cjs` crea gli accessi e lavora solo su un database vuoto.
- L'accessibilità delle pagine dei sostenitori e di quelle di gestione (NFR-10) si prova a ogni push con Playwright e axe-core. In locale: API e app compilate, `npx playwright install --only-shell chromium` da `apps/web` la prima volta, un database vuoto migrato in `DATABASE_URL`, poi `node postman/dati-di-prova.cjs dati.json` e `npm run web:accessibilita` con `DATI_DI_PROVA` uguale al percorso completo di quel file. Il file contiene accessi di prova: va cancellato dopo e mai messo nella repository.

## Accessi (PRD cap. 13.1)

| Route | Cosa fa |
| --- | --- |
| `POST /auth/registrazione` | Registrazione del simpatizzante; manda il link di conferma |
| `POST /auth/conferma-email` | Conferma l'email ed entra |
| `POST /auth/accesso` | Email e password; per amministratori e volontari segue il codice a tempo |
| `POST /auth/due-passaggi/attivazione`, `…/conferma`, `…/verifica` | Verifica in due passaggi (TOTP) |
| `POST /auth/rinnovo`, `POST /auth/uscita` | Rinnovo con il cookie protetto (token monouso, ruotato) e uscita |
| `POST /auth/password/recupero`, `…/reimpostazione` | Password dimenticata, con link monouso |
| `POST /auth/ospite`, `…/ospite/accesso` | Accesso ospite di 7 giorni, senza password |
| `GET` e `PATCH /me`, `PATCH /me/password`, `/me/due-passaggi` | Profilo, cambio password, verifica in due passaggi facoltativa |
| `GET` e `PATCH /utenti`, `POST /utenti/{id}/disattivazione` | Solo amministratore: ruoli, permessi dei volontari, disattivazione |

- Ogni route richiede il token di accesso, salvo quelle segnate come pubbliche.
- Le route `/bot/…` sono per il bot social (PRD cap. 11.5): chiedono il token del bot, che l'amministratore crea da "Bot social", e l'account Telegram del volontario nell'intestazione `X-Telegram-Id`.
- In sviluppo le email non escono dal computer: con `SMTP_HOST` si leggono in Mailpit (`http://localhost:8025`), senza compaiono nel log dell'API. Gli utenti del seed non hanno una password: per entrare si usa "Password dimenticata".
- CI con GitHub Actions ([`.github/workflows/ci.yml`](.github/workflows/ci.yml)): a ogni push su `main` e a ogni pull request, scansione dei segreti su tutta la storia (Gitleaks), controllo dei tipi, test unitari, migrazioni e test end-to-end su PostgreSQL 16, build. I falsi positivi controllati a mano sono in `.gitleaksignore`.
- Le email passano da una coda (pg-boss, nello stesso database). Sul server le consegna il worker; in sviluppo le consegna anche l'API, quindi il worker non serve. Per provarlo: `npm run start:worker:dev --workspace apps/api`.

## Copie di sicurezza (PRD NFR-04 e cap. 16)

- Ogni notte all'1:30 il worker copia database e file, li cifra e li manda fuori dal server con restic: 30 copie giornaliere. Se non riesce riprova dopo un'ora, poi scrive agli amministratori e a `EMAIL_SVILUPPATORE`. Senza `COPIE_DESTINAZIONE` le copie sono spente. Le variabili sono in `.env.example`; lo spazio su Backblaze va creato prima.
- **Il file `.env` del server non è nelle copie.** I suoi segreti, soprattutto `COPIE_PASSWORD` e `TOTP_CHIAVE`, vanno conservati nel gestore di password: senza, una copia non basta a ripartire.
- Copie disponibili: `versioni/<numero>/ripristina.sh elenco`. Ripristino: `versioni/<numero>/ripristina.sh latest`; su un server di prova si aggiunge `--prova`, così il worker resta spento e non scrive alle persone.
- Prova completa in Docker, anche a ogni push: `rilascio/prova-ripristino.sh IMMAGINE_API IMMAGINE_WEB`.

## Controllo del server (PRD cap. 15 e 16)

- UptimeRobot va puntato su due indirizzi: `/api/v1/salute` (sito, database e coda) e `/api/v1/salute/lavori` (worker: email, promemoria e copie). Il secondo risponde 503 se il worker è fermo da più di due ore e mezza.
- Ogni ora il worker misura disco e memoria; oltre l'80% per una settimana scrive agli amministratori e a `EMAIL_SVILUPPATORE`.

## Documentazione

| File | Contenuto |
| --- | --- |
| [`docs/PRD.md`](docs/PRD.md) | Product Requirements Document, con i capitoli nell'ordine del template del docente; lo storico breve è all'inizio del documento |
| [`docs/PRD_allegati.md`](docs/PRD_allegati.md) | Allegati al PRD: gestione delle modifiche, schede informative, rischi, domande di verifica, storico completo, domande all'associazione, fonti, brain dump, modulo di consenso |
| [`docs/Presentazione_PRD_v2.1.pptx`](docs/Presentazione_PRD_v2.1.pptx) | Slide della presentazione del PRD v2.1 in PowerPoint, con il testo da dire nelle note (prima parte: chi è Effatà, capitoli 1–10 e checklist del capitolo 19). GitHub non mostra l’anteprima: si scarica con “Download raw file” |
| [`docs/Presentazione_PRD_v2.1.pdf`](docs/Presentazione_PRD_v2.1.pdf) | Le stesse slide in PDF, visibili direttamente su GitHub |
| [`docs/Diagramma_ER_PRD_v2.3.svg`](docs/Diagramma_ER_PRD_v2.3.svg) | Diagramma ER completo delle 37 tabelle, generato dal codice mermaid del capitolo 12.2 del PRD v2.3: in caso di differenze vale il PRD |
| [`docs/DIARIO.md`](docs/DIARIO.md) | Diario delle sessioni di lavoro: decisioni prese, punti aperti, prossimi passi |
| [`docs/bot/TECHNICAL-INTEGRATION.md`](docs/bot/TECHNICAL-INTEGRATION.md) | Documentazione tecnica del bot social esistente (sistema separato), verificata sul codice |

## Gestione delle modifiche

Il PRD è il documento di riferimento. Ogni modifica:

1. aggiorna il PRD (e, se serve, gli allegati) e incrementa la versione nello storico;
2. aggiorna il diario;
3. viene registrata con un commit nel formato `update: descrizione (PRD vX.Y)`.

Il PRD, con i suoi allegati, è l'unico documento di progetto: contiene il cosa, il come e il quando, secondo il template del docente. Le versioni precedenti si ritrovano nella storia di git, con i tag `prd-vX.Y`. Dopo la validazione, il dettaglio tecnico vivrà nel codice (specifica OpenAPI, migrazioni del database, configurazioni di deployment, milestone e issue di GitHub), senza copie parallele in Markdown.

## Privacy

Questa repository **non contiene dati reali** di sostenitori, beneficiari o movimenti bancari, né segreti (token, password, chiavi). Gli esempi usano dati fittizi; le configurazioni usano solo file `.env.example` con i nomi delle variabili.

---

*Progetto didattico per Effatà Italia ODV.*
