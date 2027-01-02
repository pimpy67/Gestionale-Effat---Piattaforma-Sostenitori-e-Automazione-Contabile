# Diario del progetto – Gestionale Effatà

Registro delle sessioni di lavoro sul PRD: decisioni prese, punti aperti, prossimi passi.
Il dettaglio di ogni decisione è nel PRD (`docs/PRD.md`), capitolo 5.7.

---

## 23/09/2026 – Impostazione del PRD e brain dump (v3.0 → v3.3)

**Fatto**
- Analisi della traccia "ScuolaChill" e del PRD Template del docente.
- PRD riorganizzato sullo schema del template (tre parti: il cosa, il come, tempi e valutazione), con doppi titoli e domande del template adattate a Effatà.
- Brain dump iniziale inserito nell'Allegato finale e riordinato per temi (BD.3–BD.5).
- Schede sostenitore, beneficiario e intervento (cap. 5.8).
- Scoperte su VERIF!CO: tracciato master di importazione, IBAN_MITTENTE per abbinare i bonifici, ID_PROGETTO per imputare ai progetti.

## 24/09/2026 – Prime decisioni e blocchi 1–3 della fase 1 (v3.4 → v3.8)

**Numeri e situazione attuale**
- 700–800 sostenitori, circa 1.200 bambini adottati.
- AS-IS: Silvia invia il materiale via WhatsApp → Andrea lo passa al bot Telegram; estratti conto inseriti a mano in VERIF!CO; sostenitori in un gruppo WhatsApp.

**Ruoli e permessi**
- Amministratore (unico con accesso ai dati sensibili), volontario (azioni abilitate dall'amministratore), socio (area dedicata), sostenitore. Referente in Uganda: futuro.

**Adozioni, interventi, visibilità**
- Famiglia con 1..N bambini; un bambino ha un solo sostenitore attivo, con riaffido e storico (FR-ADO-01/02/03).
- Interventi con 1..N finanziatori (FR-INT-01); listino con costo congelato, imputazione dalla causale, Cassa sostegno Effatà, checklist di rendicontazione (FR-INT-02…06).
- Ogni sostenitore vede solo ciò che ha donato; le foto di gruppo sono accettate (FR-VIS-01).

**Accesso e sicurezza**
- Registrazione libera con conferma dell'email; collegamento ai dati storici solo con prova di identità (FR-REG-01/02/03).
- Scadenza per inattività, archiviazione e ripristino configurabili (FR-ACC-01/02/03).
- Password protetta, verifica in due passaggi obbligatoria per amministratori e volontari; conferma delle modifiche a email, IBAN e codice fiscale (FR-SEC-01/02).
- Ricevute fiscali prodotte da VERIF!CO; nell'area riservata riepilogo annuale e "Richiedi copia" (FR-RIC-01).

**Perimetro (confermato nella struttura, in approfondimento)**
- Fase 1: dashboard con ruoli, permessi e vista d'insieme; famiglie, bambini e interventi; rendicontazione; registrazione, area riservata, causale standard e carrello con bonifico; import CSV banca ed export VERIF!CO.
- Fase 2: bot integrato tramite API, pagamento con carta, area soci, scadenza accessi con avvisi, recupero sostenitori storici.
- Futuro: chat, WhatsApp, app sugli store, accesso dall'Uganda, inglese, OCR sui PDF.

**Tecnologia (orientamento, da confermare dopo i requisiti)**
- Ionic + React come PWA; Node.js con NestJS in TypeScript; testi in file di traduzione separati.

**Bot esistente**
- Documentato e verificato sul codice (`docs/bot/TECHNICAL-INTEGRATION.md`).
- Due sistemi indipendenti: il gestionale è proprietario dei dati, il bot dei contenuti social; dialogo solo tramite API con token (cap. 11.5).
- Sicurezza: API del bot protette con token dal 24/09/2026; token esposto in chat → da sostituire.

**Aperto**
- Blocco 4 della fase 1: estratto conto → VERIF!CO. Serve un export UniCredit anonimizzato e la versione di VERIF!CO.
- Domande all'associazione (PRD, Appendice B).
- Calendario ITS (stage, esami) prima di fissare le date delle milestone.

**Prossimi passi**
- Blocco 4, poi passaggio rapido su fase 2 e futuro.
- Dal 1° ottobre: seconda parte del PRD (scelte tecnologiche, architettura, API, dati, sicurezza).
- Consegna del PRD ripulito: venerdì 9 ottobre 2026.

## 24/09/2026 (sera) – Repository pulita e PRD v1.0

**Fatto**
- Repository ripulita: rimossi PRD vecchi, piano di sviluppo e documenti tecnici superati; restano README, `.gitignore`, `docs/PRD.md`, `docs/DIARIO.md`, `docs/bot/TECHNICAL-INTEGRATION.md`. Repository privata.
- Regole del documento: un solo documento (cosa, come, quando nel PRD); il codice segue il PRD; versioni solo quando cambiano le decisioni (1.x per sessione, 2.0 alla consegna, 3.0 alla validazione).
- Nome del prodotto: "Gestionale Effatà – Piattaforma Sostenitori e Automazione Contabile".
- **PRD v1.0** (tag `prd-v1.0`): prima versione condivisa con il docente, capitolo 1 in forma definitiva.

**Decisioni**
- Flusso rovesciato: prima la registrazione, poi l'adozione o la donazione.
- Simpatizzante (chi si registra) → sostenitore (dopo la prima donazione); spazio informativo in fase 2, con collegamenti al sito.
- Donante e avente diritto alla detrazione; causale standard con "erogazione liberale" e codice fiscale.
- Quietanza caricata dal sostenitore → lettera di ringraziamento; conferma all'import trimestrale dell'estratto conto.
- Canali: solo UniCredit e campagne esterne (GoFundMe) imputate alla raccolta fondi.
- VERIF!CO resta il riferimento per contabilità, ricevute e newsletter (invio tramite relay Brevo); le anagrafiche complete vanno dal gestionale a VERIF!CO.
- Sanatoria dei dati pregressi in fase 2. OCR degli estratti conto non previsto (CSV/Excel).

**Prossimi passi**
- Invitare il docente sulla repository e inviare l'email con il link.
- Capitolo 2 (Stakeholder) in forma definitiva, poi i capitoli successivi uno alla volta.
- Blocco 4: copia anonimizzata di `ListaMovimenti.xlsx`; risposte all'Appendice B.

## 29/09/2026 – Capitoli 2 e 3 definitivi, CLAUDE.md aggiunto (v1.1)

**Fatto**
- Capitoli 2 e 3 ripuliti e portati a forma definitiva (senza impalcature e note di revisione).
  - Cap. 2 (Stakeholder): Presidente e amministratore (i due soci fondatori), circa 12 volontari, soci solo i fondatori con intenzione di aprire adesione a pagamento.
  - Cap. 3 (Contesto): tabella con 2 amministratori, ~12 volontari, soci fondatori; quattro archetipi; flusso AS-IS e TO-BE in sette passi.
- Spostamento della descrizione del bot esistente in capitolo 10.1 (architettura).
- Aggiornamento di FR-VER-01 (VERIF!CO Maxi, solo entrate positive).
- Aggiunta di NFR-16 (passaggio di consegne) e rischio "dipendenza da una sola persona" in cap. 19.
- Appendice B: due risposte registrate (versione di VERIF!CO, soci e volontari) e domanda sulle commissioni delle campagne.
- **CLAUDE.md** aggiunto alla radice: regole per Claude Code (no codice prima della validazione PRD, il codice segue il PRD, no modifiche al PRD senza conferma, regole di versioning).
- **PRD v1.1** (tag `prd-v1.1`): capitoli 2 e 3 definitivi.

**Allineamento**
- Repository locale e remoto sincronizzati.
- Descrizione breve per cap. 4 scritta ("in un minuto al presidente").

**Prossimi passi**
- Giovedì: cap. 4 (Panoramica e user flow).
- Venerdì: cap. 5 (User story).
- Consegna del PRD ripulito: venerdì 9 ottobre 2026.

## 01/10/2026 – Revisione delle user story e PRD v1.3

**Fatto**
- Revisione, una alla volta, di tutte le 23 user story (AMM-01…08, VOL-01…03, SOS-01…09, SOC-01…03) con i loro acceptance criteria.
- Prime quattro interviste per i requisiti impliciti (membri dell'associazione): previsionale e andamento, attendibilità dei dati, tempestività, filtri, report e scadenze.
- **PRD v1.3** (tag `prd-v1.3`): capitolo 5 in forma definitiva; NFR-17/18/19 e requisiti impliciti nel capitolo 6; capitolo 1 aggiornato.

**Decisioni**
- Contabilità ufficiale, uscite e fornitori restano in VERIF!CO; certificazioni per la detrazione inviate da VERIF!CO una volta l'anno (fine febbraio–inizio marzo).
- Estratto conto mensile; anagrafiche nuove o modificate verso VERIF!CO già in fase 1; chiusura annuale con scadenza 15 febbraio (FR-VER-03).
- Consenso della famiglia: modulo unico "tutto o niente", una sola casella "modulo caricato"; senza modulo = nessun consenso (FR-CON-01).
- Vetrina riservata agli utenti registrati; credito solidale stessa tipologia e importo, scade dopo 1 mese e va alla casa famiglia Effatà (progetto distinto dalla Cassa sostegno).
- Niente TRN/CRO, suggerito il bonifico istantaneo; proposta di imputazione con l'AI in fase 2.
- Obiettivi annuali per capitolo e andamento mensile in fase 1 (FR-DASH-02); ricerca, filtri, report e scadenze (FR-REP-01/02).

**Aperto**
- Domande nuove in Appendice B (ruoli degli intervistati, modulo di consenso e referente privacy, calendario solidale, previsionale e anagrafiche in VERIF!CO, ID_PROGETTO della casa famiglia, quota associativa).
- Intervista a un sostenitore.

**Prossimi passi**
- Capitolo 4.2: user flow e scenari delle storie ★.
- Capitoli 6–7, poi la seconda parte (8–16) e la terza (17–19). Consegna v2.0: 9 ottobre 2026.

## 01/10/2026 (pomeriggio) – Bot, recupero dei dati e PRD v1.4

**Fatto**
- Letti i codici del bot social (`pimpy67/social_effata`) e del calendario solidale (`pimpy67/calendario-solidale-uganda`).
- Revisione del collegamento bot–gestionale in 10 punti.
- **PRD v1.4** (tag `prd-v1.4`): user flow di AMM-01; nuove storie AMM-09 e VOL-04; decisioni FR-BOT-01…08, FR-COD-01, FR-FOTO-01, FR-COM-02, FR-INT-08, FR-CAN-03, FR-STO-01 in fase 1.

**Decisioni**
- Tutte le donazioni passano dal gestionale; Silvia segnala i bisogni, manda le prove e indirizza i padrini alla vetrina.
- Il bot diventa la porta d'ingresso già in fase 1: un solo caricamento pubblica sui social e alimenta il gestionale tramite API (mai database condiviso). Prima il tipo (richiesta di aiuto, aiuto consegnato, solo social), poi la categoria. Volontari riconosciuti dall'account Telegram collegato con un codice usa e getta.
- Foto: si caricano tutte, poi si scelgono e si ordinano quelle per i social (foglio provini); testi agganciati con didascalia o "Rispondi"; due livelli, pubbliche e riservate al padrino.
- Vetrina: richieste personali (adozioni, operazione, carrozzina, casa, terreni) e voci fisse (materassi, scarpe, animali, opere e sostegno della casa famiglia); consegne delle voci fisse assegnate a chi ha donato prima.
- Non esiste un archivio dei bambini: codici BAM/FAM/RIC generati dal gestionale; padrini importati da VERIF!CO in fase 1, bambini censiti poco alla volta, abbinamenti confermati da Silvia; avvio graduale con un primo villaggio.
- Calendario solidale: resta un sito a sé, card in vetrina, donazioni importate in automatico.

**Aperto**
- Satispay; formato dell'esportazione da VERIF!CO; chat autorizzata attuale del bot (gruppo o privata).
- Sicurezza del calendario: password dell'amministratore impostata sul server, posizione del database e backup.

**Prossimi passi**
- Capitolo 4.2: user flow di AMM-04, AMM-06, VOL-01…03, SOS-03, SOS-04, SOS-07.
- Capitoli 6–7, poi la seconda parte. Consegna v2.0: 9 ottobre 2026.

## 01/10/2026 (sera) – Flussi dell'amministratore, VERIF!CO e Stripe

**Fatto**
- User flow approvati in chat (entreranno nella v1.5): AMM-04 (estratto conto), AMM-06 (caricamento VERIF!CO), VOL-01 (prove di realizzazione).
- Analisi delle esportazioni VERIF!CO (movimenti 2024–2026, anagrafiche) e del modello di importazione Stripe: solo struttura e totali, nessun dato personale nel PRD né nella repository.

**Decisioni**
- Destinazione contabile: ogni categoria del gestionale è collegata a un conto 215.020.xx, trasportato con il campo Progetti di VERIF!CO; carrozzina in Cure ospedaliere.
- Importazione iniziale da VERIF!CO dal 2025; padrino storico = versamenti da 180 € o multipli sul conto adozioni; nomi dei bambini nelle note come indizio.
- Soci: i 10 associati registrati; esiste il tesoriere. Indirizzo non più obbligatorio.
- Caricamento in VERIF!CO: prima le anagrafiche (codice fiscale ed email uguale a quella del pagamento), poi i movimenti; pagamenti Stripe su un conto finanziario STRIPE, bonifici Stripe come giroconto. Satispay passa da Stripe.
- Bot: ricerca del bambino filtrata per tipo di invio; il gestionale web resta il centro di controllo.
- Voci fisse senza conteggio delle unità: a ogni consegna si rendicontano tutte le donazioni di quella categoria in attesa.
- Adozione (rapporto) distinta dall'anno scolastico (intervento annuale con prova di fine anno).

**Aperto**
- Commercialista: calendario solidale come erogazione liberale o raccolta fondi; schema Stripe; anno di competenza delle donazioni di dicembre.
- Assistenza VERIF!CO: destinazione dei movimenti importati, annullamento di un'importazione.

**Prossimi passi**
- User flow di VOL-02, VOL-03, SOS-03, SOS-04, SOS-07 → PRD v1.5.

## 02/10/2026 – User flow completi e PRD v1.5

**Fatto**
- Chiusi gli user flow delle nove storie principali (AMM-01, AMM-04, AMM-06, VOL-01, VOL-02, VOL-03, SOS-03, SOS-04, SOS-07): capitolo 4.2 definitivo.
- **PRD v1.5** (tag `prd-v1.5`): aggiornate undici storie; nuove decisioni FR-REG-05 (accesso ospite) e FR-ADO-06 (anno scolastico); riscritte FR-INT-02, FR-INT-08, FR-VER-01/02/03, FR-BOT-04/05, FR-STO-01; numeri dell'associazione da VERIF!CO (solo totali).

**Decisioni**
- Accesso ospite di 7 giorni a tutta la vetrina con la sola email, tramite il link promozionale di Silvia: solo foto pubbliche, niente download, registrazione per donare.
- Dati per fasi: email all'ospite; nome, cognome, email e password alla registrazione; codice fiscale facoltativo alla prima donazione (senza, niente certificazione). Indirizzo non più richiesto.
- Voci fisse: nessun conteggio delle unità; ogni consegna rendiconta tutte le donazioni in attesa. "Quanti" in vetrina serve solo a calcolare l'importo.
- Adozione (rapporto) distinta dall'anno scolastico (intervento), che si chiude con la prova di fine anno: pagella, lavori o quaderni.
- Bot: ricerca del beneficiario filtrata per tipo di invio; domanda sulle informazioni sanitarie; nessuna foto scelta = nessun post.
- "Cose da fare" nel gestionale web; la presa in carico scade dopo 30 giorni.
- VERIF!CO: anagrafiche prima dei movimenti; tracciato Stripe collegato tramite l'email; destinazione contabile con i Progetti; versamenti Stripe come giroconto dal conto STRIPE.
- Padrini storici importati dal 2025, riconosciuti dai versamenti di 180 € o multipli; i nomi nelle note sono indizi.
- Soci: 10 associati, compreso il tesoriere. Satispay passa da Stripe.

**Aperto**
- Commercialista: calendario come erogazione liberale o raccolta fondi; schema di registrazione di Stripe.
- Assistenza VERIF!CO: il campo Progetti porta al conto giusto? Si può annullare un'importazione?
- Stripe 2026: verificare i pagamenti che non tornano con i versamenti.

**Prossimi passi**
- Sabato 3: capitoli 6 e 7. Consegna v2.0: 9 ottobre 2026.

## 02/10/2026 (sera) – Capitoli 6–9 e PRD v1.6

**Fatto**
- **PRD v1.6** (tag `prd-v1.6`): capitoli 6, 7, 8 e 9 in forma definitiva. Prima parte (cap. 1–7) chiusa.

**Decisioni**
- Disponibilità 99% al mese; backup notturno con copia esterna cifrata; conservazione 10 anni, poi anonimizzazione; email degli ospiti cancellata dopo 6 mesi.
- Accessibilità verificata con tre sostenitori sopra i 60 anni, scelti con l'associazione durante il collaudo.
- Budget per i costi nuovi entro 30 € al mese; gestionale su un sottodominio di effataitalia.it.
- Picco: 50 utenti nello stesso minuto dopo la newsletter (prova con 100); circa 5 GB di dati all'anno.
- Tecnologie: NestJS, Prisma, Ionic + React PWA, PostgreSQL 16, VPS Hostinger KVM 1 a Parigi con Docker Compose e Nginx, Brevo, Stripe, pdfmake; Claude solo nel bot (Sonnet 5.5 per i testi, Haiku 4.5 per nomi e checklist).

**Aperto**
- Sicurezza del server: firewall senza regole, accesso root con password.
- Intervista a un sostenitore (cap. 6.2).

**Prossimi passi**
- Sabato 3: capitoli 10 e 11. Consegna v2.0: 9 ottobre 2026.

## 03/10/2026 – Architettura, API e PRD v1.7

**Fatto**
- **PRD v1.7** (tag `prd-v1.7`): capitoli 10 (architettura) e 11 (API) in forma definitiva.

**Decisioni**
- Un'unica app web per tutti i ruoli; pagine dell'amministratore pensate per il PC.
- Worker in un processo separato per foto, PDF, email e importazioni; coda dei lavori in PostgreSQL (pg-boss), senza Redis.
- Reverse proxy: il Traefik già usato dal bot, non un secondo Nginx.
- API in italiano, prefisso /api/v1; PATCH, azioni con endpoint propri, nessuna cancellazione di persone, bambini e donazioni.
- Errori secondo RFC 9457; paginazione con pagina e dimensione (20, massimo 100); chiavi contro gli invii ripetuti.
- Documentazione OpenAPI generata dal codice, visibile solo agli amministratori in produzione; Postman con un test per ogni AC negativo.

**Prossimi passi**
- Lunedì 5: capitoli 12 e 13. Consegna v2.0: 9 ottobre 2026.

## 03/10/2026 (pomeriggio) – Dati, sicurezza e PRD v1.8

**Fatto**
- **PRD v1.8** (tag `prd-v1.8`): capitoli 12 (persistenza e modello dei dati) e 13 (sicurezza e integrazione) in forma definitiva.

**Decisioni**
- Circa 30 tabelle in quattro gruppi; tre diagrammi ER; UUID v7 interni, codici BAM/FAM/RIC immutabili; importi in centesimi; dati sanitari in tabella separata.
- Carrello salvato sul server, per l'ospite che si registra e per chi cambia dispositivo.
- Pagamenti simultanei sulla stessa richiesta: blocco della riga nella transazione, il secondo diventa credito solidale.
- Sessioni: 30 giorni per sostenitori e ospiti, 12 ore per amministratori e volontari; token di accesso di 15 minuti.
- Telefono perso: si scollega l'account Telegram dal profilo.
- Il modulo di consenso dovrà citare l'elaborazione delle foto con un servizio di AI: domanda al referente privacy.

**Prossimi passi**
- Capitoli 14, 15 e 16. Consegna v2.0: 9 ottobre 2026.

## 03/10/2026 (pomeriggio) – Qualità, costi, deployment e PRD v1.9

**Fatto**
- **PRD v1.9** (tag `prd-v1.9`): capitoli 14, 15 e 16 in forma definitiva. Seconda parte (cap. 8–16) completa.

**Decisioni**
- Codice nello stesso repository del PRD, come monorepo (apps/api, apps/web, packages/condivisi).
- Moduli per funzionalità, con i quattro livelli dentro ogni modulo; IoC con il container di NestJS.
- Test: unitari, integrazione con PostgreSQL vero, autorizzazioni, Postman, end-to-end, accessibilità, carico; copertura minima dell'80% sul livello applicativo.
- Nessun ambiente di staging: collaudo in produzione con accesso limitato e Stripe in modalità test, prima dell'apertura ai sostenitori.
- Costi nuovi stimati fra 0 e 8 € al mese; scalabilità verticale (KVM 2) oltre l'80% di disco o memoria.
- Rilascio solo con un tag di versione; backup prima delle migrazioni; ritorno automatico alla versione precedente se il controllo di salute fallisce.

**Prossimi passi**
- Capitoli 17, 18 e 19. Consegna v2.0: 9 ottobre 2026.

## 03/10/2026 (pomeriggio) – Roadmap, valutazione, rischi e PRD v1.10

**Fatto**
- **PRD v1.10** (tag `prd-v1.10`): capitoli 17, 18 e 19 in forma definitiva.

**Decisioni**
- Consegna del PRD il 9 ottobre, correzioni e validazione entro il 23 ottobre; lo sviluppo parte dopo la validazione.
- Gestionale online entro il 30 aprile 2027, in otto milestone (M1 fondamenta 15/11 … M7 collaudo 18/04, M8 apertura 30/04), con 12–15 ore di lavoro a settimana.
- Se il ritardo supera il margine si tagliano, nell'ordine: riepilogo mensile su Instagram, nome del padrino nei post, PDF annuale, import automatico del calendario, accesso ospite.
- Dieci obiettivi misurabili; le ore di inserimento in VERIF!CO di oggi si cronometrano con l'amministratore prima del collaudo.
- Rischi numerati RIS-01…21.

**Prossimi passi**
- Capitoli 20 e 21, appendici, cancellazione dei riquadri di guida; poi rilettura e v2.0. Consegna: 9 ottobre 2026.

## 03/10/2026 (pomeriggio) – PRD diviso in due file, v1.11

**Fatto**
- Capitolo 20 (domande di verifica) scritto.
- **PRD v1.11** (tag `prd-v1.11`): il documento è diviso in due file.
  - `docs/PRD.md` segue punto per punto l'indice del template del docente, con i suoi titoli; guida, riquadri, "Come usare", "Corrispondenza" e "Stato di avanzamento" cancellati; storico breve; capitolo 19 = Acceptance Criteria del template, compilato.
  - `docs/PRD_allegati.md`: A gestione delle modifiche, B schede informative, C rischi, D domande di verifica, E storico completo, F domande all'associazione, G fonti, H brain dump.
- Prima parte senza riferimenti tecnici (codici di risposta, algoritmo delle password, nome del modello AI). Alternative scartate aggiunte per regione, monitoraggio e CI.

**Decisioni**
- Si segue l'indice del template del docente; ciò che il template non prevede va negli allegati.
- Gli user flow del 4.2 restano nel PRD: il template li chiede (tre storie principali per ruolo).

**Aperto**
- Lunghezza: PRD circa 47 pagine in formato compatto, contro le 15–25 del template. Da accorciare i doppioni nella rilettura e da segnalare al docente.

**Prossimi passi**
- Rilettura completa, accorciamento dei doppioni → v2.0. Consegna: 9 ottobre 2026.

## 03/10/2026 (sera) – Rilettura dei capitoli 1–5, PRD v1.12

**Fatto**
- **PRD v1.12** (tag `prd-v1.12`): rilettura dei capitoli 1–5 e legenda delle sigle.
- Presentazione del PRD (17 slide, 15 minuti, note del relatore) preparata come artifact Slides.

**Decisioni**
- Si tolgono solo i doppioni, mai decisioni: ogni regola resta scritta una volta, con il rimando dall'altro punto.
- L'ospite resta: è il primo passo prima del simpatizzante (solo email, 7 giorni, non può donare).
- Il PRD resta di circa 47 pagine: lo si spiega al docente con un'email (bozza pronta).

**Prossimi passi**
- Rilettura dei capitoli 6–19 (coerenza fra capitoli), poi v2.0. Consegna: 9 ottobre 2026.

## 04/10/2026 – Intervista a una sostenitrice, PRD v1.13

**Fatto**
- Intervista a una sostenitrice di 35 anni (due messaggi vocali, trascritti) inserita nel capitolo 6.2.
- **PRD v1.13** (tag `prd-v1.13`).

**Decisioni**
- Totale donato nell'anno in corso nell'area riservata, in fase 1 (SOS-08 AC-07).
- Barra di avanzamento degli obiettivi e contatori di impatto in vetrina, in fase 2 (FR-DASH-03).
- L'intervista conferma la rendicontazione con le foto delle voci fisse e i prezzi in vetrina.

**Prossimi passi**
- Rilettura dei capitoli 6–19, poi v2.0. Consegna: 9 ottobre 2026.

## 04/10/2026 – Rilettura dei capitoli 6–19, PRD v1.14

**Fatto**
- Rilettura dei capitoli 6–19 con un controllo indipendente: 30 incoerenze trovate e corrette.
- Controlli automatici: tutti i codici citati sono definiti, i quattro diagrammi si generano, PRD di 39 pagine e allegati di 13.
- **PRD v1.14** (tag `prd-v1.14`).

**Decisioni**
- Il simpatizzante compare nelle tabelle di API e permessi: può vedere la vetrina e donare; dopo la prima donazione diventa sostenitore.
- Picco del carico ricavato dai numeri: 760 anagrafiche con email, 50 accessi nei primi dieci minuti dopo la newsletter, trattati come nello stesso minuto.
- Backup notturno di database e file (NFR-04).
- Le dipendenze hanno la scadenza legata alle milestone; il capitolo 17.1 dice quali servono a ogni milestone.
- Restano aperte, nell'Allegato F: la Cassa sostegno progetto e per quanto tempo si conservano gli account archiviati.

**Prossimi passi**
- Ultima passata e v2.0, commit dal Mac, email al docente. Consegna: 9 ottobre 2026.

## 04/10/2026 (sera) – Consenso della famiglia e notizie in vetrina, PRD v1.15

**Fatto**
- Rivisti con Andrea i tre punti della rilettura: confermati. Riga sotto la matrice 13.2 sull'area riservata del simpatizzante.
- Presentazione rifatta con una slide per ogni capitolo del template: 24 slide più una di riserva sui rischi. PDF delle note con la slide e, sotto, "Da dire" e "Se ti chiedono".
- Capitolo 19: lunghezza aggiornata a circa 39 pagine più 13 di allegati.
- Bozza del modulo di consenso della famiglia in italiano e inglese (Allegato I e PDF stampabile per Silvia).
- **PRD v1.15** (tag `prd-v1.15`).

**Decisioni**
- Consenso della famiglia con una casella per ogni scopo: foto al padrino, pubblicazione, compleanno, salute (GDPR). Senza modulo tutto "no".
- Famiglie già seguite: raccolta graduale; richieste nuove: modulo obbligatorio prima dell'approvazione.
- Notizie e newsletter nella vetrina in fase 1, visibili dall'ospite in poi (FR-INF-01). La newsletter resta creata e inviata da VERIF!CO.

**Da chiedere**
- Nessuna domanda nuova: deciso che senza consenso alla pubblicazione la richiesta resta in vetrina senza foto, con solo nome ed età.

**Prossimi passi**
- Rivedere la presentazione e provarla a cronometro (stima 15–17 minuti); v2.0; commit dal Mac. Consegna: 9 ottobre 2026.

## 05–06/10/2026 – Presentazione e PRD v2.0

**Fatto**
- Commit e tag `prd-v1.15` dal Mac (34c9f88).
- Presentazione rifatta seguendo l'indice del template: una slide per capitolo (24 slide più una di riserva sui rischi), testi ingranditi e leggibili da soli.
- Materiale per la presentazione, fuori dalla repository: note con "Da dire" e "Se ti chiedono" per ogni slide; testo della presentazione a caratteri grandi, con i tempi (circa 14 minuti e mezzo).
- README e CLAUDE.md aggiornati: il PRD è in due file (`docs/PRD.md` e `docs/PRD_allegati.md`).
- **PRD v2.0** (tag `prd-v2.0`): versione consegnata, con il contenuto della v1.15.

**Prossimi passi**
- Prova della presentazione a cronometro; ripasso dell'Allegato D; email al docente sulla lunghezza.
- Consegna venerdì 9 ottobre 2026; correzioni del docente entro il 23 ottobre (v3.0).

## 07/10/2026 – Presentazione in due parti e lunghezza reale del PRD

**Fatto**
- Capitolo 19: lunghezza corretta a circa 65 pagine più 32 di allegati, cioè le pagine reali del PDF (commit `docs:`, la versione resta 2.0).
- Presentazione divisa in due: venerdì i capitoli 1–10 e la checklist (17 slide con la riserva, circa 11 minuti); i capitoli 11–18 in un secondo momento. Il PRD si consegna intero.
- Slide con il numero in un cerchio, etichette del template più grandi, domande guida su requisiti funzionali ("che cosa fa il sistema?") e non funzionali ("come deve funzionare, e quanto bene?").
- Materiale per la presentazione, fuori dalla repository: PowerPoint con il testo nelle note, PDF delle slide, testo a caratteri grandi, note con le spiegazioni.

**Prossimi passi**
- Prova a cronometro giovedì 8; consegna venerdì 9 ottobre 2026.
- Preparare la seconda parte della presentazione (capitoli 11–18).

## 09/10/2026 – Consegna e correzioni del docente (PRD v2.1)

**Fatto**
- Consegna del PRD v2.0 e presentazione della prima parte (capitoli 1–10 e checklist).
- Correzioni chieste dal docente, in **PRD v2.1** (tag `prd-v2.1`):
  - indice di tutti i capitoli e sottocapitoli all'inizio del PRD, con la numerazione esistente (nel PDF con i numeri di pagina);
  - nuovo capitolo 1.1 "Chi è Effatà" (chi è l'associazione, come opera, i progetti), per inquadrare il gestionale nel suo contesto; i paragrafi successivi diventano 1.2–1.4.
- Presentazione: nuova slide 2 "Chi è Effatà" (18 slide con la riserva, circa 12 minuti).

**Decisioni**
- Per i bambini con l'adozione scolastica si usa il dato del capitolo 3.1 (circa 1.200), non gli 880 del testo di presentazione dell'associazione.

**Prossimi passi**
- Attendere le altre osservazioni del docente; validazione entro il 23 ottobre (v3.0).
- Preparare la seconda parte della presentazione (capitoli 11–18).


## 28/10/2026 – Modello dei dati: beneficiario e adozioni (PRD v2.2)

**Fatto**
- Ricognizione di tabelle e relazioni del capitolo 12, con le relazioni implicite che mancavano nei diagrammi.
- **PRD v2.2** (tag `prd-v2.2`): adozione rivista e modello dei dati aggiornato.

**Decisioni**
- Il beneficiario di richieste e interventi è solo un bambino o una famiglia ("comunità" tolta): due chiavi esterne facoltative, una e una sola valorizzata.
- L'adozione non è un intervento: è un impegno annuale ricorrente di 180 €. Il primo pagamento copre l'anno in corso, poi si rinnova a fine anno per l'anno successivo. Nuova tabella `annualita_adozione`.
- Se il padrino non rinnova dopo il promemoria, l'adozione si chiude e il bambino viene riaffidato.
- Iscrizione, divisa e pagelle sono semplici aggiornamenti della scheda del bambino, senza checklist.
- L'adozione in casa famiglia funziona allo stesso modo. Opere della casa famiglia su Casa struttura; adozioni in casa famiglia, sostegno e crediti scaduti sulla gestione della casa famiglia (progetto e conto da definire).

**PRD v2.3** (tag `prd-v2.3`): modello dei dati completato, tutte le relazioni nel capitolo 12.2 e quarto diagramma ER.

**Decisioni (v2.3)**
- Ogni contenuto appartiene a un bambino oppure a una famiglia, mai a entrambi; le foto di un intervento passano dalla prova (una voce della checklist con una o più foto); nuova tabella `foto_richiesta` per le foto in vetrina.
- Nelle consegne delle voci fisse la famiglia è obbligatoria.
- Il credito solidale va a VERIF!CO solo quando viene usato o scade (da confermare con il commercialista).
- Registro delle modifiche e segnalazioni con un riferimento generico al dato, senza chiave esterna.
- Ogni specie di animale è una categoria del gruppo "Animali".

**Prossimi passi**
- Chiedere all'associazione: progetto e conto VERIF!CO della gestione della casa famiglia; date del promemoria e del termine per il rinnovo; al commercialista, l'esportazione dei crediti solidali (Allegato F).

## 28/10/2026 – PRD validato (v3.0) e inizio dello sviluppo

**Fatto**
- **PRD v3.0** (tag `prd-v3.0`): validato dal docente, contenuto della v2.3.
- Presentazione: slide di riserva con il diagramma ER completo.
- Primo passo di M1: il database (Docker Compose con PostgreSQL 16, schema Prisma delle 37 tabelle, migrazione iniziale con i vincoli, dati di fantasia).

**Fatto (database)**
- Monorepo con npm workspaces (cap. 14.1): `apps/api` con Prisma 6.19; `docker-compose.yml` con PostgreSQL 16; `.env.example` senza valori reali.
- `apps/api/prisma/schema.prisma`: 37 tabelle, 23 tipi enumerati, UUID v7, importi in centesimi.
- Migrazione iniziale con i vincoli scritti in SQL: "uno e uno solo" (consenso, contenuto, richiesta, intervento, carrello, preferito, email), adozione attiva unica per bambino, importi positivi, coerenza di date e stati, sequenze e formato dei codici BAM/FAM/RIC, due viste materializzate.
- Seed con dati di fantasia (capitoli, categorie con checklist, specie degli animali, un'adozione con la sua annualità, una casa con la prova, una voce fissa in attesa di consegna).
- Collaudo su un PostgreSQL 16 temporaneo: 37 tabelle create, seed riuscito, sette violazioni dei vincoli tutte bloccate, nessuna differenza fra database e schema Prisma.

**Prossimi passi**
- Docker Desktop su questo computer risponde con errore 500: da sistemare, poi `npm run db:avvia`, `db:migra`, `db:seed`.
- Progetto NestJS in `apps/api` (M1: registrazione, accesso, ruoli).

**Fatto (API)**
- Progetto NestJS 11 in `apps/api`, con la struttura del cap. 14.1: `main.ts` (API) e `worker.ts` (worker) come due punti di avvio, `comune/` per ciò che vale per tutte le route, `moduli/` per i moduli di business.
- Prefisso `/api/v1`, validazione con class-validator (campi sconosciuti rifiutati), errori RFC 9457 in italiano con l'elenco dei campi non validi, OpenAPI generata dal codice su `/api/v1/docs` solo in sviluppo.
- `PrismaService` globale; controllo di salute `GET /api/v1/salute` con la verifica del database.
- Test: 4 unitari sul formato degli errori, 2 end-to-end sull'API vera con PostgreSQL 16, tutti verdi.

**Decisioni tecniche**
- NestJS 11 invece della 12: la 12 è solo ESM e complica Jest e Prisma 6. Si valuta l'aggiornamento insieme a Prisma 7.

**Prossimi passi**
- Modulo `accessi` (M1): registrazione, accesso, token, ruoli, permessi dei volontari, verifica in due passaggi.

## 02/11/2026 – Modulo degli accessi (M1, PRD v3.1)

**Fatto**
- Ricognizione: il cap. 13.1 chiede token di rinnovo monouso con il riconoscimento del riuso e link monouso a scadenza, ma nessuna delle 37 tabelle poteva conservarli. Mancavano anche nome e cognome di chi si registra (solo su `sostenitore`) e un destinatario per le email degli accessi a chi non è sostenitore.
- **PRD v3.1** (tag `prd-v3.1`): nuove tabelle `sessione` e `token_monouso` (39 tabelle); su `utente` nome, cognome, conferma dell'email, verifica in due passaggi attivata, tentativi falliti e blocco; l'utente diventa un destinatario possibile di `email_inviata`.
- Migrazione `accessi` con i vincoli in SQL: uno e un solo titolare per sessione e link, nuova email solo per il cambio dell'email, email in minuscolo, tre destinatari possibili per le email.
- Modulo `accessi` con i quattro livelli del cap. 14.1:
  - registrazione con conferma dell'email, consensi facoltativi, ospite che si registra senza rileggere l'informativa;
  - accesso con Argon2id, blocco dopo 5 tentativi per 15 minuti, stessa risposta per le email sconosciute;
  - sessioni con token di accesso di 15 minuti e token di rinnovo nel cookie protetto, ruotato a ogni rinnovo; il riuso chiude tutte le sessioni; 12 ore per amministratori e volontari, 30 giorni per gli altri;
  - verifica in due passaggi TOTP obbligatoria per amministratori e volontari (attivata al primo accesso), facoltativa dal profilo per gli altri; segreto cifrato nel database;
  - recupero della password con link monouso; cambio della password dal profilo; controllo delle password violate con Have I Been Pwned (solo 5 caratteri dell'impronta);
  - accesso ospite con link magico di 24 ore e accesso di 7 giorni;
  - `/utenti` per l'amministratore: ruoli, azioni dei volontari, disattivazione, con il registro delle modifiche; deve restare almeno un amministratore.
- In `comune/`: guardie globali (autenticazione, ruolo, permesso del volontario letto dal database), paginazione uniforme del cap. 11.3, orologio.
- Modulo `notifiche` con la porta per le email: in sviluppo l'email finisce nel log; ogni email resta in `email_inviata`.
- Test: 30 unitari, 26 nuovi (TOTP con i vettori degli RFC, cifratura, paginazione, guardie, regole su ruoli e permessi) e 19 end-to-end su PostgreSQL 16 (17 nuovi), tutti verdi. Prova dal vivo: password violata rifiutata dal servizio vero, email di conferma nel log.

**Decisioni**
- Sessioni e link monouso in due tabelle separate; nome e cognome su `utente`; `utente_id` come terzo destinatario di `email_inviata` (decise con Andrea, PRD v3.1).
- TOTP scritto nel codice (RFC 6238, poche righe con i vettori di prova) invece di una dipendenza; Argon2id con `@node-rs/argon2`, che non deve compilare nulla all'installazione.
- Limite ai tentativi in memoria (`@nestjs/throttler`, per IP e per email): basta finché l'API gira in un solo container. In produzione l'API si fida di Traefik per l'indirizzo IP vero.
- Le email partono subito, senza coda: la coda con i nuovi tentativi (pg-boss nel worker) arriva con Brevo in M3.

**Da sapere**
- I test sono girati prima su un PostgreSQL 16 temporaneo, fuori dalla repository; nel pomeriggio Docker Desktop è tornato a funzionare (l'errore 500 non si è ripresentato): database del progetto avviato in Docker, migrazioni e seed applicati, 19 test end-to-end verdi anche lì.
- Un amministratore o volontario che non ha ancora attivato il codice lo attiva al primo accesso con la sola password: per questo il ruolo va dato a persone che hanno appena scelto la password.

**Prossimi passi**
- CI con GitHub Actions (test unitari ed end-to-end con PostgreSQL come servizio, scansione dei segreti).
- Impalcatura di `apps/web` (Ionic + React, PWA) con le schermate di registrazione, accesso e verifica in due passaggi.
- Docker sul server e primo rilascio con accesso limitato, entro il 15/11/2026.
- Più avanti: cambio dell'email (FR-SEC-02, la tabella è già pronta), promemoria all'ospite al 5° giorno, invio con Brevo.

## 21/12/2026 – Nuovo piano dei tempi per la consegna ITS (PRD v3.2)

**Fatto**
- Punto su M1, che doveva chiudersi il 15/11/2026: il backend è pronto (database, NestJS, modulo accessi, CI), mancano l'app web (`apps/web`) e il rilascio sul server. Fra il 2/11 e il 20/12 nessun commit sul codice.
- **PRD v3.2** (tag `prd-v3.2`): nuovo cap. 17 con la consegna del progetto ITS il **15/04/2027**. I conti: circa 13,5 settimane disponibili (pausa dal 24/12 al 6/1, Pasqua ridotta) contro circa 24 settimane di lavoro con le durate della v3.1.
  - Due traguardi: consegna ITS (M6, 15/04/2027) con la fase 1 online con accesso limitato, collaudata con dati di fantasia e Stripe di prova; apertura all'associazione (M7, obiettivo maggio 2027) con importazione iniziale, Stripe live e primi sostenitori.
  - Milestone: M1 17/01, M2 07/02, M3 28/02, M4 21/03, M5 04/04 (contabilità e vista d'insieme insieme), M6 15/04/2027.
  - In fase 2 (cap. 17.2): riepilogo mensile su Instagram (FR-BOT-08), nome del padrino nei post (FR-COM-02), riepilogo annuale in PDF (SOS-08 AC-02), import automatico del calendario solidale (FR-CAN-03, sostituito dal file CSV mensile), chiusura annuale (FR-VER-03), obiettivi e andamento (FR-DASH-02), esportazione in formato Excel (FR-REP-01, sostituita dal CSV).
  - Dopo la consegna, prima dell'apertura: importazione da VERIF!CO e degli elenchi per villaggio (AMM-09), fine della raccolta di dati personali nel bot (FR-BOT-07).

**Decisioni**
- La scadenza del 15/04/2027 è la consegna ITS, non l'apertura all'associazione (deciso da Andrea).
- Tutti i tagli proposti approvati da Andrea; prossimo taglio, se serve, l'accesso ospite (FR-REG-05).
- Il consenso a comparire nei post resta accettato dall'API (`consensoPostSocial`), ma l'app non lo mostra fino alla fase 2.

**Da sapere**
- Sicurezza del server e sottodominio (DIP-06) non sono ancora fatti: bloccano il rilascio di M1 del 17/01.
- L'account Stripe di prova (DIP-13) serve per l'inizio di M3 (08/02).

**Prossimi passi**
- Impalcatura di `apps/web` (Ionic + React, PWA) un passo alla volta, con Mailpit, ogni passo approvato da Andrea prima del commit.
- Dockerfile, `docker-compose.prod.yml` e rilascio da tag per chiudere M1.

## 22-23/12/2026 – App web: impalcatura, Mailpit, schermate di accesso e accesso ospite (M1)

**Fatto**
- Impalcatura di `apps/web` (Ionic + React, Vite, testi in `it.json`, colori di Effatà con contrasto WCAG AA) e Mailpit in sviluppo: le email dell'API arrivano nella casella http://localhost:8025.
- Client delle API generato dalla specifica OpenAPI (`npm run api:openapi` rigenera specifica e tipi).
- Sessione come nel cap. 13.1: token di accesso solo in memoria, rinnovo con il cookie protetto (un rinnovo alla volta, per non far scattare il riconoscimento del riuso), profilo da `GET /me`, `PaginaProtetta` che rimanda all'accesso e poi riporta alla pagina di partenza.
- Schermate di SOS-01 e FR-SEC-01, sugli stessi percorsi dei link nelle email: `/accesso` (con codice a tempo e attivazione della verifica in due passaggi), `/registrazione`, `/conferma-email` (con richiesta di un nuovo link), `/password-dimenticata`, `/nuova-password`; `/area-riservata` provvisoria con l'uscita.
- Errori RFC 9457 mostrati vicino al campo che li ha causati.
- Accesso ospite (FR-REG-05, SOS-01 AC-07 e AC-08):
  - `/benvenuto`, il link promozionale: email e presa visione dell'informativa;
  - `/ospite`, il link dell'email: apre la vetrina per 7 giorni senza password; se il link è scaduto se ne chiede un altro;
  - la Home mostra all'ospite la scadenza, "Registrati per donare" e "Ho già un account";
  - registrazione da ospite con l'email già compilata e senza rileggere l'informativa.
- Passaggio da ospite a utente registrato: un nuovo accesso sopra una sessione aperta ricarica il profilo, e l'ospite può aprire `/accesso`. Conferma dell'email e accesso ospite usano il link monouso una sola volta (`useEntraConLink`).
- CI: nuovo job "Web" (tipi del client delle API aggiornati rispetto a `openapi.json`, controllo dei tipi, test, build).
- Test: 28 del frontend verdi (6 nuovi). Prova dal vivo nel browser: accesso di un sostenitore di prova del seed, area riservata, sessione ripresa dopo il ricaricamento della pagina. Prova dal vivo dell'accesso ospite con l'API: link in Mailpit, ingresso, profilo ospite di 7 giorni, link rifiutato al secondo uso, registrazione da ospite senza informativa.

**Decisioni**
- Le pagine di accesso stanno in `pagine/area-riservata/accesso/`, dentro le quattro aree del cap. 14.1.
- Attivazione della verifica in due passaggi con la chiave da scrivere a mano e il collegamento `otpauth://`; il QR code richiede una nuova dipendenza e arriva dopo.
- L'accesso ospite si fa (Andrea): non è più il prossimo taglio indicato il 21/12. Il link promozionale è `/benvenuto`: il PRD non indica un percorso.

**Da sapere**
- Gli utenti del seed non hanno una password: si imposta con "Password dimenticata?" e il link arriva in Mailpit.
- Pulsante "Esci", messaggi d'errore e schermate dell'ospite non ancora provati nel browser (provate solo le risposte dell'API).
- Il promemoria all'ospite al 5° giorno non c'è ancora: arriva con la coda delle email (M3). Il carrello che l'ospite ritrova registrandosi arriva con la vetrina (M2).

**Prossimi passi**
- QR code per la verifica in due passaggi; pagina dell'informativa privacy, da collegare alla registrazione.
- Dopo la conferma dell'email, ritorno alla richiesta di partenza (SOS-01 AC-02), insieme alla vetrina.
- Dockerfile, `docker-compose.prod.yml` e rilascio da tag per chiudere M1 (17/01/2027).

## 23/12/2026 – Mac: avvio del progetto, Colima e prove nel browser (M1)

**Fatto**
- Primo avvio sul Mac, con il progetto già clonato: `git pull`, copia di `.env.example` in `.env`, `npm install` dalla cartella principale, poi database, migrazioni e seed. Il Mac usa Colima invece di Docker Desktop: il comando `docker` e `docker compose` funzionano allo stesso modo.
- Sul Mac c'è già un altro progetto (`app-permessi-postgres`) sulla porta 5432: il database di Effatà è stato spostato sulla 5433 con la variabile `DB_PORT`, senza cambiare il valore predefinito (commit `510b03e`).
- Migrazioni applicate (`schema_iniziale` e `accessi`) e seed con dati fittizi.
- Avviati `npm run api:dev` (porta 3000) e `npm run web:dev` (porta 5173). Il controllo di salute `/api/v1/salute` risponde `ok` per database e coda.
- Provati nel browser: uscita (il tasto indietro non riapre l'area riservata), accesso ospite con link monouso (il secondo uso viene rifiutato), Home della vetrina con scadenza al 30/12/2026, registrazione da ospite fino alla conferma dell'email, area riservata con profilo simpatizzante.
- Trovato e corretto un difetto: un ospite non poteva registrarsi, perché la pagina mandava `presaVisioneInformativa: false` mentre la casella era nascosta. Ora il flag è vero quando la casella non è richiesta, come da SOS-01 AC-08 (commit `43ee786`). Test del frontend: 41 su 41; prova sull'API con la registrazione accettata.

**Decisioni**
- La porta del database si configura con `DB_PORT` nel `.env`; il default resta 5432 nel `docker-compose.yml`.
- Il file `package-lock.json` generato dal npm del Mac toglie il campo `libc` da alcuni pacchetti binari. Non è stato committato: è ripristinato com'era. Va deciso se allineare la versione di npm sui due computer.

**Da sapere**
- Gli utenti del seed non hanno una password: si imposta con "Password dimenticata" e la mail arriva in Mailpit (http://localhost:8025).
- L'informativa privacy esiste come bozza (versione 2026-1, `apps/web/src/traduzioni/informativa.it.json`) e si legge dal link "Leggi l'informativa". Il testo va validato dal titolare e dal referente privacy prima di toglierla dalla bozza.
- Prisma segnala un aggiornamento da 6.19 a 8.0: non è stato applicato.
- Il server di produzione non è ancora stato controllato con `rilascio/controlla-server.sh`: lo fa Andrea su Hostinger.

**Prossimi passi**
- Validazione del testo dell'informativa privacy (bozza 2026-1): decisione di Andrea con il referente privacy, incluse le domande aperte su fornitori di intelligenza artificiale e referente privacy (PRD_allegati, cap. 13.4).
- QR code per la verifica in due passaggi: serve l'ok per la libreria `qrcode`.
- Controllo del server di produzione con `rilascio/controlla-server.sh`, da Hostinger.
- Dockerfile, `docker-compose.prod.yml` e rilascio da tag per chiudere M1 (17/01/2027).

## 23/12/2026 (seconda parte) – Bottone "Area riservata" nel sito

**Decisioni**
- Il bottone nel menu di effataitalia.it si chiama **"Area riservata"**, come nel PRD (cap. 1.3 e 4.1; FR-REG-01). "Area soci" resta della fase 2 (FR-RUO-03) e "Area sostenitori" lascerebbe fuori i simpatizzanti.
- Il bottone va messo quando il gestionale è online, perché il link porterà a `gestionale.effataitalia.it/accesso`. Il dominio dipende dal sottodominio (DIP-06) e dal rilascio di M1.
- Il sito non è in questa repository: la modifica al menu la fa chi gestisce effataitalia.it.

**Da correggere**
- La voce precedente indicava ancora come da fare Dockerfile, `docker-compose.prod.yml` e rilascio da tag. Sono già nel repository (`74fd882`, `a42f8e1`, `9b6c3a8`, `1dc92de`). Restano da verificare con una build locale delle immagini.

**Prossimi passi**
- Costruire in locale le immagini di API, worker e web, senza pubblicarle.
- Chiudere DIP-06 (sottodominio) e la sicurezza del server (Allegato C) prima di M1.
- Mettere il bottone nel menu del sito quando il dominio è attivo.

## 23/12/2026 (terza parte) – Immagini Docker costruite e provate in locale (M1)

**Fatto**
- Costruite in locale le immagini di API e web con `DOCKER_BUILDKIT=1` (non pubblicate): `gestionale-effata-api:locale` (823 MB), che serve anche per il worker cambiando il comando di avvio, e `gestionale-effata-web:locale` (95 MB).
- Installato `docker-buildx` con Homebrew e collegato in `~/.docker/cli-plugins`, perché il Dockerfile usa BuildKit.
- Prova dell'API dall'immagine, collegata al database di sviluppo: `/api/v1/salute` risponde `ok` per database e coda. Prova del worker: si avvia e segnala la coda delle email.
- Prova dell'immagine web: `/` e `/accesso` rispondono 200 sulla porta 8080 (il Dockerfile espone la 8080, non la 80).
- Contenitori di prova rimossi; `effata-db` ed `effata-mailpit` non toccati.

**Da sapere**
- Le prove sono state fatte con i dati di prova del Mac e con `.env` locale: non dicono nulla di `docker-compose.prod.yml`, dei segreti del server o di Traefik.

**Prossimi passi**
- Chiudere DIP-06 (sottodominio) e la sicurezza del server (Allegato C) prima di M1.
- Controllo del server con `rilascio/controlla-server.sh`, da fare su Hostinger.

## 24/12/2026 – Server: Nginx resta il reverse proxy per M1

**Fatto**
- Controllo del server con `rilascio/controlla-server.sh` (Ubuntu 24.04, 3,9 GB di RAM, disco al 50%, NTP sincronizzato, riavvio richiesto, 93 aggiornamenti in attesa).
- Sulle porte 80 e 443 ascolta **Nginx** (servizio di sistema), non Traefik. Nginx serve già tre siti sul dominio `andreapavan.tech` con certificati Certbot: `fondi` (diretto), `etf` (proxy su 5001) e `carpro` (proxy su 8081).
- Il firewall ufw è spento e fail2ban non è attivo. Su SSH sono attivi il login di root e quello con password.

**Decisioni**
- Per M1 si resta su **Nginx**: aggiungere il gestionale come nuovo sito, con Certbot per il certificato. Traefik non si installa, per non spegnere né migrare i tre siti in funzione prima del primo rilascio.
- La migrazione a Traefik si valuta dopo M1, quando i siti sono stabili.
- Il PRD (cap. 9, 10.1, 16) descrive ancora Traefik: va aggiornato prima di cambiare `docker-compose.prod.yml`, perché il codice segue il PRD (CLAUDE.md, regola 2).

**Da sapere**
- Il bot (`effata-bot`) resta fermo fino a dopo Natale.
- Non si sa ancora se il sito di effataitalia.it passa dalla porta 8080 (WordPress), né chi usa direttamente il calendario (3000), la biblioteca (8082) e Portainer (8000 e 9443).

**Prossimi passi**
- Aggiornare il PRD (cap. 9, 10.1, 16) per Nginx, con la tua approvazione.
- Togliere il servizio Traefik da `docker-compose.prod.yml` e legare le porte dell'app ai soli `127.0.0.1`.
- Configurare il sottodominio `gestionale.effataitalia.it` (DIP-06) e il certificato con Certbot.
- Decidere il firewall su porte 22, 80 e 443, con le eccezioni confermate.

## 24/12/2026 (seconda parte) – PRD v3.3 e v3.4, inizio di M2

**Fatto**
- **PRD v3.3** (commit `9484005`, `24b2b60`, `3275d48`): reverse proxy per M1 è Nginx, con certificati Certbot (cap. 9, 10.1, 16). Tolto Traefik da `docker-compose.prod.yml`; le porte dell'app sono legate a `127.0.0.1`. Modello del sito Nginx in `rilascio/nginx-gestionale.conf`.
- **PRD v3.4** (commit `3604222`, tag `prd-v3.4`): primo amministratore alla prima accensione, con la variabile `ADMIN_EMAIL` (FR-REG-06). La password si imposta con "Password dimenticata".
- Backup notturno del database sul server, cifrato, con chiavi nel gestore di password. Prova di ripristino in un database temporaneo, esito positivo (RIS-17).
- Inizio di M2: modulo `apps/api/src/moduli/famiglie/` con codici FAM e BAM dalle sequenze del database, logica dei consensi (FR-CON-01: senza modulo tutte le caselle valgono no, revoca immediata) e accesso solo per l'amministratore (FR-RUO-02). Test API verdi.

**Decisioni**
- Per M1 si resta su Nginx (già deciso il 24/12, ora nel PRD v3.3).
- Il codice di M2 non è ancora committato: si committa su richiesta.

**Da sapere**
- Il file `apps/api/avvento-2026-12-24-video (1).mp4` (93 MB) è non tracciato nella repository: resta fuori dai commit, decisione di Andrea.
- Il bot (`effata-bot`) resta fermo fino a dopo Natale.
- Il firewall del server è ancora spento; SSH accetta login di root con password.

**Prossimi passi**
- Sottodominio `gestionale.effataitalia.it` (DIP-06) e certificato Certbot.
- Sicurezza del server (Allegato C): firewall, SSH, utente `deploy`, aggiornamenti.
- M2: caricamento della scansione del modulo, registro delle modifiche, interfaccia web per famiglie e bambini, test HTTP con un volontario (403 atteso).
- Commit di M2 e di questa sessione, quando Andrea lo chiede.

## 25/12/2026 – M2: scansioni, registro degli accessi e interfaccia famiglie

**Fatto**
- Registro delle modifiche per famiglie, bambini, moduli e revoche (commit `85999a5`): chi, tabella, campo, prima e dopo, nella stessa transazione.
- Caricamento della scansione del modulo (commit `c15aa0e`): PDF, JPG o PNG, fino a 10 MB, tipo riconosciuto dai primi byte, nome del file casuale, file cancellato se la riga non si scrive.
- Registro degli accessi alle scansioni (commit `c3fb153`): ogni lettura di una scansione scrive in `registro_modifiche` (azione "accesso").
- Interfaccia web per famiglie e bambini (commit `dc74469`): elenco, nuova famiglia, scheda con bambini (conferma del codice BAM), consensi con revoca, caricamento del modulo e apertura della scansione. Le risposte dell'API ora sono in camelCase e tipizzate.
- Informativa privacy: tolta la riga su Backblaze, che non è un fornitore in uso (commit `acf2f67`).
- Video `avvento-2026-12-24-video (1).mp4` spostato fuori dalla repository, in `materiali-effata-privati/`; non è stato aperto.
- Avviati Colima e il database di sviluppo con `npm run db:avvia`.

**Decisioni**
- Le scansioni stanno nel volume dei file: `dati/file` in sviluppo, `/dati/file` sul server, condiviso da API e worker (PRD cap. 10 e 15).
- Le scansioni si leggono solo dall'API, con il ruolo amministratore; niente link pubblici.
- Il registro degli accessi usa la tabella `registro_modifiche`, come prevede il PRD: nessuna tabella nuova.
- Nessuna dipendenza nuova: il file arriva in memoria, come da default di NestJS.

**Da sapere**
- Il registro degli accessi copre solo le scansioni. Le letture delle schede di famiglie e bambini non sono ancora registrate.
- La scheda mostra solo la scansione dell'ultimo modulo.
- L'interfaccia famiglie è provata con test di componente e controllo dei tipi, non ancora nel browser.
- Nell'informativa, la durata delle copie di sicurezza dice 30 giorni, mentre lo script sul server ne conserva 14. Da correggere quando si decide.
- Il PRD prevede Backblaze B2 per la copia esterna, ma non è ancora attiva.
- Il `.gitignore` ha la regola `/dati/`, ancorata alla radice: una versione precedente nascondeva anche il sorgente in `famiglie/dati/`, corretto prima del commit.

**Prossimi passi**
- Prova nel browser dell'interfaccia famiglie, con un account amministratore di prova.
- Registro degli accessi per le letture di famiglie e bambini (dati sensibili).
- M2: foto con link firmati che scadono dopo 10 minuti (NFR-08).
- M1, bloccanti per il primo rilascio: sottodominio DIP-06, sicurezza del server (Allegato C), QR code per la verifica in due passaggi, validazione dell'informativa.

## 25/12/2026 (seconda parte) – Registro degli accessi alla scheda (M2)

**Fatto**
- Ogni lettura della scheda di una famiglia scrive in `registro_modifiche` (commit `0500c33`): chi e quando, con l'azione "accesso". Se la famiglia non esiste, nessuna riga. Il tentativo di un volontario, respinto con 403, non lascia traccia.
- Test end-to-end: 6 su 6 per le famiglie; 64 unitari.

**Decisioni**
- L'elenco delle famiglie non viene registrato: una riga per famiglia a ogni apertura riempirebbe il registro senza dare molto in più. Da riconsiderare se Andrea lo chiede.

**Prossimi passi**
- Prova nel browser dell'interfaccia famiglie, con un account amministratore di prova.
- M2: foto con link firmati che scadono dopo 10 minuti (NFR-08).
- M1, bloccanti per il primo rilascio: sottodominio DIP-06, sicurezza del server (Allegato C), QR code per la verifica in due passaggi, validazione dell'informativa.

## 25/12/2026 (terza parte) – Prova nel browser dell'interfaccia famiglie (M2)

**Fatto**
- Creato un amministratore di prova nel solo database di sviluppo, con dati fittizi. Password e segreto della verifica in due passaggi sono nel file privato `materiali-effata-privati/prova-amministratore-locale.txt`, fuori dalla repository.
- Avviati in locale API e app web, poi fermati alla fine della prova.
- Prova nel browser (Google Chrome, con Playwright), tutti i passi riusciti: accesso con codice TOTP, elenco, nuova famiglia, aggiunta di un bambino, conferma del codice BAM, caricamento di un modulo con scansione, apertura della scansione in una nuova scheda, revoca di un consenso con effetto immediato.

**Da sistemare (impaginazione)**
- Nel form del modulo le etichette delle quattro caselle si sovrappongono.
- Il campo per scegliere il file è troppo stretto.

**Prossimi passi**
- Correggere i due difetti di impaginazione.
- M2: foto con link firmati che scadono dopo 10 minuti (NFR-08).
- M1, bloccanti per il primo rilascio: sottodominio DIP-06, sicurezza del server (Allegato C), QR code per la verifica in due passaggi, validazione dell'informativa.

## 25/12/2026 (quarta parte) – Correzione dell'impaginazione del modulo

**Fatto**
- Le quattro caselle del consenso sono una sotto l'altra, con spazio tra un'etichetta e l'altra (`caselle-modulo`, dentro un gruppo).
- Il campo per la scansione ha l'etichetta sopra e occupa tutta la larghezza.
- Verifica: controllo dei tipi pulito, 45 test del web verdi, prova nel browser riuscita con screenshot del modulo.

**Prossimi passi**
- M2: foto con link firmati che scadono dopo 10 minuti (NFR-08).
- M1, bloccanti per il primo rilascio: sottodominio DIP-06, sicurezza del server (Allegato C), QR code per la verifica in due passaggi, validazione dell'informativa.

## 25/12/2026 (quinta parte) – Foto con link firmati, passo 1 (M2, NFR-08)

**Fatto**
- Link firmati alle foto: `GET /api/v1/media/{id}` restituisce un link che scade dopo 10 minuti, firmato con HMAC-SHA256 con la chiave `CHIAVE_LINK_FIRMATI` (obbligatoria all'avvio, nel `.env` e nel compose di produzione).
- File della foto: `GET /api/v1/media/{id}/file`, pubblica solo con il link firmato, `inline` e `no-store`. Ricontrolla la visibilità a ogni lettura, così una revoca vale subito.
- Regola di visibilità (FR-FOTO-01, FR-CON-01): senza consenso della famiglia nessuno vede la foto; le riservate solo al padrino con adozione attiva e all'amministratore; le nascoste solo all'amministratore; le pubbliche agli utenti registrati, al volontario con il permesso di aggiornare le schede e all'ospite.
- Ogni link richiesto e ogni lettura finiscono nel registro, con chi, quando e cosa.
- Archivio dei file spostato da `famiglie` a `comune/archivio`, con un modulo condiviso.

**Verifica**
- Test unitari API: 76 su 76. Test end-to-end delle foto: 11 su 11. Web: controllo dei tipi pulito e 45 test verdi.
- Il test end-to-end delle email (tentativi dopo 1, 5 e 30 minuti) fallisce anche sul commit precedente: problema preesistente, da sistemare a parte.
- Il compose di produzione è valido come YAML; la validazione con Docker Compose non è stata eseguita.

**Scelte da confermare**
- L'id dell'utente è nell'URL del link: compare nei log del server.
- Il consenso della famiglia vale anche per l'amministratore, come dice il PRD.

**Prossimi passi**
- M2, passo 2: caricamento dei contenuti per bambino (`/bambini/{codice}/contenuti`).
- Nella web, mostrare le foto con i link firmati.
- M1, bloccanti per il primo rilascio: sottodominio DIP-06, sicurezza del server (Allegato C), QR code per la verifica in due passaggi, validazione dell'informativa.

## 25/12/2026 (sesta parte) – Caricamento e elenco dei contenuti per bambino (M2, passo 2)

**Fatto**
- `GET /api/v1/bambini/{codice}/contenuti`: elenco paginato delle foto che chi chiama può vedere. Il filtro di visibilità va nel database, così il totale conta solo le foto visibili. Lo vedono amministratore, volontario con il permesso di aggiornare le schede e padrino del bambino.
- `POST /api/v1/bambini/{codice}/contenuti`: caricamento di una foto JPG o PNG fino a 10 MB, con visibilità pubblica o riservata. Serve il permesso di aggiornare le schede. Il caricamento finisce nel registro.
- Il filtro del database e la regola `puoVedere` danno lo stesso esito in tutte le 268 combinazioni di ruolo, consenso, visibilità e permesso (test unitario).

**Verifica**
- Test unitari API: 332 su 332. Test end-to-end: `contenuti` 9 su 9, `media` 11 su 11; l'unico fallimento resta il test delle email, già rotto prima di questo passo.
- Web: controllo dei tipi pulito, 45 test verdi; specifica OpenAPI e tipi rigenerati.

**Scelte da confermare**
- Si caricano solo foto: pagelle, notizie e documenti restano al passo successivo.
- Il caricamento è permesso anche senza consenso della famiglia: la foto non si vede finché il consenso non c'è.
- L'elenco ignora il parametro `sort`: l'ordine è quello assegnato, poi la data.

**Prossimi passi**
- Nella web, mostrare le foto con i link firmati.
- Pagelle, notizie e documenti come tipi di contenuto.
- Categorie con listino e checklist, richieste e voci fisse; vetrina con notizie e newsletter, accesso ospite, carrello e preferiti.
- Da sistemare: il test delle email (tentativi dopo 1, 5 e 30 minuti), che fallisce anche prima di questi cambiamenti.
- Sul server, prima del primo avvio: `CHIAVE_LINK_FIRMATI` nel `.env`.
- M1, bloccanti per il primo rilascio: sottodominio DIP-06, sicurezza del server (Allegato C), QR code per la verifica in due passaggi, validazione dell'informativa.

## 25/12/2026 (settima parte) – Foto dei bambini nella scheda famiglia (M2, passo 3)

**Fatto**
- Nella scheda famiglia, sotto ogni bambino con codice BAM: elenco delle foto che l'amministratore vede, con un link firmato per foto che scade dopo 10 minuti. La pagina rinnova i link un minuto prima della scadenza.
- Caricamento di una foto JPG o PNG, con visibilità pubblica o riservata.
- Le etichette del form sono collegate ai campi con `htmlFor`/`id`: prima il nome accessibile includeva il testo delle opzioni.

**Verifica**
- Web: 48 test su 48 passano, con tre test nuovi; controllo dei tipi pulito.
- Prova nel browser (Chrome): accesso, famiglia, bambino, conferma del codice, modulo, foto riservata caricata e mostrata tramite link firmato, apertura della scansione, revoca del consenso. Passa tutto.
- Durante la prova: una vecchia istanza dell'API occupava la porta 3000, e il limite di tentativi in memoria ha bloccato il rinnovo della sessione dopo molti accessi di prova. Riavviando l'API si azzerano entrambi.

**Da fare**
- Nell'interfaccia non c'è ancora la paginazione: le foto mostrate sono le prime 20.
- Non ho controllato con l'occhio la disposizione delle foto: la foto di prova è troppo piccola per vederla.

**Prossimi passi**
- Pagelle, notizie e documenti come tipi di contenuto.
- Categorie con listino e checklist, richieste e voci fisse; vetrina con notizie e newsletter, accesso ospite, carrello e preferiti.
- Da sistemare: il test delle email (tentativi dopo 1, 5 e 30 minuti), che fallisce anche prima di questi cambiamenti.
- Sul server, prima del primo avvio: `CHIAVE_LINK_FIRMATI` nel `.env`.
- M1, bloccanti per il primo rilascio: sottodominio DIP-06, sicurezza del server (Allegato C), QR code per la verifica in due passaggi, validazione dell'informativa.

## 25/12/2026 (ottava parte) – Test delle email sistemato

**Fatto**
- Il test della coda delle email (tentativi dopo 1, 5 e 30 minuti) ora parte da una coda vuota. La coda è nel database di sviluppo, condiviso: i lavori lasciati da prove precedenti venivano presi dal worker del test e i conteggi non tornavano.
- Verifica: test email 5 su 5 (tre esecuzioni), suite e2e completa 50 su 50.
- La causa è la più probabile, ma il fallimento preciso non l'ho riprodotto a comando.

**Prossimi passi**
- Pagelle, notizie e documenti come tipi di contenuto.
- Categorie con listino e checklist, richieste e voci fisse; vetrina con notizie e newsletter, accesso ospite, carrello e preferiti.
- Sul server, prima del primo avvio: `CHIAVE_LINK_FIRMATI` nel `.env`.
- M1, bloccanti per il primo rilascio: sottodominio DIP-06, sicurezza del server (Allegato C), QR code per la verifica in due passaggi, validazione dell'informativa.

## 25/12/2026 (nona parte) – Notizie del bambino (M2)

**Fatto**
- `POST /api/v1/bambini/{codice}/notizie`: la referente scrive una notizia di 1–2000 caratteri, sempre riservata al padrino. La scrivono amministratore e volontario con il permesso di aggiornare le schede.
- `GET /api/v1/bambini/{codice}/contenuti?tipo=notizia`: elenco paginato delle notizie. Il tipo predefinito resta `foto`.
- La risposta dei contenuti ha il campo `testo`, `null` per le foto.

**Verifica**
- E2e: contenuti e media 25 su 25. Unit API: 332 su 332. Web: controllo dei tipi pulito, 48 test verdi.

**Scelte da confermare**
- "Notizie" intese come contenuto del bambino (PRD cap. 13, AC-04), non come avviso della vetrina (`/notizie`, FR-INF-01).
- Il testo non controlla le informazioni sanitarie: il PRD le vuole in un campo separato, per ora c'è solo un avviso.

**Prossimi passi**
- Interfaccia web per scrivere e leggere le notizie nella scheda famiglia.
- Pagelle e documenti come altri tipi di contenuto.
- Categorie con listino e checklist, richieste e voci fisse; vetrina con avvisi, accesso ospite, carrello e preferiti.
- Sul server, prima del primo avvio: `CHIAVE_LINK_FIRMATI` nel `.env`.
- M1, bloccanti per il primo rilascio: sottodominio DIP-06, sicurezza del server (Allegato C), QR code per la verifica in due passaggi, validazione dell'informativa.

## 25/12/2026 (decima parte) – Notizie del bambino nella scheda famiglia (M2)

**Fatto**
- Nella scheda famiglia, sotto le foto di ogni bambino con codice BAM: elenco delle notizie con la data, area di testo per scriverne una nuova (massimo 2000 caratteri), avviso di non inserire informazioni sanitarie.
- Il pulsante resta disattivato con il testo vuoto; gli spazi attorno al testo vengono tolti prima dell'invio.

**Verifica**
- Test del nuovo componente 3 su 3; suite web completa 51 su 51; controllo dei tipi pulito.
- Non rifatta la prova nel browser per questo passo.

**Prossimi passi**
- Pagelle e documenti come altri tipi di contenuto.
- Categorie con listino e checklist, richieste e voci fisse; vetrina con avvisi, accesso ospite, carrello e preferiti.
- Sul server, prima del primo avvio: `CHIAVE_LINK_FIRMATI` nel `.env`.
- M1, bloccanti per il primo rilascio: sottodominio DIP-06, sicurezza del server (Allegato C), QR code per la verifica in due passaggi, validazione dell'informativa.

## 26/12/2026 – Pagelle del bambino (M2)

**Fatto**
- Backend: `POST /api/v1/bambini/{codice}/pagelle` carica una pagella in PDF, JPG o PNG fino a 10 MB, sempre riservata al padrino. `GET /api/v1/bambini/{codice}/contenuti?tipo=pagella` elenca le pagelle. Caricamento di foto e pagelle condivide lo stesso metodo di servizio.
- Web: nella scheda famiglia, sotto notizie e foto di ogni bambino, elenco delle pagelle con "Apri la pagella" (link firmato chiesto al momento dell'apertura) e caricamento di un file.

**Verifica**
- E2e: contenuti e media 29 su 29. Unit API: 332 su 332.
- Web: 53 test su 53, controllo dei tipi pulito.
- Prova nel browser non ancora fatta per le pagelle.

**Prossimi passi**
- Documenti come altro tipo di contenuto.
- Categorie con listino e checklist, richieste e voci fisse; vetrina con avvisi, accesso ospite, carrello e preferiti.
- Sul server, prima del primo avvio: `CHIAVE_LINK_FIRMATI` nel `.env`.
- M1, bloccanti per il primo rilascio: sottodominio DIP-06, sicurezza del server (Allegato C), QR code per la verifica in due passaggi, validazione dell'informativa.

## 26/12/2026 (seconda parte) – Categorie con listino e checklist, lato API (M2)

**Fatto**
- **PRD v3.5** (commit `8a89a8d`, tag `prd-v3.5`): gestione delle categorie (FR-CAT-01, cap. 11.1).
- Modulo `apps/api/src/moduli/catalogo/` (commit `b4bd5d7`): `/api/v1/categorie` per leggere, creare, modificare e cancellare; `/api/v1/categorie/{id}/voci-checklist` per le prove richieste (FR-INT-03, FR-INT-04). Ogni modifica va nel registro.
- Specifica OpenAPI e tipi del web rigenerati. La pagina web non c'è ancora.
- PC Windows allineato a GitHub: dipendenze installate e `CHIAVE_LINK_FIRMATI` aggiunta al `.env` locale.

**Decisioni (PRD v3.5)**
- Le categorie le gestiscono l'amministratore e il volontario abilitato.
- Una categoria si nasconde; si cancella solo se non è mai stata usata.
- Una modifica alla checklist vale solo per gli interventi nuovi.

**Verifica (sul PC Windows)**
- Unit API: 334 su 334. Web: 53 su 53. E2e: 68 su 68, divisi in tre gruppi su database temporanei, poi eliminati.

**Da sapere**
- Nelle famiglie mancano ancora: modifica dei dati, avviso di possibile doppione, uscita dal programma, dati sanitari separati.
- `npm audit` segnala 14 avvisi (11 alti, 3 moderati) in dipendenze indirette di Prisma, Ionic e Nest CLI. Da affrontare a parte, senza `npm audit fix --force`.

**Prossimi passi**
- Pagina "Categorie" nell'amministrazione.
- Richieste e voci fisse; vetrina con avvisi, accesso ospite, carrello e preferiti.
- Documenti come altro tipo di contenuto.
- Sul server, prima del primo avvio: `CHIAVE_LINK_FIRMATI` nel `.env`.
- M1, bloccanti per il primo rilascio: sottodominio DIP-06, sicurezza del server (Allegato C), validazione dell'informativa.

## 26/12/2026 (terza parte) – Pagina "Categorie" nell'amministrazione (M2)

**Fatto**
- Web: elenco delle categorie con il listino, "Nuova categoria" e scheda per modificarla, nasconderla dalla vetrina o cancellarla. Creazione e modifica usano lo stesso modulo (`FormCategoria`).
- API: `GET /api/v1/capitoli`, solo id e nome, per scegliere il capitolo di una categoria. Riga aggiunta al PRD (cap. 11.1), correzione minore senza cambio di versione.
- Il volontario abilitato a preparare richieste apre la pagina e vede anche le categorie nascoste; gli altri volontari no.
- `servizi/importi.ts`: gli importi viaggiano in centesimi e si convertono in euro solo per mostrarli o leggerli da un campo.
- Scheda famiglia: nome e codice del bambino sopra le sue foto, notizie e pagelle, per non caricarle nella scheda sbagliata.

**Decisioni**
- Una foto nuova parte come "Riservata al padrino": pubblica solo se la si sceglie, ogni volta.
- Il trascinamento di foto e pagelle da WhatsApp resta solo nel bot; nel gestionale non si aggiunge.
- Il collegamento tra bot e gestionale si prova per intero in M4, con dati fittizi.

**Verifica**
- Unit API: 334 su 334. E2e: 69 su 69. Web: 81 su 81, controllo dei tipi pulito.
- Prova nel browser non ancora fatta.

**Prossimi passi**
- Checklist delle prove nella scheda della categoria.
- Famiglie: modifica dei dati, avviso di possibile doppione, uscita dal programma, dati sanitari separati.
- Richieste e voci fisse, poi la vetrina.

## 26/12/2026 (quarta parte) – Checklist delle prove nella scheda categoria (M2)

**Fatto**
- Web: nella scheda di una categoria, "Prove richieste" (FR-INT-03): si aggiungono, si ordinano e si tolgono.
- API: quando si cancella una categoria o una voce, il registro conserva il nome cancellato; prima restava vuoto (FR-IMP-01).

**Verifica**
- Unit API: 334 su 334. E2e: 69 su 69. Web: 86 su 86, controllo dei tipi pulito.
- Prova nel browser: aggiunta di una prova alla categoria "Animali – capra", riuscita. Ordinamento e cancellazione provati poi con Chrome automatico: riusciti.

**Da sapere**
- Il nome di una prova non si modifica dalla pagina: si toglie e si riaggiunge. L'API lo permette già.
- Il PRD v3.5 dice che la checklist si copia nell'intervento quando viene creato, ma nel database le prove puntano ancora alla voce della categoria: da risolvere quando si fanno gli interventi (M4).

**Prossimi passi**
- Famiglie: modifica dei dati, avviso di possibile doppione, uscita dal programma, dati sanitari separati.
- Richieste e voci fisse, poi la vetrina.

## 26/12/2026 (quinta parte) – Modifica di famiglie e bambini (M2)

**Fatto**
- API: `PATCH /api/v1/famiglie/{id}` e `PATCH /api/v1/famiglie/bambini/{bambinoId}` (AMM-02), solo per l'amministratore. I dati obbligatori non si possono svuotare, quelli facoltativi sì; i codici FAM e BAM non si cambiano.
- Ogni campo cambiato va nel registro con il valore di prima e quello nuovo (FR-IMP-01).
- Web: "Modifica la famiglia" e "Modifica" accanto a ogni bambino, con gli stessi campi della creazione (`FormFamiglia`, `FormBambino`).
- "Aggiungi un bambino" è un pulsante: un solo modulo aperto alla volta, così non si scrive in quello sbagliato.
- I bambini della scheda sono in ordine di inserimento: prima l'ordine non era garantito.

**Verifica**
- Unit API: 334 su 334. E2e: 70 su 70. Web: 91 su 91, controllo dei tipi pulito.
- Prova nel browser (Chrome automatico, database temporaneo): modifica di famiglia e bambino, campo svuotato, errore sul nome, annulla e registro, tutto riuscito.

**Da sapere**
- Il volontario abilitato potrà aggiornare scuola, classe e storia (PRD cap. 11.1), ma gli serve una vista senza i dati sensibili: passo a parte.
- Il registro contiene anche i vecchi valori dei dati dei bambini, compresa la storia: va considerato quando si faranno le regole di conservazione e cancellazione.

**Prossimi passi**
- Famiglie: avviso di possibile doppione, uscita dal programma, dati sanitari separati.
- Richieste e voci fisse, poi la vetrina.

## 26/12/2026 (sesta parte) – Avviso di possibile doppione (M2)

**Fatto**
- Se si aggiunge un bambino con lo stesso nome e la stessa data di nascita di uno già in archivio, in qualunque famiglia, l'API risponde 409 e dice chi è (AMM-02 AC-03). Maiuscole, accenti e spazi non contano.
- Web: avviso con il pulsante "È un altro bambino: aggiungi", che ripete l'invio con `confermaDoppione`. Se cambiano nome o data, il controllo si rifà.

**Verifica**
- Unit API: 336 su 336. E2e: 71 su 71. Web: 93 su 93, controllo dei tipi pulito.
- Prova nel browser (Chrome automatico, database temporaneo): avviso, conferma e aggiunta riusciti.

**Da sapere**
- Il controllo vale quando si aggiunge un bambino, come dice il PRD, non quando se ne modifica uno.

**Prossimi passi**
- Famiglie: uscita dal programma, dati sanitari separati.
- Richieste e voci fisse, poi la vetrina.

## 26/12/2026 (settima parte) – Uscita dal programma (M2)

**Fatto**
- API: `POST /api/v1/famiglie/bambini/{bambinoId}/uscita` con data e motivo (AMM-02 AC-04), solo per l'amministratore. Il bambino passa a "uscito" e non si cancella; la data non può essere nel futuro né prima della nascita.
- Web: colonna "Stato" nella tabella dei bambini e pulsante "Non più nel programma" ("Uscita" da solo non si capiva). Foto, notizie e pagelle restano consultabili.

**Verifica**
- Unit API: 338 su 338. Web: 94 su 94, controllo dei tipi pulito. E2e: 71 su 72 al primo giro.
- Il test fallito è quello dei nuovi tentativi delle email ("Tempo scaduto" dopo 10 secondi di attesa), una parte non toccata. Ripetuto sei volte da solo: sempre riuscito. Causa probabile, non dimostrata: il PC carico, con tre gruppi di test insieme.
- Prova nel browser (Chrome automatico, database temporaneo): data futura rifiutata, uscita salvata, scheda ancora in archivio.

**Da decidere**
- Uscita segnata per errore, o bambino che rientra: il PRD non prevede il ritorno ad "attivo".
- Bambino con un'adozione attiva: il PRD non dice se l'uscita chiude anche l'adozione. Serve una risposta prima di scrivere le adozioni.

**Prossimi passi**
- Famiglie: dati sanitari separati.
- Richieste e voci fisse, poi la vetrina.

## 26/12/2026 (ottava parte) – Dati sanitari separati (M2)

**Fatto**
- PRD cap. 11.1: aggiunta la riga `/bambini/{codice}/dati-sanitari`, con l'ok di Andrea e senza cambio di versione.
- API: le note sanitarie si leggono, si aggiungono e si cancellano solo come amministratore (FR-RUO-02) e solo con il consenso della famiglia (FR-CON-01). Ogni lettura va nel registro (NFR-08), che non contiene mai il testo.
- Dopo la revoca il testo non esce più dall'API: le note si possono solo cancellare.
- Web: sezione "Informazioni sulla salute" per ogni bambino con il codice BAM, chiusa finché non si preme "Mostra". La cancellazione chiede una conferma.

**Verifica**
- Unit API: 338 su 338. E2e: 73 su 73. Web: 97 su 97, controllo dei tipi pulito.
- Prova nel browser (Chrome automatico, database temporaneo): nota scritta, bloccata dopo la revoca e cancellata.

**Da decidere**
- Da confermare con il referente privacy: dopo una revoca le note restano nel database, bloccate, finché l'amministratore non le cancella.
- Restano aperti la riammissione di un bambino uscito e l'uscita di un bambino con un'adozione attiva.

**Prossimi passi**
- Richieste e voci fisse, poi la vetrina.

## 26/12/2026 (nona parte) – Richieste di sostegno in bozza (M2)

**Deciso**
- Le richieste si fanno in quattro passi: bozza, foto, approvazione, rimando al volontario con una nota.
- Niente nuove richieste per un bambino non più nel programma. Per ora le prepara solo l'amministratore; il volontario abilitato arriva dopo, con una vista senza dati sensibili.

**Fatto**
- API: `/api/v1/richieste` (elenco, lettura, creazione, modifica, cancellazione) e `/api/v1/richieste/beneficiari` per cercare bambini e famiglie (AMM-01, FR-CAT-01). Si modificano e si cancellano solo le bozze.
- Web: pagina "Richieste di sostegno". Il costo parte dal listino della categoria e si può cambiare (FR-INT-04). Un avviso ricorda di non scrivere la diagnosi nella storia.
- La funzione che scrive nel registro delle modifiche sta in un punto solo (`comune/database/registro-modifiche.ts`); la usano famiglie, catalogo e richieste.

**Verifica**
- Unit API: 342 su 342. E2e: 78 su 78. Web: 101 su 101, controllo dei tipi pulito.
- Prova nel browser (Chrome automatico, database temporaneo): ricerca, creazione, correzione e cancellazione di una bozza.

**Da sapere**
- La storia può restare vuota in bozza: l'approvazione dovrà richiederla.
- Corretto un difetto delle categorie: il listino a 0, vietato dal database, ora è rifiutato con un messaggio chiaro.

**Prossimi passi**
- Richieste, passo 2: scelta delle foto pubbliche, ordine e copertina.

## 26/12/2026 (decima parte) – Foto delle richieste (M2)

**Fatto**
- API: `/api/v1/richieste/{id}/foto`, lettura e scelta (AMM-01 AC-06, FR-FOTO-01). Si scelgono solo le foto pubbliche e non nascoste del beneficiario; la prima è la copertina. Solo in bozza, al massimo 20.
- Senza consenso alla pubblicazione non si propone nessuna foto. Consenso e visibilità si ricontrollano a ogni lettura: una revoca o una foto nascosta valgono subito (FR-CON-01).
- Web: riquadro "Foto per la vetrina" nella scheda della richiesta. Il rinnovo dei link firmati sta in un punto solo (`useLinkFoto`), usato anche dalle foto del bambino.

**Verifica**
- Unit API: 344 su 344. E2e: 79 su 79. Web: 106 su 106, controllo dei tipi pulito.
- Prova nel browser (Chrome automatico, database temporaneo, immagini finte): scelta, copertina, foto tolta, stesso ordine dopo F5.

**Da sapere**
- Difetto trovato, non ancora corretto: il rinnovo della sessione, che parte a ogni ricarica della pagina, è limitato a 10 volte ogni 15 minuti per indirizzo IP. All'undicesima ricarica l'utente esce, e chi usa la stessa rete condivide il conteggio. Il PRD chiede quel limite solo per accesso, registrazione, accesso ospite e recupero password.
- Le foto si caricano solo per i bambini: una richiesta per una famiglia resta senza foto finché non si aggiunge il caricamento.

**Prossimi passi**
- Decidere sul limite del rinnovo. Richieste, passo 3: approvazione.

## 26/12/2026 (undicesima parte) – Approvazione delle richieste (M2)

**Deciso**
- Per approvare serve anche la storia.
- Il rinnovo automatico della sessione non ha più il limite di 10 volte ogni 15 minuti; resta quello di 20 al minuto per indirizzo IP. Accesso, registrazione e recupero password tengono tutti e due i limiti.

**Fatto**
- API: `POST /api/v1/richieste/{id}/approvazione` (AMM-01 AC-01, AC-02, AC-03). Servono il modulo di consenso, la storia, il bambino ancora nel programma e la sua scheda confermata, perché il codice BAM va nella causale. Se manca qualcosa l'API lo dice tutto insieme.
- Con l'approvazione la richiesta riceve il codice RIC e diventa "aperta". Due approvazioni nello stesso momento danno un codice solo.
- Web: riquadro "Approvazione" nella bozza, con conferma. Con modifiche non salvate non si approva.
- I codici FAM, BAM e RIC si assegnano da un punto solo (`comune/database/codici.ts`).

**Verifica**
- Unit API: 346 su 346. E2e: 81 su 81. Web: 107 su 107, controllo dei tipi pulito.
- Prova nel browser (Chrome automatico, database temporaneo): approvazione rifiutata, poi riuscita con RIC-0001.

**Da sapere**
- Dopo l'approvazione la richiesta si legge soltanto. Il PRD (AC-04) vuole storia e foto sempre modificabili, e il costo fino al primo pagamento: da fare.
- Senza il consenso alla pubblicazione la vetrina dovrà mostrare solo nome ed età, senza foto né storia (FR-CON-01).
- Da decidere: che cosa succede a una richiesta aperta quando il bambino esce dal programma.

**Prossimi passi**
- Correggere una richiesta aperta (AC-04), poi il rimando al volontario con una nota.

## 26/12/2026 (dodicesima parte) – Correzione delle richieste dopo l'approvazione (M2)

**Fatto**
- Una richiesta aperta si corregge: testi, foto, costo e categoria. Dopo il primo pagamento costo e categoria restano congelati, testi e foto no (AMM-01 AC-04, FR-INT-04). La categoria segue la regola del costo perché decide il capitolo del pagamento.
- Una richiesta approvata non può restare senza storia. Una richiesta chiusa si legge soltanto. Si cancella solo la bozza.
- Il primo pagamento si riconosce dallo stato "sostenuta" (FR-CAR-01): in M3 il pagamento dovrà cambiare lo stato nella stessa transazione.

**Verifica**
- Unit API: 348 su 348. E2e: 81 su 81. Web: 108 su 108, controllo dei tipi pulito.
- Prova nel browser (Chrome automatico, database temporaneo): correzione da aperta e da sostenuta, con costo e categoria bloccati.

**Da decidere**
- Che cosa succede a una richiesta aperta quando il bambino esce dal programma: proposta di riga per il PRD ad Andrea.

**Prossimi passi**
- Chiusura della richiesta all'uscita del bambino, se la riga del PRD è confermata. Poi il rimando al volontario con una nota.

## 26/12/2026 (tredicesima parte) – Richieste chiuse quando il bambino esce dal programma (M2)

**Deciso**
- PRD, AMM-02 AC-04: quando un bambino esce dal programma le sue richieste aperte passano a "chiusa"; le bozze restano ma non si approvano; le già sostenute non cambiano, decide l'amministratore. Correzione minore, versione invariata (3.5).

**Fatto**
- API: l'uscita del bambino chiude le sue richieste aperte nella stessa transazione, con una riga nel registro delle modifiche per ognuna.
- L'approvazione blocca la riga del bambino: se uscita e approvazione arrivano insieme non resta mai una richiesta aperta. Un test lo prova otto volte di seguito.
- Web: il modulo "Non più nel programma" avvisa che le richieste aperte vengono chiuse.

**Verifica**
- Unit API: 348 su 348. E2e: 83 su 83. Web: 108 su 108, controllo dei tipi pulito.
- Prova nel browser (Chrome automatico, database temporaneo): richiesta aperta chiusa, già sostenuta intatta.

**Prossimi passi**
- Rimando della bozza al volontario con una nota (AMM-01 AC-06): serve una colonna nuova, e prima che il volontario abilitato possa preparare le bozze.

## 26/12/2026 (quattordicesima parte) – Bozze preparate dal volontario abilitato (M2)

**Deciso**
- Andrea autorizza a proseguire in autonomia durante la notte: un commit locale per ogni pezzo finito, senza push e senza modifiche al PRD.

**Fatto**
- Il volontario con il permesso "preparare richieste" crea e corregge le bozze e sceglie le foto (AMM-01 AC-01). Approvare e cancellare restano all'amministratore (AC-03); una richiesta approvata il volontario la legge soltanto.
- Vede solo i dati ammessi dall'allegato B del PRD: nome, codice, villaggio ed età del bambino; per una famiglia codice e villaggio. Cognome, data di nascita e genitore o tutore non escono dall'API e non si trovano nemmeno cercandoli.
- Chi prepara le richieste vede le foto pubbliche dei bambini (cap. 13.2), mai le riservate o le nascoste.

**Verifica**
- Unit API: 606 su 606 (il test di visibilità prova anche il nuovo permesso in ogni combinazione). E2e: 85 su 85. Web: 110 su 110, controllo dei tipi pulito.
- Prova nel browser (Chrome automatico, database temporaneo) entrando come volontario.

**Da decidere**
- Il volontario può cancellare una bozza? Il cap. 11.1 lo lascia intendere, ma per ora è solo dell'amministratore.

## 26/12/2026 (quindicesima parte) – Rimando della bozza al volontario con una nota (M2)

**Fatto**
- L'amministratore rimanda una bozza con una nota (AMM-01 AC-06). Nell'elenco compare "Da correggere"; il volontario legge la nota in cima alla bozza, corregge e la rimanda indietro. L'approvazione toglie la nota.
- API: `POST` e `DELETE /api/v1/richieste/{id}/rimando`. Migrazione `nota_rimando`: colonna nuova, vuota per le richieste esistenti.

**Verifica**
- Unit API: 606 su 606. E2e: 86 su 86. Web: 112 su 112, controllo dei tipi pulito. Prova nel browser con amministratore e volontario.

**Da fare sul PC di Andrea**
- Fermare l'API, poi in `apps/api` lanciare `npx prisma generate` e `npx prisma migrate deploy`. Senza la migrazione le pagine delle richieste danno errore. I dati esistenti non cambiano.

**Da decidere**
- Riga del cap. 11.1 del PRD: aggiungere `…/foto` e `…/rimando` accanto a `POST /richieste/{id}/approvazione`.

## 26/12/2026 (sedicesima parte) – La vetrina: dati per ospiti e registrati (M2)

**Fatto**
- API `GET /api/v1/richieste/vetrina` (elenco con filtri per categoria e costo massimo) e `/vetrina/{codice}`: richieste aperte e sostenute negli ultimi 30 giorni (SOS-03 AC-01 e AC-03, FR-SOS-02). La vede chi è entrato, ospiti compresi.
- Escono solo nome, età, titolo, storia, costo, categoria e foto pubbliche. Mai cognome, genitore o tutore, villaggio, data di nascita, né chi ha sostenuto. Senza consenso alla pubblicazione, o dopo la revoca, restano nome, età, categoria e costo (AC-04).

**Errore trovato e corretto**
- Un ospite vero non poteva aprire nessuna foto: il registro degli accessi (NFR-08) accettava solo gli utenti. I test precedenti non lo vedevano perché usavano un utente con il ruolo di ospite. Migrazione `registro_ospiti`: il registro ora indica anche l'ospite.

**Verifica**
- Unit API: 608 su 608. E2e: 91 su 91, con un ospite entrato dal link dell'email. Migrazioni e schema coincidono.

**Da decidere**
- I 30 giorni sono fissi nel codice finché non ci sono le impostazioni (FR-IMP-01).
- Cap. 11: la vetrina usa `/richieste/vetrina`, separata dalla gestione, così i dati interni non possono uscire per errore. Proporre la riga nel PRD.

## 26/12/2026 (diciassettesima parte) – Le pagine della vetrina (M2)

**Fatto**
- Pagina `/vetrina` con schede, filtri per tipo e costo e riquadro "Adotta un giorno" verso il calendario solidale; pagina di ogni richiesta con foto, storia, costo e "Condividi su WhatsApp" (SOS-03 AC-01, AC-03, AC-07). Nel messaggio c'è solo il collegamento, mai il nome del bambino.
- Chi apre il collegamento di una richiesta senza essere entrato può entrare come ospite o accedere, e poi arriva a quella richiesta (AC-02). Il codice della richiesta viaggia nel link dell'email.
- Le foto non si salvano con il menu né trascinandole (AC-09). Una schermata non si può impedire.

**Errore trovato e corretto**
- La prova nel browser ha mostrato che dopo l'ingresso si finiva sull'elenco invece che sulla richiesta, perché Ionic tiene viva la pagina di ingresso. Corretto, con un test.

**Verifica**
- Unit API: 608 su 608. E2e: 91 su 91. Web: 118 su 118. Prova nel browser come ospite, da telefono e da PC.

**Da sapere**
- "Richieste simili" per una richiesta già sostenuta (AC-05): per ora c'è il collegamento alle altre richieste.

## 26/12/2026 (diciottesima parte) – Carrello e preferiti: l'API (M2)

**Fatto**
- `GET/POST/DELETE /api/v1/me/carrello` e `/me/preferiti` per ospiti, simpatizzanti, sostenitori e amministratore; il solo volontario no (cap. 13.2). Ognuno vede solo il suo.
- Il carrello non prenota (FR-SOS-02). Una richiesta sostenuta da altri resta visibile ma esce dal totale (SOS-03 AC-05). Il costo di una richiesta lo mette sempre il server.
- Voci fisse: l'importo è un multiplo del listino, o libero se il listino non c'è; le unità non si salvano (AC-08).
- L'ospite che si registra ritrova il carrello (SOS-01 AC-08). All'uscita il carrello passa nei preferiti (SOS-03 AC-06).
- Migrazione `carrello_senza_doppioni`: la stessa voce sta una volta sola, anche con due clic insieme.

**Errore trovato e corretto**
- Quattro scritture insieme potevano dare un errore 500: Prisma aspettava solo 2 secondi per una connessione al database. Ora aspetta 10 secondi, in tutta l'API.

**Verifica**
- Unit API: 610 su 610. E2e: 97 su 97. Migrazioni e schema coincidono.

**Da decidere**
- Il passaggio nei preferiti avviene quando si preme "Esci". Se la sessione scade da sola il carrello resta com'è: spostarlo toglierebbe il carrello a chi si è appena registrato da ospite.
- L'avviso "una richiesta salvata è stata sostenuta da altri" (FR-SOS-02) si farà con i pagamenti (M3), quando una richiesta diventa sostenuta.

## 27/12/2026 – Voci fisse, carrello e preferiti: le pagine (M2)

**Fatto**
- Nella vetrina "Aiuti sempre disponibili": le voci fisse, con le specie degli animali insieme. "Quanti" calcola l'importo; senza prezzo di listino l'importo è libero (SOS-03 AC-08, FR-CAT-01).
- Pagina "Il tuo carrello" con totale e preferiti. Una richiesta sostenuta da altri mostra "Sostenuto ✓" e "Vedi richieste simili", che apre la vetrina sulla stessa categoria (AC-05).
- L'ospite vede "Registrati per donare" (AC-09). Il solo volontario guarda la vetrina ma non ha il carrello.

**Verifica**
- Web: 123 su 123, controllo dei tipi pulito. Prova nel browser: richiesta e galline nel carrello, richiesta sostenuta da altri, uscita con il passaggio nei preferiti.

**Da sapere**
- Il pagamento non c'è ancora (M3): la pagina lo dice.
- La voce "sostegno della casa famiglia" dovrebbe rimandare al calendario solidale (FR-CAT-01): per ora c'è solo il riquadro "Adotta un giorno". Le categorie non hanno un modo per indicarlo.

## 27/12/2026 (seconda parte) – Notizie e newsletter (M2)

**Fatto**
- L'amministratore pubblica, corregge e cancella avvisi brevi con titolo, testo, collegamento e ultimo giorno (FR-INF-01). Ogni operazione va nel registro.
- Le notizie si leggono nella vetrina, ospiti compresi, e nell'area riservata. La newsletter resta in VERIF!CO: qui c'è solo il collegamento, che deve iniziare con https.

**Verifica**
- E2e: 101 su 101. Unit API: 610 su 610. Web: 126 su 126. Prova nel browser: pubblicata, letta nella vetrina, cancellata.

**Da decidere**
- La foto della notizia (FR-INF-01) manca: oggi ogni foto appartiene a un bambino, con il suo consenso. Per foto generiche serve una tabella o una colonna nuova, da decidere con Andrea.

## 27/12/2026 (terza parte) – Promemoria all'ospite al 5° giorno (M2)

**Fatto**
- Il worker controlla ogni ora, dalle 9 alle 20 ora italiana, e scrive una volta sola a chi è al 5° giorno di accesso (SOS-01 AC-07, FR-REG-05). Non scrive a chi si è registrato, a chi è scaduto e a chi non ha mai aperto il link: quell'indirizzo potrebbe averlo scritto un'altra persona.
- È il primo lavoro a orari fissi: la coda ora ha `pianifica`, che servirà anche per bonifici, crediti ed email riassuntiva.
- Il giorno si cambia con `OSPITE_PROMEMORIA_GIORNO` (5 se manca).

**Verifica**
- E2e: 104 su 104. Unit API: 610 su 610.

## 27/12/2026 (quarta parte) – Schede dei bambini per i volontari (M2)

**Fatto**
- Nuova pagina **Schede dei bambini**: ogni volontario cerca per nome, villaggio, codice del bambino o della famiglia e legge la scheda (FR-RUO-01, cap. 13.2). Vede età, villaggio, distretto, codice della famiglia, scuola, classe, storia e stato; mai cognome, data di nascita, genitore o tutore (Allegato B). Il cognome non si scopre nemmeno cercandolo. Ogni scheda aperta lascia traccia.
- Il volontario con il permesso "aggiorna schede" cambia scuola, classe e storia e aggiunge foto, notizie e pagelle (VOL-02 AC-01, AC-05). Se prova a cambiare l'anagrafica riceve un rifiuto (AC-02).
- Notizie, pagelle e foto riservate il volontario le carica ma non le rilegge (Allegato B, NFR-08): la pagina lo dice, invece di mostrare un elenco vuoto.
- Si vedono solo i bambini con la scheda confermata, cioè con il codice BAM.

**Da decidere**
- Il cognome "se abilitato" al volontario aspetta le impostazioni di visibilità (FR-RUO-04): fino ad allora resta nascosto.
- Il cap. 11.1 del PRD dà al volontario anche la lettura di `/famiglie`. I dati che può vedere (codice, villaggio, distretto, bambini) li trova già qui cercando il codice FAM: serve anche una pagina delle famiglie?

**Verifica**
- E2e: 107 su 107. Unit API: 610 su 610. Web: 129 su 129. Prova nel browser su un database temporaneo, senza errori.

## 27/12/2026 (quinta parte) – Verifica di M2 e controlli automatici

**Fatto**
- Ricontrollata tutta M2 nel browser su un database temporaneo, compresa la ricerca per codice famiglia: nessun errore.
- I controlli automatici su GitHub fallivano dal 25/12: nel loro ambiente mancava `CHIAVE_LINK_FIRMATI`, richiesta dall'API da quando esistono i link firmati alle foto. Aggiunta con un valore di prova.

**Manca**
- L'email riassuntiva giornaliera delle bozze da approvare (regole collegate di AMM-01): non è ancora scritta. Si disattiva dalle impostazioni, che arrivano con M5.

**Verifica**
- Stessi passi dell'API della CI ripetuti in una copia pulita, senza `.env`: unit 610 su 610, e2e 107 su 107, build e avvio riusciti.

## 27/12/2026 (sesta parte) – Risposte di Andrea su M2

**Deciso da Andrea (quaderno)**
- Il volontario cancella le bozze create da lui, finché non sono approvate.
- Il carrello passa nei preferiti anche quando la sessione scade, non solo con "Esci" (SOS-03 AC-06).
- Le notizie possono avere una foto generale (viaggio, villaggio, scuola, casa famiglia): il PRD la prevedeva già (FR-INF-01).
- Per approvare serve la scheda del bambino confermata. Niente pagina delle famiglie per il volontario. L'email delle bozze si fa in M5.

**Fatto**
- Bozze: chi le ha create si legge dal registro delle modifiche; il pulsante compare solo a chi può cancellare.
- Carrello: chi rientra senza altre sessioni aperte lo ritrova nei preferiti. Chi si registra da ospite lo tiene nel carrello (SOS-01 AC-08).
- Foto di una notizia: una sola, JPG o PNG, con link firmato. Chi la carica conferma che non ci sono minori riconoscibili senza consenso, come per i contenuti social senza beneficiario (FR-CON-01). Sostituita o tolta, il file si elimina.
- Migrazione nuova: `20261227100000_foto_notizia`.

**Verifica**
- E2e: 108 su 108. Unit API: 612 su 612. Web: 131 su 131. Prova nel browser su un database temporaneo, senza errori.

## 27/12/2026 (settima parte) – Donazioni con bonifico, credito, adozioni e area del sostenitore (M3)

**Fatto**
- **Bonifico con quietanza** (SOS-02, SOS-05): dati fiscali facoltativi, regola "Come funziona la tua donazione" da accettare, IBAN e causale già pronti, quietanza con importo e data. Senza quietanza: promemoria dopo 7 giorni, annullamento dopo 30.
- **Chi paga per primo** (FR-CAR-01): la richiesta va al primo pagamento registrato; chi arriva dopo riceve il credito solidale.
- **Credito solidale** (SOS-06): si usa con un clic per una richiesta dello stesso tipo e importo; email ogni settimana e avviso prima della scadenza; dopo un mese va alla casa famiglia.
- **Adozioni** (AMM-03, FR-ADO-02, 03, 04): annualità, due promemoria del rinnovo, "non rinnovata", chiusura con data e motivo, riaffido. L'ex padrino vede foto e notizie solo fino alla chiusura.
- **Area del sostenitore** (SOS-07, SOS-08): sostegni, foto e notizie, storico, totale dell'anno, segnalazione di un errore, copia della certificazione.
- Amministratore: pagine Donazioni (quietanza, annullamento, "Da controllare") e Adozioni.
- Migrazione nuova: `20261227120000_donazioni`. Variabili nuove: `ASSOCIAZIONE_IBAN`, `ASSOCIAZIONE_INTESTATARIO`.

**Scelte da confermare (nel quaderno)**
- La casella "È un'adozione" nella categoria: il PRD non dice come si riconosce una richiesta che apre un'adozione.
- Rinnovo: promemoria a dicembre e dal 10 gennaio, "non rinnovata" dal 1° febbraio.
- Più richieste perse nello stesso bonifico: credito per la più costosa, le altre segnalate all'amministratore.
- Quietanza più bassa del dovuto: il sostegno vale e l'amministratore riceve una segnalazione.
- Causale con "-" al posto di "–"; codice fiscale già salvato non modificabile da soli.

**Manca in M3**
- Carta con Stripe (serve l'account di prova), modifica del profilo (SOS-09), padrini storici inseriti a mano (AMM-09).

**Verifica**
- E2e: 128 su 128. Unit API: 633 su 633. Web: 140 su 140. Prova nel browser su un database temporaneo con due sostenitori e l'amministratore, senza errori.

## 27/12/2026 (ottava parte) – PRD 3.7 e codice allineato

**Deciso da Andrea (quaderno e chat)**
- Un credito per ogni richiesta già sostenuta da altri, ognuno con il suo tipo e importo.
- Quietanza più bassa del dovuto: il sostegno vale subito e l'amministratore riceve la segnalazione con la cifra mancante.
- L'amministratore può registrare il bonifico che vede sul conto, anche senza quietanza.
- Chi dona può annullare da solo, finché il pagamento non è registrato.
- Il codice fiscale si cambia da soli, con un'email di avviso. Vale per le donazioni nuove.
- Rinnovo: promemoria il 1° novembre e il 1° dicembre, da pagare entro il 10 dicembre. Chi adotta a novembre o dicembre paga già l'anno dopo.

**Fatto**
- PRD 3.7 (tag `prd-v3.7`) e codice di tutti i punti sopra, con le pagine web.
- Migrazione nuova: `20261227180000_crediti_per_richiesta`. Ogni credito è legato alla sua quota: due crediti dello stesso importo non si confondono.
- Chi a dicembre non ha ancora avuto il primo promemoria riceve solo il secondo, non due email vicine.

**Da confermare**
- VERIF!CO: una donazione con più crediti si esporta quando si chiude l'ultimo. La regola è nel PRD 3.7 come conseguenza dei crediti multipli.

**Verifica**
- E2e: 131 su 131. Unit API: 655 su 655. Web: 143 su 143. Migrazione provata anche con crediti già presenti. Prova nel browser su un database temporaneo, senza errori.

## 27/12/2026 (nona parte) – Pagamento con carta (SOS-04)

**Fatto**
- Si dona e si rinnova l'adozione con carta o Satispay, sulla pagina di Stripe. Il bonifico resta come seconda scelta.
- Finché il pagamento non riesce il gestionale non registra nulla. Le voci scelte viaggiano nei dati del pagamento, con soli codici e importi: nessun nome di bambino e nessun codice fiscale va a Stripe.
- La conferma arriva da tre strade: notifica firmata di Stripe, ritorno di chi ha pagato, controllo ogni 15 minuti. La donazione si registra una volta sola.
- Se un'altra persona paga prima, nasce il credito solidale, con la stessa logica del bonifico.
- Senza chiave la carta è spenta. In sviluppo una chiave vera viene rifiutata.
- In `docker-compose.prod.yml` mancavano IBAN e intestatario: aggiunti insieme alle variabili di Stripe.

**Da fare**
- Prima dell'apertura (M7): il calendario solidale usa lo stesso account Stripe. Controllare che ignori i pagamenti del gestionale; il gestionale ignora già i suoi.

**Verifica**
- E2e: 138 su 138. Unit API: 663 su 663. Web: 145 su 145. Prova nel browser su un database temporaneo, con una pagina di pagamento finta al posto di Stripe.
- Prova con lo Stripe vero in modalità di prova: Andrea ha pagato 180 euro con la carta finta. Il controllo periodico ha registrato la donazione prima del ritorno di chi ha pagato, e al ritorno non si è duplicata. La notifica firmata si prova con Stripe quando il gestionale sarà su un server raggiungibile da internet.

## 27/12/2026 (decima parte) – Profilo del sostenitore (SOS-09)

**Fatto**
- Pagina "Il tuo profilo": nome e cognome, dati per la detrazione, email da ricevere, cambio email, cambio password, verifica in due passaggi, richiesta di cancellazione.
- Cambio email: serve la password. Il link arriva alla nuova email e un avviso alla vecchia; fino alla conferma si entra con la vecchia.
- La richiesta di cancellazione arriva all'amministratore tra le segnalazioni. Chi la manda legge che i dati delle donazioni restano 10 anni.
- Nome, cognome ed email cambiano anche nell'anagrafica di chi dona.

**Scelte da confermare**
- Chi non ha ancora scelto riceve promemoria e novità, ma non la newsletter. Le email di novità e la newsletter non ci sono ancora: per ora il gestionale conserva la scelta.
- Si possono spegnere il promemoria del rinnovo e l'email settimanale del credito. L'avviso che un credito sta per scadere, i promemoria della quietanza e le conferme partono sempre.
- Cambio IBAN con approvazione (AC-03): non fatto. Oggi il gestionale non raccoglie IBAN; arrivano con gli estratti conto (M5). Proposta: farlo allora.

**Verifica**
- E2e: 144 su 144. Unit API: 663 su 663. Web: 151 su 151. Prova nel browser su un database temporaneo, senza errori.

## 27/12/2026 (undicesima parte) – Padrini storici inseriti a mano (AMM-09)

**Fatto**
- Pagina "Padrini storici" per l'amministratore: aggiunge un padrino anche senza email, con quello che si sa del bambino, e lo collega al bambino con la conferma della referente.
- Tre elenchi: padrini senza bambino, tutti i padrini storici, bambini senza padrino.
- Il collegamento crea l'adozione attiva con l'ultimo anno pagato. Se l'anno in corso manca, risulta da pagare.
- La richiesta di adozione del bambino collegato esce dalla vetrina, e una bozza non si può più approvare.
- Il padrino che si registra e conferma la stessa email ritrova il suo bambino. Se il bambino non è ancora collegato, legge "Stiamo ritrovando il tuo bambino".
- Migrazione `20261227210000_padrini_storici`: l'email del sostenitore può mancare (ASS-04).

**Scelte da confermare**
- A chi non ha un account il gestionale non manda email, nemmeno il promemoria del rinnovo: lo segue l'associazione, finché non ci sono gli inviti (FR-STO-02).
- Si collega solo chi ha pagato quest'anno, l'anno scorso o già l'anno prossimo.
- Gli anni passati non diventano donazioni: lo storico arriva con l'importazione da VERIF!CO (M7), così non si conta due volte.

**Resta per M7**
- Importazione da VERIF!CO e degli elenchi per villaggio (AC-01, AC-02 e AC-03).

**Verifica**
- E2e: 151 su 151. Unit API: 665 su 665. Web: 155 su 155. Prova nel browser su un database temporaneo, senza errori.

## 27/12/2026 (dodicesima parte) – Avviso per le richieste salvate (FR-SOS-02)

**Fatto**
- Chi ha una richiesta nei preferiti riceve un'email quando la sostiene un'altra persona, con carta, bonifico o credito solidale. L'email non dice chi è stato.
- Una sola email a persona, anche se le richieste salvate sostenute insieme sono più di una.
- La ricevono gli account attivi e gli ospiti con l'accesso ancora valido.
- Se l'invio non riesce, il pagamento resta registrato lo stesso.

**Scelte da confermare**
- L'avviso segue la preferenza "Novità su chi e cosa sostengo": chi la spegne non lo riceve.
- L'avviso parte quando il pagamento è registrato, non quando qualcuno sceglie il bonifico: l'impegno non prenota la richiesta.
- Non parte quando l'amministratore collega un padrino storico: è un'adozione che c'era già.

**Verifica**
- E2e: 152 su 152. Unit API: 665 su 665. La parte web non è cambiata.

## 27/12/2026 (tredicesima parte) – Inizio di M4: interventi, checklist e prove (VOL-01, FR-INT-03)

**Fatto**
- Pagina "Interventi e prove" per l'amministratore e il volontario che può caricare le prove: gli aiuti pagati, dal più vecchio, con le prove che mancano.
- Ogni voce della checklist si completa con una o più foto o PDF, fino a 20 file alla volta. Con l'ultima prova l'intervento diventa rendicontato.
- Chi ha donato apre il suo aiuto dall'area riservata e vede le prove. Senza il consenso della famiglia vede solo stato e date.
- L'amministratore nasconde o elimina una prova sbagliata: nel registro resta chi l'ha caricata e chi l'ha tolta.
- La checklist si copia nell'intervento quando nasce: cambiarla nella categoria vale solo per gli interventi nuovi.
- Corretto: il padrino di un bambino avrebbe visto anche le prove di aiuti pagati da altri. Ora le vede solo chi ha pagato (FR-VIS-01).
- Migrazione `20261228000000_checklist_intervento`, provata su una copia temporanea del database.

**Scelte da confermare**
- Una categoria senza checklist chiede almeno la "Foto della consegna", altrimenti l'intervento non si chiuderebbe mai.
- Contratto e fattura sono visibili a chi ha donato, come dice FR-INT-03, e possono contenere nomi.
- Il volontario carica le foto ma non le rilegge: le foto riservate le apre solo l'amministratore (FR-FOTO-01).

**Risposte di Andrea nel quaderno**
- Confermate le scelte sui padrini storici, sui promemoria che si possono spegnere e sull'avviso per le richieste salvate (partenza al pagamento, ospiti compresi).
- Newsletter e novità si attivano e si annullano dal profilo: è già così.
- IBAN e detrazione: da chiarire prima di M5.

**Da proporre nel PRD (cap. 12)**
- `prova`: una riga per ogni voce richiesta, con il nome copiato; la prova può non avere ancora contenuti (0..N) e la voce di origine può mancare (0..1).

**Resta in M4**
- Consegne delle voci fisse (FR-INT-08), "Cose da fare" con la presa in carico (VOL-03), collegamento del bot.

**Verifica**
- E2e: 160 su 160. Unit API: 667 su 667. Web: 161 su 161. Prova nel browser su un database temporaneo, senza errori.

## 28/12/2026 – M4: consegne delle voci fisse e "Cose da fare" (VOL-01 AC-04, VOL-03, FR-INT-08)

Lavoro fatto in autonomia, con l'ok di Andrea. I commit sono solo sul suo PC, in attesa della sua conferma.

**Fatto**
- "Registra una consegna": si sceglie che cosa (per esempio i materassi) e a quale famiglia. Tutte le donazioni per quella voce ancora in attesa passano a quella consegna, poi si caricano le foto.
- Chi ha donato per una voce fissa vede "In attesa di consegna" e, dopo, la consegna con le foto. Non vede quale famiglia l'ha ricevuta.
- Una consegna registrata per errore si annulla finché non ha prove: le donazioni tornano in attesa.
- "Cose da fare", dalla più vecchia: aiuti con prove mancanti, bambini senza novità da 6 mesi, richieste da completare. Ogni volontario vede solo i tipi che rientrano nei suoi permessi. Filtri per tipo e villaggio.
- "Prendo in carico": gli altri vedono il nome e non possono prendere la voce; l'amministratore la può riassegnare.
- Ogni mattina il worker libera le voci prese da 30 giorni senza prove nuove e avvisa l'amministratore fra le cose "Da controllare".
- Nessuna migrazione: le colonne c'erano già.

**Scelte da confermare**
- "Prendo in carico" vale solo per gli aiuti con prove mancanti: nel PRD (cap. 12) solo l'intervento ha la presa in carico.
- Il volontario vede fra le cose da fare solo le bozze create da lui; l'amministratore le vede tutte.
- Una prova di un aiuto non conta come aggiornamento del bambino: il padrino non la vede.
- La consegna può farla anche il volontario che può caricare le prove, e la famiglia si cerca senza mostrare il genitore.

**Resta in M4**
- Collegamento del bot (FR-BOT-01…06).

**Verifica**
- E2e: 169 su 169, eseguiti due gruppi alla volta. Con tre gruppi insieme alcuni test superavano il tempo massimo, ogni volta diversi: il PC era troppo carico.
- Unit API: 669 su 669. Web: 168 su 168. Prova nel browser su un database temporaneo, 7 controlli su 7.

## 28/12/2026 – M4: la parte del gestionale per il bot (FR-BOT-01…06, VOL-01, VOL-02, VOL-04)

Lavoro fatto in autonomia, con l'ok di Andrea. I commit sono solo sul suo PC, in attesa della sua conferma. Il bot vero non è stato toccato: le prove usano un bot finto.

**Fatto**
- "Collega Telegram" nel profilo di volontari e amministratori: un codice che vale 10 minuti e una volta sola, da scrivere nel bot. Si scollega dal profilo o, per l'amministratore, dalla scheda utente, con effetto immediato.
- "Bot social" per l'amministratore: crea il codice di accesso (token) del bot. Si vede una volta sola, nel database ne resta solo l'impronta e rifarlo ferma quello di prima.
- Il bot può chiedere: i permessi del volontario, le categorie con prezzo e checklist, i beneficiari adatti a quel tipo di invio, i consensi, gli aiuti con prove mancanti.
- Il bot può consegnare i tre tipi di invio: l'aiuto consegnato completa la prova e chi ha donato la vede; la richiesta diventa una bozza da approvare, con le foto pubbliche in ordine; l'aggiornamento mette foto, pagelle e notizie nella scheda.
- Ogni testo della referente resta sotto la sua foto, e il padrino lo legge.
- Un invio si salva tutto o niente. Ripetuto con la stessa chiave non crea doppioni. Se è rifiutato, il bot riceve il motivo e l'amministratore trova un avviso fra le cose "Da controllare".
- Migrazione `20261229000000_collega_telegram`: aggiunge solo un tipo di codice usa e getta.

**Scelte da confermare**
- Se il volontario risponde che ci sono informazioni sulla salute, tutti i testi dell'invio vanno nel campo sanitario, anche quelli sotto le foto. Senza il consenso non si registra nessun testo, le foto sì, e il bot lo dice.
- Senza il consenso alla pubblicazione le foto si salvano come riservate, anche se scelte per i social.
- La ricerca del bot usa nome del bambino, codice e villaggio, mai il genitore: il volontario non lo può vedere (FR-RUO-04).

**Da decidere**
- "Nessuno di questi: è nuovo" (FR-BOT-05) non c'è ancora: per creare un bambino servono famiglia, data di nascita e villaggio.

**Resta in M4**
- La modifica del bot vero, con il suo token e l'ambiente di prova (DIP-03, DIP-04, DIP-08).

**Verifica**
- E2e: 182 su 182. Unit API: 673 su 673. Web: 171 su 171. Prova nel browser con il bot finto su un database temporaneo, 12 controlli su 12.

**Chiusura della sessione**
- Con l'ok di Andrea: copia del database, migrazione applicata sul suo PC (dati invariati), tutto su `main` e su GitHub, controlli verdi.
- Il primo controllo su GitHub era rosso per un falso allarme di un test: cercava "2018" e lo trovava nell'orario di scadenza di un link. Test corretto.

**Da dove si riprende (PRD: M4, DIP-08; prima DIP-03 e DIP-04)**
1. Andrea crea con BotFather un bot Telegram di prova, separato da quello in uso. Il token non va in chat, nel quaderno o nella repository.
2. Si collega una copia di prova del bot al gestionale (FR-BOT-01…06, contratto nel cap. 11.5).
3. Restano da leggere le risposte di Andrea alle 4 domande sul bot nel quaderno.

## 28/12/2026 (seconda parte) – M4: il bot collegato al gestionale (FR-BOT-01…06, FR-CON-01, FR-RUO-01, VOL-01, VOL-02, VOL-04)

Il bot di prova è una copia separata: quello in uso dall'associazione non è stato toccato. Le modifiche al bot stanno nella sua repository (`social_effata`), ramo `feature/collegamento-gestionale`, solo sul PC di Andrea. L'ultima parte (foto riservate chiuse, accesso, pagelle e PDF) è fatta in autonomia, con il suo ok.

**Fatto nel bot**
- `/collega`, tipo di invio e categorie lette dal gestionale; ricerca del bambino o della famiglia, sempre con la conferma di una persona.
- Consenso controllato alla conferma del bambino, prima di `/genera`, subito prima di pubblicare e quando si pubblica una bozza Facebook. Se il gestionale non risponde, non si pubblica.
- `/invia` manda solo al gestionale, `/genera` pubblica e poi consegna. Se il gestionale è spento l'invio resta in coda e si ritenta ogni 10 minuti.
- Foglio provini: si toccano le foto per i social nell'ordine della storia, le altre restano riservate. Fino a 20 foto per invio, al massimo 10 sui social. "Rispondi" su una foto le lega il testo.
- Pagelle e PDF: vanno solo nel gestionale, mai sui social.
- Chi non è collegato, o è disattivato, non può fare niente. Report e promozioni solo per l'amministratore, bozze Facebook solo per chi può pubblicare sui social.

**Fatto nel gestionale**
- Le categorie per il bot dicono se sono un'adozione.
- Il volontario riapre le foto che ha caricato lui, anche le riservate (PRD 3.8), dalla scheda del bambino e da quella dell'aiuto. Non può nasconderle o eliminarle.

**Difetti corretti**
- Bot: due foto arrivate nello stesso istante potevano prendere lo stesso nome e sovrascriversi. Il bot in uso ha ancora questo difetto.
- Test: `bot.e2e` falliva quando girava dopo `sostegni.e2e`, per il nome di un villaggio finto.

**Scelte da confermare**
- Il volontario non rilegge notizie, pagelle e documenti che ha caricato: FR-FOTO-01 parla solo di foto.
- Se il gestionale è spento, chi il bot aveva già riconosciuto può continuare a preparare il materiale, ma non pubblicare bozze o chiedere report.
- Se la didascalia di una foto contiene "pagella", il bot chiede se lo è davvero.

**Da decidere**
- Prezzi scritti nelle immagini delle Storie, diversi dal gestionale di prova: carrozzina 200 € e 250 €, casa famiglia 500 € e 180 €.

**Resta in M4**
- Prova di Andrea con il Telegram vero.
- Segnalazione all'amministratore quando un aiuto consegnato non trova nessun intervento pagato (VOL-01, scenari alternativi).
- Nome letto dal messaggio e testo per la vetrina scritti dall'AI (FR-BOT-04, FR-BOT-05): serve la chiave Anthropic (DIP-04).
- Passaggio al bot in uso, da concordare con l'associazione (DIP-03, DIP-08).

**Verifica**
- Bot: 165 su 165. Giri completi su copie temporanee del gestionale, con Telegram e AI finti: l'ultimo 20 passaggi su 20.
- Gestionale: unit API 1186 su 1186, web 171 su 171, e2e 183 su 183 in due gruppi (113 e 70).

## 29/12/2026 – M4: segnalazione quando un aiuto consegnato non risulta pagato (VOL-01, FR-BOT-06)

**Fatto**
- Bambino senza aiuti pagati in attesa di prove: le foto vanno nella scheda come aggiornamento, come prima, e ora l'amministratore trova una segnalazione in "Da controllare". Il riepilogo del bot lo dice al volontario prima dell'invio.
- Famiglia senza aiuti pagati: l'invio si ferma, come prima, e viene registrato come rifiutato, con la segnalazione.
- È il gestionale a verificare che non ci siano aiuti pagati. Lo stesso caso non crea segnalazioni doppie finché la prima è aperta. Nel testo ci sono il codice e il nome del volontario, mai quello del bambino.
- In un aggiornamento il bot chiede di ogni PDF se è una pagella. Se non lo è (per esempio una ricevuta) non lo manda, perché nella scheda lo vedrebbe il padrino, e dice di darlo all'amministratore.

**Da confermare**
- Per il bambino serve anche il permesso di aggiornare le schede: chi può solo caricare le prove riceve un rifiuto, segnalato all'amministratore.

**Resta**
- Foglio provini, "Rispondi" su una foto, richiesta di aiuto e prove di un aiuto pagato sono provati con Telegram e AI finti (8 passaggi su 8). Con il Telegram vero si proveranno nell'uso reale: decisione di Andrea.

**Verifica**
- Bot 167 su 167; gestionale: unit API 1186, web 171, e2e 185 su 185. Codice vero del bot provato su una copia del gestionale, con il bambino e con la famiglia. Domanda sui PDF: giro di 10 passaggi con Telegram e AI finti, tutti riusciti.
- Prima prova di Andrea con il Telegram vero, da Telegram Web: due invii arrivati nella scheda di Grace (bambina finta), una foto e una pagella in PDF, tutte e due riservate.

## 29/12/2026 – M5: vista d'insieme, scadenze e ricerca (AMM-07, FR-DASH-01, FR-REP-01, FR-REP-02)

Si comincia M5 dalle parti che non aspettano dati dall'associazione.

**Fatto**
- Vista d'insieme: i numeri di FR-DASH-01, ognuno con il suo elenco e il file CSV per Excel. Il conto e l'elenco usano la stessa condizione, quindi non possono dire cose diverse (NFR-17). Il volontario vede solo i numeri operativi, senza importi e senza elenchi.
- Le donazioni in cui le voci non fanno il totale pagato compaiono come "Donazioni che non tornano" (AMM-07 AC-04).
- Scadenze: estratto conto del mese scorso, bonifici promessi, crediti, richieste ferme, adozioni da rinnovare e non rinnovate.
- Ricerca per nome, email, codice fiscale o IBAN (per i beneficiari nome o codice) e situazione completa della persona in una pagina.

**Scelte**
- Il periodo parte dal 1° gennaio e i giorni cominciano a mezzanotte in Italia.
- Un ospite che chiede il link più volte conta una volta sola.
- Della Cassa sostegno si vedono solo le entrate: le uscite restano in VERIF!CO.
- I crediti in scadenza sono tutti quelli attivi, dal più vicino: durano solo un mese.
- Di donazioni, aiuti, crediti ed email di una persona si vedono gli ultimi 100.

**Difetto trovato e corretto**
- Nella nuova ricerca "%" e "_" valevano come "qualsiasi testo". La ricerca degli utenti, che c'era già, ha ancora questo comportamento.

**Resta in M5**
- Impostazioni modificabili dall'amministratore (AMM-08, FR-IMP-01) ed email giornaliera delle bozze.
- File CSV e filtro per periodo anche negli elenchi che c'erano già.

**Deciso da Andrea**
- Importazione dell'estratto conto, abbinamento dei bonifici e file per VERIF!CO si fanno alla fine, come extra: per un po' l'associazione continua a mano. DIP-01 e DIP-12 non sono più urgenti. Il PRD è aggiornato con la v3.9.

**Verifica**
- Unit API 1191 su 1191, web 176 su 176, e2e 194 su 194 in due gruppi (118 e 76). Pagine aperte in Chrome su una copia dei dati di prova, con amministratrice e volontaria: nessun errore.

## 29/12/2026 – PRD v3.9 e conferma a mano dei bonifici (AMM-04 AC-10, FR-DON-02)

**Fatto**
- PRD v3.9, approvato da Andrea: estratto conto, file mensile del calendario solidale e file per VERIF!CO sono un extra finale (cap. 17.2).
- L'amministratore conferma un bonifico dichiarato quando lo vede sul conto. Prima un bonifico poteva diventare "confermato" solo con l'importazione, che non c'è ancora. Dopo la conferma la donazione non si annulla più, e la pagina lo dice prima.
- Tolto dalle Scadenze il promemoria dell'estratto conto: torna con l'importazione.

**Da ricordare**
- AMM-04 e AMM-06 sono storie principali del PRD validato: conviene avvisare il docente che si fanno per ultime.

**Verifica**
- Unit API 1190 su 1190, web 177 su 177, e2e 194 su 194 in due gruppi (118 e 76).

## 29/12/2026 – M5: impostazioni, email giornaliera e file per Excel (AMM-08, FR-IMP-01, FR-RUO-04, FR-REP-01)

**Fatto**
- Impostazioni: l'amministratore cambia da solo giorni, scadenze e regole, che prima erano fissi nel codice. Ogni modifica va nel registro; un valore che non sta in piedi viene rifiutato con la spiegazione sotto il campo.
- Testi delle email modificabili, con le parole tra graffe che il gestionale sostituisce, e ritorno al testo originale.
- Email delle 8:00 agli amministratori con le bozze da approvare: solo tipo di aiuto e data, nessun nome.
- Periodo e file CSV negli elenchi di donazioni, adozioni, richieste e aiuti. Le richieste si filtrano anche per tipo di aiuto. Il file lo scarica solo l'amministratore.

**Scelte**
- Al sostenitore si mostra l'inizio della storia del bambino, non tutta: si cambia dalle impostazioni.
- Accorciare la scadenza dei bonifici vale anche per gli impegni già aperti; la durata di crediti e accessi degli ospiti vale solo per quelli nuovi.
- La durata dell'accesso degli ospiti non si legge più dal file `.env`.
- Le adozioni si filtrano per giorno di inizio, le richieste per giorno di creazione, gli aiuti per giorno di pagamento.

**Resta**
- Le donazioni si filtrano per stato e periodo, non ancora per tipo di aiuto.
- Bambini, utenti e padrini non hanno periodo e file nella loro pagina: i file di bambini e persone si scaricano dalla vista d'insieme, divisi per situazione.

**Verifica**
- Unit API 1242 su 1242, web 182 su 182, e2e 210 su 210 in due gruppi (129 e 81). Pagine provate in Chrome su una copia dei dati di prova: nessun errore.

## 29/12/2026 – App installabile e prime verifiche di M6 (NFR-01, NFR-05, NFR-09, NFR-10, NFR-11, NFR-20)

**Fatto**
- App installabile sul telefono (M1), con una pagina che spiega quando manca la rete. Sul telefono non si salvano dati personali.
- Le pagine si scaricano quando si aprono, e i componenti di Ionic mai usati restano fuori: il file principale passa da 379 a 283 KB compressi.
- Pulizia automatica ogni notte: ospiti mai registrati dopo 6 mesi, sessioni e link scaduti dopo 12 mesi, bambini usciti da 10 anni resi anonimi (via nome, foto, storia e note sanitarie; restano codice e aiuti). Le donazioni non si toccano.
- Testi di almeno 16 px anche in pulsanti, etichette e aiuti dei campi; corretto l'unico errore WCAG trovato.

**Misure, sul PC di sviluppo**
- Carico, su una copia con 4.000 bambini, 50.000 foto, 3.000 sostenitori e 15.000 donazioni. Con 100 persone in 20 secondi il 95% delle risposte dell'API arriva entro 0,15 s; con 50 persone nello stesso istante entro 1,9 s.
- Bot, 5 volontari insieme: il 95% entro 0,22 s (limite 1 s).
- Rete 3G simulata, prima apertura: benvenuto 2,5 s e vetrina 2,8 s a 1,6 Mbit/s (limite 3 s). A 0,4 Mbit/s servono 7-8 s.
- Accessibilità con axe-core: 15 indirizzi dei sostenitori, su telefono e PC, senza violazioni WCAG 2.1 A e AA. Il controllo automatico non sostituisce la prova con le persone.

**Limiti**
- Le misure vanno ripetute sul server vero, che è diverso da questo PC. Il tempo di caricamento delle foto non è misurato.
- Il file CSV di 15.000 donazioni richiede 6 secondi.
- Le pagine di dettaglio di un sostegno e di una donazione non sono ancora state controllate con axe-core.
- L'icona dell'app è provvisoria.

**Da decidere**
- Quando un bambino diventa anonimo restano i dati della famiglia (tutore, villaggio, modulo di consenso): il PRD non dice che cosa farne.

**Resta di M6**
- Collezione Postman con i casi negativi, eseguita a ogni push; axe-core nei controlli automatici; copie fuori dal server e prova di ripristino; collaudo con le persone.

**Verifica**
- Unit API 1246 su 1246, web 184 su 184, e2e 213 su 213 in due gruppi (129 e 84).

## 29/12/2026 – Collezione Postman con i casi negativi (NFR-12, cap. 11.4)

**Fatto**
- Collezione in `postman/`, ricavata dalla specifica OpenAPI: tutte le 161 chiamate, più i test. Sono 38 letture principali, 144 rotte protette che rifiutano chi non è entrato e 37 casi negativi del capitolo 5.
- Newman la esegue a ogni push. Il controllo fallisce anche se l'API cambia e la collezione resta indietro.
- I dati di prova si creano da soli e solo su un database senza utenti.

**Casi negativi non compresi**
- AMM-04 AC-06, AMM-05 AC-05, AMM-06 AC-06 (extra finale) e quelli dei soci: le funzioni non ci sono ancora.
- SOS-04 AC-02 (pagamento rifiutato o abbandonato), VOL-02 AC-07 e VOL-04 AC-05 dipendono da Stripe e dal bot: stanno negli altri test. Quello di SOS-04 AC-02 era coperto solo in parte: aggiunto un test e2e completo.

**Da sapere**
- Per interventi e bambini di altri il gestionale risponde 404 "non trovato", non 403 come scrive il cap. 14.3: così non si scopre nemmeno che esistono.

**Difetto trovato e corretto**
- L'invio delle 13:03 è fallito nei controlli di GitHub: un test nuovo contava anche i dati più vecchi creati da altri test. In locale non si vedeva, perché i test giravano in due gruppi con database separati. Il programma era giusto. Prima di un invio ora si provano anche con un database solo.

**Verifica**
- Postman 454 controlli su 454; e2e 214 su 214 con un database solo.

## 29/12/2026 – Accessibilità controllata a ogni push (NFR-10, cap. 14.3)

**Fatto**
- Prove in `apps/web/accessibilita/` con axe-core dentro Playwright: 22 pagine del pubblico e del sostenitore, su telefono e computer. Controllano WCAG 2.1 AA, testi di almeno 16 px e che niente scorra di lato.
- Ci sono anche le pagine di dettaglio mai provate prima: bambino sostenuto, aiuto, donazione e credito.
- In GitHub è un controllo a parte, con un suo database e i dati finti della collezione Postman.

**Difetto trovato e corretto**
- Nella pagina iniziale lo stato del server era scritto a 14 px.

**Limiti**
- Le pagine del bambino e dell'aiuto sono provate senza foto. I controlli automatici non sostituiscono la prova con tre sostenitori sopra i 60 anni.
- Le pagine dell'amministrazione non sono comprese: il PRD chiede quelle dei sostenitori.

**Verifica**
- Guastando apposta i colori, la prova segnala l'errore. Senza guasto: accessibilità 4 su 4, Postman 454 su 454, test web 184 su 184.
- I controlli di GitHub sull'invio precedente (24d1f28) sono tutti verdi.

## 29/12/2026 – Copie di sicurezza e prova di ripristino (NFR-04, cap. 13.3 e 16)

**Fatto**
- Copia notturna nel worker: database e file insieme, cifrati con restic, 30 copie giornaliere. Un secondo tentativo dopo un'ora, poi email ad amministratori e sviluppatore. Resta spenta finché manca lo spazio su Backblaze.
- `rilascio/ripristina.sh`: elenco delle copie e ripristino, anche su un server di prova con il worker spento.
- `rilascio/prova-ripristino.sh`: un server con dati finti fa la copia e si perde, uno vuoto la ripristina, poi si confrontano tutti i dati e i file. Si ripete a ogni push.

**Difetti trovati e corretti**
- Nell'immagine per il server il programma non poteva scrivere nella cartella dei file: foto, moduli di consenso e quietanze non si sarebbero salvati. Riguarda anche le immagini v0.1.0 e v0.2.0.
- La coda considerava interrotto ogni lavoro oltre il minuto: per la copia ora sono due ore.

**Verifica**
- Ripristino sul PC in circa 1 minuto con pochi dati: database identico e 42 file su 42. La soglia di 4 ore va misurata sul server vero.
- Test unitari 1252 su 1252, e2e 214 su 214.

**Aperto**
- Con il PC molto carico (prova di ripristino e due gruppi di e2e insieme) tre test su pagamenti e crediti hanno avuto un errore 500. Da soli passano, e con un database rallentato apposta il test della carta non lo riproduce: causa non trovata. Da riguardare nel test di carico sul server.
- Se il worker è spento non parte né la copia né l'avviso. Manca anche il controllo di disco e memoria oltre l'80% (cap. 16).
- Il file `.env` del server non è nelle copie: i segreti vanno nel gestore di password dell'associazione.

## 29/12/2026 – Avvisi su disco, memoria e worker fermo (cap. 15 e 16)

**Fatto**
- Ogni ora il worker misura disco e memoria del server. Oltre l'80% per una settimana intera avvisa amministratori e sviluppatore, poi una volta a settimana.
- Nuovo indirizzo `GET /api/v1/salute/lavori`: risponde 503 se il worker non dà segni di vita da più di due ore e mezza. È separato da `/salute`, così un rilascio non torna indietro per questo. L'avviso lo manda UptimeRobot, perché con il worker spento il gestionale non può spedire email.

**Risposte di Andrea nel quaderno** (confermano come funziona già)
- Il volontario vede solo le richieste da completare create da lui; l'amministratore tutte.
- Una consegna vale per una famiglia sola e prende tutte le donazioni in attesa.
- La foto di un aiuto non conta come novità del bambino.

**Aperto**
- Il nuovo indirizzo va scritto nel PRD (cap. 11.1 e 16), se Andrea è d'accordo.
- UptimeRobot si configura quando il gestionale è sul server.

**Verifica**
- Unitari 1262, e2e 215, web 184, Postman 456 controlli, prova di ripristino con il worker che misura il server: tutti superati. Verdi anche i controlli di GitHub sulle copie (d644e2a).

## 29/12/2026 – PRD v3.10: decisioni dopo M5

**Decisioni di Andrea**
- Quando nessun figlio è più nel programma e l'ultimo è uscito da 10 anni, si cancellano genitore o tutore, villaggio e modulo di consenso della famiglia (NFR-09).
- Il limite di 3 secondi vale per un 3G da 1,6 Mbit/s (NFR-11).
- Chi chiede un dato di un altro riceve "non trovato" (404), non "vietato" (403) (cap. 11.2, 13.2 e 14.3).
- L'indirizzo `/salute/lavori` è nel PRD (cap. 11.1 e 16).
- Le donazioni si filtrano anche per tipo di aiuto: il PRD lo chiedeva già (FR-REP-01).

**Fatto**
- Pulizia notturna estesa alle famiglie. Vanno via anche le foto e le storie della famiglia, perché mostrano i bambini. Restano codice, distretto e aiuti.
- Donazioni, quietanze, pagamenti, crediti e rinnovi di altri rispondevano ancora "vietato": ora "non trovato", con lo stesso messaggio di un dato che non esiste. Foto e schede dei bambini lo facevano già.
- Filtro per tipo di aiuto nell'elenco delle donazioni e nel file CSV. Trova voci fisse, richieste, consegne e rinnovi. Le adozioni dei padrini storici, che non hanno una richiesta, compaiono nei tipi segnati come adozione.

**Aperto**
- Una famiglia aiutata ancora dopo l'uscita dell'ultimo figlio diventa anonima lo stesso, passati i 10 anni. Se deve restare, va aggiunto al PRD.
- Manca il logo quadrato per l'icona dell'app (almeno 512 × 512).

**Verifica**
- Unitari 1262, e2e 217 con un database solo, web 185, Postman 458 controlli, accessibilità 4 su 4: tutti superati.

## 29/12/2026 – PRD v3.11: famiglie ancora aiutate

**Decisione di Andrea**
- I dati della famiglia si cancellano quando sono passati 10 anni sia dall'uscita dell'ultimo figlio sia dall'ultimo aiuto (NFR-09).

**Fatto**
- Pulizia notturna aggiornata. L'ultimo aiuto è la data più recente fra pagamento e rendicontazione. Se la famiglia ha una richiesta in catalogo o già sostenuta ma non chiusa, non si cancella niente.
- PRD v3.10 e codice collegato inviati a GitHub, controlli verdi.
- Nel quaderno c'è l'elenco di cosa serve per pubblicare sul server e di chi lo fa.

**Aperto**
- Bloccano la pubblicazione: sottodominio (DIP-06), sicurezza del server (Allegato C), chiave di Brevo (DIP-05).

**Verifica**
- Unitari 1262, e2e 217: tutti superati.

## 29/12/2026 – Il gestionale è già online dal 24 dicembre

**Scoperto**
- https://gestionale.effataitalia.it risponde con la versione 0.2.0, rilasciata da GitHub il 24/12. Il diario di quel giorno non lo riportava, e gli elenchi successivi davano la pubblicazione ancora da fare.
- Già pronti: sottodominio (DIP-06), certificato, collegamento fra GitHub e server. La chiave di Brevo esiste già.
- Il server accetta solo chiavi SSH. Quella del PC Windows non vale più.

**Aperto**
- Per la prossima versione serve `CHIAVE_LINK_FIRMATI` nel `.env` del server: senza, il rilascio si ferma e resta attiva la 0.2.0.
- La 0.2.0 non può scrivere foto e documenti: corretto nel codice, da portare online.
- Al primo accesso dal Mac: confermare chi ha chiuso gli accessi e ridare l'ingresso al PC Windows.

## 29/12/2026 – Memoria della versione nuova (cap. 15)

**Misura sul PC**, con docker-compose.prod.yml, i limiti del server e dati finti (4.000 bambini, 50.000 foto, 15.000 donazioni):

| Momento | API | Database | Worker | Web | Totale |
| --- | --- | --- | --- | --- | --- |
| Fermo | 78 MB | 93 MB | 56 MB | 5 MB | 231 MB |
| 100 persone in 20 secondi | 175 MB | 101 MB | 57 MB | 5 MB | 338 MB |
| Foto grandi, tre alla volta | 185 MB | 109 MB | 58 MB | 5 MB | 357 MB |
| Elenchi e file CSV completi dell'amministratore | 512 MB | 127 MB | 60 MB | 5 MB | 704 MB |

- 1.668 richieste, nessun errore e nessun container fermato.
- Per la memoria il piano attuale (4 GB) sembra bastare. La misura non dice niente sul processore: il server ne ha uno solo, il PC quattro.

**Aperto**
- Il server è condiviso e fragile: circa 65 modifiche insieme al sito WordPress hanno fermato per poco il suo database. Prova di carico solo in un orario concordato.

**File CSV più leggeri (FR-REP-01)**
- Si leggono a blocchi di 500 righe invece che tutti insieme, e il convertitore delle date è uno solo.
- Stessa misura di prima: l'API scende da 512 a 125 MB, il totale da 704 a 298 MB. Nessun errore su 1.668 richieste.
- Il file parte solo quando è completo: un errore a metà non lascia un file tagliato.
- Una prova nuova controlla che un elenco di 1.001 righe arrivi intero, senza righe saltate o doppie.

**Server**
- Il 29/12 la console mostrava lo spegnimento completo del server. Alle 23:36 sito e gestionale rispondevano di nuovo. Causa da controllare in hPanel.

**Pronto per il giorno del Mac (cap. 16)**
- Nuovo `rilascio/configurazione-server.sh`: dice quali voci del file .env ci sono e quali mancano, senza mostrare i valori, chi può entrare nel server e gli ultimi spegnimenti.
- Da solo non cambia niente. Con `aggiungi` crea CHIAVE_LINK_FIRMATI, dopo una copia del file, e solo se manca.
- Provato su Ubuntu 24.04 in Docker; sul server vero non è ancora stato usato.

## 30/12/2026 – Il server si controlla da GitHub, senza Mac (cap. 16)

- GitHub entra ancora nel server con la chiave dell'utente deploy: nuovo flusso "Controllo server", avviato a mano.
- Primo controllo, in sola lettura: fra le voci obbligatorie manca solo CHIAVE_LINK_FIRMATI. La chiave Brevo e il mittente ci sono.
- Mancano le voci delle copie di sicurezza esterne (COPIE_*), l'IBAN, Stripe e l'email dello sviluppatore: quelle funzioni restano spente.
- Il flusso ora ha anche la scelta "aggiungi": usata il 30/12, CHIAVE_LINK_FIRMATI è sul server. Un secondo controllo lo conferma.

**Chiarito**
- Lo spegnimento del 29/12 era di Andrea. Il controllo in sola lettura (scelta "accessi") non mostra accessi con terminale dalla rete dopo il 24/12.

**Errore 500 sui pagamenti a server carico: trovato e corretto (NFR-01)**
- Prisma annullava ogni operazione più lunga di 5 secondi. Riprodotto con un database molto rallentato: "5202 ms passed".
- Ora il limite è 20 secondi. Se il database non risponde in tempo, la persona legge "Il server è molto occupato. Riprova fra un minuto." invece di un errore generico.
- Con lo stesso rallentamento passano tutti i test di donazioni e carta.

**Prova generale del rilascio sul PC (cap. 16)**
- Con lo script vero: installazione della 0.2.0, una versione guasta apposta, poi la versione nuova.
- La versione guasta è stata tolta da sola ed è tornata la 0.2.0, che funziona anche con il database già aggiornato. Poi la versione nuova è partita in 28 secondi, con i dati al loro posto.
- Le 9 migrazioni passano anche con dati in 23 tabelle su 39; le altre 16 erano vuote.

**Bot: dati dei sostenitori (FR-BOT-07)**
- Con `DATI_SOSTENITORI=no` il bot non chiede più nome, provincia ed email e non manda ringraziamenti. Per ora resta acceso come prima: si spegne prima dell'apertura (M7).
- Resta da fare con i dati veri, in M7: portare nel gestionale gli indizi già raccolti e cancellarli dal bot.
- Test del bot: 171 su 171. Gestionale: 1263 unitari e 218 e2e.

## 30/12/2026 – Pubblicata la versione 0.3.0 (cap. 16)

- Snapshot del server fatto da Andrea alle 10:37, poi etichetta v0.3.0: controlli verdi, 9 migrazioni applicate, tutti i servizi sani.
- Controllato da fuori: pagina iniziale, app installabile e API rispondono; senza accesso i dati restano chiusi (401). Il sito WordPress funziona.
- Il primo collegamento di GitHub al server è scaduto, il secondo è riuscito: da tenere d’occhio.
- Tolto dalla pagina iniziale il riquadro tecnico "Collegamento con il server", che era provvisorio: andrà online con la prossima versione.

**Prossimi passi**
- Bottone "Area riservata" sul sito.
- Copie di sicurezza esterne prima di inserire dati veri.

## 30/12/2026 – Copie di sicurezza esterne: spazio creato, chiavi da mettere (NFR-04)

- Pubblicata anche la 0.3.1, con la pagina iniziale pulita.
- Spazio Backblaze creato da Andrea nella regione europea (EU Central): privato, cifrato, senza blocco degli oggetti, con la sola ultima versione dei file. Le 30 copie le conserva il gestionale.
- Il flusso "Controllo server" ha la nuova scelta "accendi-copie": porta sul server i segreti di GitHub, fa subito una copia e la rilegge. Se qualcosa non va rimette la configurazione di prima.
- Provato sul PC con uno spazio finto: chiave sbagliata, password sbagliata, valori giusti e ripetizione.

**Copie accese (30/12/2026, 17:55)**
- Andrea ha creato la chiave limitata allo spazio e ha messo i tre segreti in GitHub; password e chiave sono nel gestore di password.
- Prima copia riuscita e riletta: database leggibile, 51 tabelle. Sul server non c'erano ancora file caricati, quindi la rilettura dei file è provata solo sul PC.
- Dopo l'accensione gestionale e sito rispondono. La copia parte ogni notte all'1:30.

**Prossimi passi**
- Verificare la prima copia notturna, poi togliere i tre segreti da GitHub.
- Ripristino completo di prova, con misura del tempo.

## 30/12/2026 – Controllo della disponibilità con UptimeRobot (NFR-03)

- Andrea ha creato l'account gratuito dell'associazione e due controlli ogni 5 minuti: `/api/v1/salute` (gestionale, database e coda) e `/api/v1/salute/lavori` (worker). Gli avvisi arrivano per email.
- Il primo risulta attivo; il secondo è appena stato creato.

**Prossimi passi**
- Provare che l'email di avviso arrivi davvero.

## 30/12/2026 – Dal bot alla vetrina, provato con dati finti (AMM-01, SOS-03, FR-CON-01)

- Giro completo sul PC con il codice del bot e disegni al posto delle foto: bozza, approvazione, vetrina. La foto riservata non esce; senza consenso si vedono solo nome, età e costo.
- La bozza che arriva dal bot ha un titolo proposto, per esempio "La scuola di Grace". Per una famiglia non c'è mai un nome.
- In vetrina, dove manca il consenso, c'è un cuore al posto del riquadro grigio.
- Test: 1264 unitari e 187 del sito; e2e di bot, richieste e vetrina 32 su 32.
- Informativa del sito confrontata con la bozza del gestionale: servono due testi separati. Punti da aggiungere e decisioni sono nel quaderno, scheda "Privacy" (DIP-14).

## 30/12/2026 – PRD v3.12: porta chiusa prima dell'apertura (FR-REG-07)

- Andrea vuole provare il percorso vero (bot, vetrina, contenuti) sul gestionale online prima di aprirlo. Fino a ieri chiunque poteva registrarsi o entrare come ospite.
- Il gestionale ora parte chiuso: entrano gli amministratori e le email invitate, da Impostazioni → Chi può entrare. Il controllo sta dove si aprono e si rinnovano le sessioni, quindi vale per ogni ingresso.
- Chi non è invitato riceve la risposta di sempre, ma non nasce nessun account e non parte nessuna email.
- Prova con dati reali: prima foto senza persone, poi 2 o 3 famiglie con il sì della presidente (DIP-07) e il modulo firmato (DIP-14).
- Grafica: tre proposte da confrontare nella vetrina di prova. Si aspetta la scelta di Andrea.
- Prossimi passi: pubblicare la porta chiusa, bottone "Area riservata" sul sito, bot di prova collegato al gestionale online.

## 31/12/2026 – Pubblicata la 0.4.0: gestionale online a porta chiusa (FR-REG-07)

- Prima dell'invio ripetuta l'accessibilità, 4 su 4. Su GitHub tutti i controlli verdi.
- Il primo aggiornamento del server non è partito: GitHub non è riuscito a collegarsi. Il server non era stato toccato e la 0.3.1 ha continuato a funzionare. Ripetuto l'ultimo passaggio, è andato a buon fine.
- Online: `/auth/apertura` risponde "chiusa", la pagina iniziale lo spiega, gestionale, worker e sito rispondono.
- Ora i collegamenti al server fanno cinque tentativi. Nel "Controllo server" c'è la scelta "copie", in sola lettura, che elenca le copie esterne.

- La copia notturna è partita da sola all'1:30: nell'archivio esterno ci sono due copie (NFR-04).
- Sul sito effataitalia.it c'è la voce di menu "Area riservata", che porta al gestionale. Dai 1366 pixel in su il menu resta su una riga; sotto, qualche voce va a capo.

**Prossimi passi**
- Andrea toglie da GitHub i tre segreti delle copie.
- Bot di prova collegato al gestionale online, con foto senza persone.

**Bot di prova collegato al gestionale online**
- Il gestionale accetta il codice del bot di prova e l'account Telegram di Andrea è collegato come amministratore.
- Online non c'era nessuna categoria e non si poteva crearne: ogni categoria vuole un capitolo, e i capitoli li creavano solo i dati finti dello sviluppo.
- Ora i sei capitoli del PRD (FR-INT-02) nascono con l'aggiornamento del database. Uno che esiste già resta com'è. E2e 225 su 225, su database nuovi.
- Le categorie e i loro prezzi li inserisce Andrea.

**PRD v3.13: prova interna con foto e dati reali (FR-REG-07)**
- La prima richiesta mandata dal bot è arrivata nel gestionale online. Senza modulo di consenso la foto resta nascosta, anche all'amministratore, come vuole FR-CON-01.
- Andrea vuole provare le adozioni con foto vere, a porta chiusa e con il sì della presidente. I moduli sono segnati "DI PROVA"; prima dell'apertura si cancella tutto, copie comprese.
- Manca nel gestionale il modo di nascondere o eliminare una foto (FR-FOTO-01): da sviluppare, insieme alla pulizia finale.
- Il bot va reso più chiaro: `/invia` prepara soltanto il riepilogo, e senza consenso deve dire che la foto resta nascosta.

**Esempi per la prova interna**
- La prima adozione di prova è approvata e si vede in vetrina, sempre a porta chiusa. Altre tre richieste sono in bozza: due adozioni scolastiche e una casa.
- Create le categorie: adozione in casa famiglia, costruzione casa, materassi, tre animali, sostegno della casa famiglia.
- Mancanza trovata: dal gestionale si caricano solo le foto dei bambini. Quelle di una famiglia, per esempio la casa da costruire, arrivano soltanto dal bot. Da sviluppare.
- Da migliorare: "Approva la richiesta" anche in alto nella pagina, e le richieste visibili dalla scheda del bambino.

**Quattro novità nate dalle prove (FR-FOTO-01, AMM-01)**
- Dalla scheda della famiglia si caricano le sue foto, per esempio la casa da costruire. Restano soggette al consenso come le altre.
- L'amministratore nasconde o elimina una foto. Se era una prova di un intervento, lo stato dell'intervento si ricalcola; se era in vetrina, esce anche da lì.
- "Approva la richiesta" c'è anche in alto, e le schede di bambino e famiglia elencano le loro richieste.
- Prove: e2e su database nuovi, 232 su 232 (7 scadute per il PC carico e passate da sole); web 196; giro completo in un browser vero con dati finti.
- Da proporre nel PRD: gli indirizzi `/famiglie/{id}/contenuti` e il filtro per beneficiario delle richieste, che la tabella delle API non elenca.

**Nuovo stile grafico, "Caldo e comunitario" (NFR-10, cap. 10.1)**
- Andrea ha scelto avorio, verde bosco e terracotta, con i caratteri Plus Jakarta Sans e Inter serviti dall'app stessa. Colori e misure sono in `tema/variabili.css`, le regole delle pagine in `tema/stile.css`.
- Il terracotta proposto (#c25938) con il bianco non raggiunge il contrasto AA: per pulsanti e scritte si usa #b84f2e.
- Sostenitori: barra in alto, pagina iniziale con un disegno (niente foto di bambini, è pubblica), schede della vetrina con la foto grande, richiesta con foto e testo affiancati.
- Gestione: menu a sinistra dal PC, a riquadri dal telefono; le voci sono in un elenco solo (`amministrazione/menu.ts`) e seguono gli stessi permessi di prima. Gli stati sono distintivi colorati.
- Non copiati dalla proposta perché mancano i dati: numeri di impatto e barre di avanzamento. Nella striscia ci sono solo fatti certi.
- Prove: tipi, web 200 su 200, accessibilità 4 su 4, axe anche su 19 pagine di gestione. Pagina iniziale con rete 3G simulata: titolo in 2,2 s, tutto caricato in meno di 3 s.

**1 gennaio 2027: online la versione 0.5.0, sempre a porta chiusa**
- Pubblicati il nuovo stile, le foto della famiglia, nascondi ed elimina, e le richieste nelle schede. Nessuna modifica alla struttura del database; controlli e aggiornamento del server riusciti al primo tentativo.
- Caricate le foto delle tre case di prova e aggiunte alle loro richieste, poi approvate insieme alle altre. In vetrina, a porta chiusa, ci sono 8 richieste di prova; una casa resta in bozza, da decidere.
- Da migliorare: dopo il caricamento il nome del file resta scritto nel riquadro, anche se la foto è già stata inviata.

**Percorso di chi dona, provato per intero (SOS-01, SOS-03, SOS-05)**
- Simulato con un browser vero e dati finti: dal link condiviso all'ingresso come ospite, carrello, registrazione, bonifico, quietanza, conferma dell'amministratore e adozione attiva. Provato anche chi arriva secondo: riceve il credito solidale.
- Corretto: chi pagava senza premere "Salva i dati" perdeva il codice fiscale appena scritto. Ora si salva da solo; se è sbagliato il pagamento non parte e la pagina lo dice.
- Corretto: dopo la registrazione l'area riservata ricorda quello che è nel carrello. Il prezzo di un'adozione dice "all'anno" anche nella pagina della richiesta. Dati del bonifico più ordinati. Dopo il caricamento di una foto il campo si svuota.
- Corretto: chi si registra partendo da una richiesta ci torna dopo la conferma dell'email (SOS-01 AC-02), anche con un link chiesto di nuovo. Si passa solo il codice RIC, mai un indirizzo.
- Corretto: si vedono solo i modi di pagare attivi (nuova lettura `GET /checkout`); senza IBAN e senza Stripe la pagina dice che le donazioni online non sono ancora attive. La riga della tabella API nel PRD è da proporre ad Andrea.
- Prove: API 1.267 unitarie e 233 end-to-end, web 205, tipi, build, accessibilità automatica. Il pagamento con carta non è provato qui: serve la chiave di Stripe.

**Online la versione 0.5.1, sempre a porta chiusa.** Il primo tentativo si è fermato ai controlli, prima del server: la raccolta Postman leggeva `GET /checkout` da amministratore, che non può. Ora lo legge un sostenitore. Da decidere con Andrea: immagini e promozioni delle voci fisse (non previste dal PRD).

**PRD v3.14: foto, frase, “In evidenza” e “Regala questo aiuto” (FR-CAT-02, FR-CAT-03)**
- Andrea ha proposto di riusare le gift card di Natale 2024. Otto cartoline rifatte senza il Natale: scarpe, materasso, galline, capretta, maialino, terreno, sedia a rotelle, adozione scolastica. Le persone ritratte hanno la liberatoria, confermata da Andrea. I file restano fuori dalla repository.
- Una categoria ha foto e, se è una voce fissa, una frase e la data “In evidenza fino al”. Chi ha donato prepara una cartolina nel browser: nome e dedica non arrivano al gestionale.
- La foto di una categoria usa lo stesso meccanismo delle notizie, con un link firmato.
- Con il sì di Andrea, online la versione 0.6.0, sempre a porta chiusa. Le immagini sono ancora da caricare, dalla scheda di ogni categoria. Da decidere: prezzi e categorie di scarpe, terreno e sedia a rotelle; "Due galline" nella cartolina, una sola nel listino.
- Prove: API 1.272 unitarie e 235 end-to-end, web 214, Postman 476 verifiche. L'accessibilità ora controlla anche la foto, l'aiuto in evidenza e la cartolina aperta.
- Sul PC di sviluppo la prova di accessibilità a volte fallisce per lentezza: il rinnovo della sessione arriva a 4-5 secondi mentre gira il browser di prova. Da solo ne impiega al massimo 0,2; su GitHub la prova passa.

**PRD v3.15: foto grandi e aiuti che mancavano (FR-CAT-01, FR-CAT-02)**
- Andrea ha guardato la vetrina: le foto degli aiuti ora sono da bordo a bordo, come quelle delle richieste, con il titolo sotto. Al posto delle cartoline con la scritta si carica la foto semplice.
- Sedia a rotelle, terreno da coltivare e casetta stanno anche fra gli aiuti sempre disponibili, con una categoria distinta da quella delle richieste per una famiglia precisa. Si aggiunge la mucca.
- Ogni aiuto ha le sue prove: la foto della consegna; per la casetta anche contratto e fattura, per il terreno il contratto di affitto.
- Cambia solo lo stile, nessuna modifica al database. Prove: web 214 su 214.

**Logo dell'associazione (cap. 10.1)**
- Il logo scelto da Andrea, mani e farfalla con le lettere rosse di Effatà, sostituisce il cuore e la scritta provvisoria nella barra, nel menu di gestione e nelle icone dell'app. Il file è `componenti/immagini/logo.png`, con lo sfondo trasparente. La 0.6.2 aveva la versione con la scritta “Charity Organization”.
- Prove: tipi, build, web 214 su 214, pagina iniziale vista a 1280, 390 e 320 pixel.

**Schede della vetrina come quelle del sito (FR-SOS-02, NFR-10)**
- Andrea ha scelto lo stile della pagina "Come aiutarci" di effataitalia.it: foto con gli angoli arrotondati ed etichetta bianca con il bordo obliquo che sale sulla foto. Il rosso del logo resta solo per gli aiuti "In evidenza".
- "Quanti" e "Metti nel carrello" stanno sulla stessa riga; il totale compare accanto al prezzo quando se ne scelgono più di uno. Dove manca la foto c'è il logo al posto del cuore.
- Prove: tipi, build, web 214 su 214, vetrina con dati finti a 1280, 390 e 320 pixel, axe senza segnalazioni.

**PRD v3.16: quota della casa famiglia e volontari nella prova (FR-ADO-04, FR-REG-07)**
- L'adozione in casa famiglia costa 500 € all'anno, quella scolastica 180 €. Online sono aggiornati il listino e le tre richieste già in vetrina. Il codice non cambia: ogni adozione ha già il suo importo, usato anche per il rinnovo.
- Alla prova a porta chiusa possono entrare pochi volontari di fiducia, invitati per nome con l'accesso ospite. Prima serve il sì della presidente.
- In vetrina le foto riprese dallo schermo sono sostituite con gli originali.

**PRD v3.17: link diretto alla vetrina (FR-REG-08)**
- Andrea ha chiesto un link che apra la vetrina a pochi volontari di fiducia, senza email né password: il link promozionale chiede ancora l'email. Chi entra è un ospite, con la sua area, il carrello e i preferiti; la gestione resta chiusa.
- L'amministratore lo crea, lo copia e lo spegne dalle impostazioni. Scade dopo 7 giorni e ne vale uno alla volta. Limite accettato: un link inoltrato apre anche a chi lo riceve.
- Nuova tabella `link_vetrina`; l'email dell'ospite è facoltativa solo per chi entra così.
- Prove: API 1.272 unitarie e 239 end-to-end su 240, web 218, percorso intero in un browser con dati finti, axe senza segnalazioni. L'ultima (notizie) fallisce solo sul PC, per una notizia dei dati di prova: su un database vuoto passa. Con il sì di Andrea esce la versione 0.7.0, sempre a porta chiusa.

**PRD v3.18: data vera dei contenuti e dati delle pagelle (FR-FOTO-02)**
- Andrea ha chiesto di dividere foto e pagelle per cronologia e di recuperare i dati delle pagelle. Prima tutto portava la data del caricamento.
- Foto, notizie e pagelle hanno la data a cui si riferiscono e si vedono dalla più vecchia alla più recente. Chi carica la può indicare, l'amministratore la corregge; una data futura è rifiutata.
- Ogni pagella può avere anno, trimestre, classe, voti, posizione e commento della scuola, scritti solo dall'amministratore. Il padrino li vede in una tabella; il totale si calcola dai voti. Nel registro delle modifiche non finiscono mai i voti.
- L'ex padrino continua a vedere solo ciò che è stato caricato prima della chiusura: conta il giorno del caricamento, non la data scritta.
- Nuove tabelle `pagella` e `voto_pagella`; i contenuti già presenti prendono come data il giorno del caricamento.
- Prove: API 1.275 unitarie e 247 end-to-end su database vuoti, web 221, axe su computer e telefono senza segnalazioni. Con il sì di Andrea esce la versione 0.8.0, sempre a porta chiusa.

## 02/01/2027 – La tua area come un album (SOS-07, NFR-10)

- Fra tre proposte (come la vetrina, album, diario) Andrea ha scelto l'**album**: copertina con il saluto e i nomi dei bambini, poi una fascia per ogni bambino con l'ultima foto, l'ultima pagella, l'ultima notizia e le tre foto precedenti.
- La pagina del bambino diventa "L'album di…", con le foto in griglia: due per riga sul telefono.
- Le voci di gestione scendono sotto i bambini. Chi gestisce soltanto vede il saluto e le voci, senza la frase sui sostegni.
- Cambiano solo le pagine: nessuna modifica all'API, al database o al PRD.
- Prove: web 223, axe su computer e telefono senza segnalazioni. Nelle prove web l'attesa passa da 1 a 5 secondi: a macchina carica la prima pagina non faceva in tempo.
- Notizie e pagelle hanno il pulsante Elimina, con la conferma, come le foto: prima lo permetteva solo l'API.
- Chi gestisce e sostiene insieme vede La tua area come un sostenitore qualsiasi, senza il menu di gestione: la gestione si apre con il pulsante in fondo. Cambia solo la vista, non i permessi.
- La pubblicazione della 0.8.1 si è fermata prima di toccare il server: collegamento scaduto, come il 31/12/2026.

**La gestione segue il lavoro: pagina "Oggi" e percorso della richiesta (AMM-01, AMM-07)**
- Andrea ha chiesto di organizzare la parte dell'amministratore lungo il flusso, dalla richiesta alla donazione e all'adozione, provando le funzioni una per una. Lavoro fatto sul PC con dati finti, non ancora online.
- Nuova pagina **Oggi**: quante cose aspettano l'amministratore, i volontari e i sostenitori; che cosa fare e dove; i sette passi (preparare, approvare, trovare chi sostiene, ricevere la donazione, realizzare, raccontare, rinnovare).
- Nella scheda di una richiesta, **A che punto è**: sei tappe con la data e il collegamento per fare la prossima.
- Il menu di gestione segue lo stesso ordine; "Registra una consegna" ha la sua voce.
- La volontaria non apre Oggi: resta su "Cose da fare".
- Dalla prova: nell'elenco delle famiglie mancava la ricerca, aggiunta; i bambini senza conferma non comparivano da nessuna parte, ora sono in Oggi.
- Difetto della 0.8.3, corretto: dal telefono la freccia indietro della gestione portava all'area da sostenitore. Ora torna al menu, e c'è il pulsante Menu.
- L'API ha due letture in più, `/flusso` e `/richieste/{id}/percorso`, solo per l'amministratore. Nessuna modifica al database. Il PRD non è cambiato: il testo proposto è nel quaderno e aspetta il sì di Andrea.
- Prove: percorso intero nel browser con persone finte, API 1.281 unitarie e 253 end-to-end, web 234, Postman, axe anche su 21 pagine di gestione, su computer e telefono.

**Da decidere**
- [x] Stile della console fra tre bozze cliccabili: Andrea ha scelto **Percorso**.
- [x] Palette della console fra quattro: Andrea ha scelto **Pastello**, più un tema scuro da accendere con un pulsante.
- [x] Testo del PRD per Oggi e per il percorso della richiesta: PRD v3.19.
- [x] Pubblicazione della versione nuova, a porta chiusa: online la 0.9.0 dal 02/01/2027.
- [ ] Segnalazioni in una pagina loro: oggi stanno dentro Donazioni.
- [ ] Ricerca per nome nelle adozioni.
- [ ] Che cosa lasciare in "Cose da fare", Scadenze e Vista d'insieme, che in parte ripetono Oggi.

**Stile "Percorso" nella gestione (cap. 10.1, AMM-07)**
- Oggi ha i sette passi in alto, con quante cose sono ferme in ognuno; sotto, l'elenco a sinistra e il dettaglio a destra con il pulsante per agire. Gli stessi passi, in piccolo, stanno sopra le pagine di lavoro e dicono dove ci si trova (solo su schermi larghi e solo per l'amministratore).
- Ogni sezione del menu ha il suo colore, lo stesso nei passi, nei titoli, nelle tabelle e nelle tappe di una richiesta. Gli stati hanno colori loro. "A chi tocca" si riconosce dalla forma dell'etichetta, non dal colore.
- I colori sono variabili in `variabili.css`: cambiare palette non tocca le pagine.
- Notizie passa nel gruppo "Consegne e notizie", perché appartiene al passo Raccontare.
- Cambia solo l'app web. Prove: web 236, axe su tutte le pagine per computer e telefono; le altre tre palette provate con axe su sette pagine di gestione.

**Tema pastello e tema scuro nella gestione (cap. 10.1, NFR-10)**
- La gestione si apre in pastello. Il pulsante "Tema scuro", in alto a destra in ogni pagina, accende quello scuro; la scelta resta sul dispositivo.
- I due temi usano le stesse cinque famiglie di colore, una per sezione: azzurro, petrolio, rosa, giallo, viola. Ogni gruppo del menu è un riquadro del suo colore, anche dal telefono.
- Vetrina e area del sostenitore tengono i colori di prima.
- Cambia solo l'app web. La prova di accessibilità controlla ogni pagina di gestione nei due temi e una finestra di conferma nello scuro.
- Prove: web 238; axe senza segnalazioni su tutte le pagine, gestione nei due temi, su computer e telefono.

**Esempi per la prova interna (02/01/2027)**

- Andrea ha notato che la gestione online è quasi vuota e ha chiesto almeno un esempio per ogni caso.
- Nuovo comando `node dist/esempi.js inserisci | elimina`, avviato da GitHub (Controllo server > esempi, togli-esempi), con la copia del database prima: 11 persone inventate, 3 famiglie, 10 bambini, 13 richieste, 5 aiuti, 4 adozioni, 15 donazioni, 11 segnalazioni. Una prova controlla che ogni voce di Oggi e della Vista d'insieme abbia un caso.
- Tutto porta la scritta "(prova)" o "(esempio)" e un cartello "FOTO DI PROVA". Le email verso gli indirizzi inventati (`.invalid`) non partono.
- Si inseriscono solo a porta chiusa. "elimina" toglie tutto, file compresi, e si ferma se a un esempio si è collegata una donazione vera.
- [x] Pubblicare la 0.9.1 e inserire gli esempi online: fatto il 02/01/2027, controllati in Oggi, Donazioni e vetrina.
- [ ] Togliere gli esempi prima di aprire.

**Letterine fra padrino e bambino (PRD v3.20, 02/01/2027)**

- I padrini mandano alla referente letterine, disegni e piccoli regali; lei consegna e risponde con foto su WhatsApp. Oggi niente passa dal gestionale.
- Decisione di Andrea: **dal bambino al padrino** in fase 1, dal bot e con l'approvazione dell'amministratore; **dal padrino al bambino** e pacchi in fase 2, perché toccano la tutela dei minori e vanno decisi con l'associazione.
- Nel PRD: storie SOS-10 e AMM-10, decisioni FR-LET-01…04, rischio RIS-22, quattro domande per l'associazione (Allegato F). Solo documenti, nessun codice.
- [ ] Sviluppare la parte di fase 1 (FR-LET-01), nel gestionale e nel bot.
- [ ] Fare all'associazione le quattro domande dell'Allegato F.
