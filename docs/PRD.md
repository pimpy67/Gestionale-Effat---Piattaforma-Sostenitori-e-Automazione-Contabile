**Product Requirements Document**

**PRD del Gestionale Effatà**

Piattaforma Sostenitori e Automazione Contabile

*Versione 3.0 – struttura del PRD Template del docente*

# Indice

- [Informazioni sul documento](#informazioni-sul-documento)
    - [Storico delle versioni](#storico-delle-versioni)
    - [Legenda delle sigle](#legenda-delle-sigle)

**[PRIMA PARTE · IL COSA](#prima-parte--il-cosa)**

- [1. Scopo e perimetro](#1-scopo-e-perimetro)
    - [1.1 Chi è Effatà](#11-chi-è-effatà)
    - [1.2 Perché esiste il Gestionale Effatà](#12-perché-esiste-il-gestionale-effatà)
    - [1.3 Cosa è incluso](#13-cosa-è-incluso)
    - [1.4 Cosa non è incluso](#14-cosa-non-è-incluso)
- [2. Stakeholder](#2-stakeholder)
- [3. Destinatari e contesto d'uso](#3-destinatari-e-contesto-duso)
    - [3.1 L'associazione](#31-lassociazione)
    - [3.2 Gli archetipi](#32-gli-archetipi)
    - [3.3 Come si lavora oggi e come si lavorerà](#33-come-si-lavora-oggi-e-come-si-lavorerà)
- [4. Panoramica e casi d’uso](#4-panoramica-e-casi-duso)
    - [4.1 Il Gestionale Effatà in poche righe](#41-il-gestionale-effatà-in-poche-righe)
    - [4.2 User flow e scenari](#42-user-flow-e-scenari)
- [5. Requisiti funzionali](#5-requisiti-funzionali)
    - [5.1 Riepilogo delle user story](#51-riepilogo-delle-user-story)
    - [5.2 Amministratore](#52-amministratore)
    - [5.3 Volontario](#53-volontario)
    - [5.4 Simpatizzante e sostenitore](#54-simpatizzante-e-sostenitore)
    - [5.5 Socio (fase 2)](#55-socio-fase-2)
    - [5.6 Decisioni](#56-decisioni)
- [6. Requisiti non funzionali](#6-requisiti-non-funzionali)
    - [6.1 Requisiti con soglia](#61-requisiti-con-soglia)
    - [6.2 Requisiti impliciti](#62-requisiti-impliciti)
- [7. Assunzioni, vincoli e dipendenze](#7-assunzioni-vincoli-e-dipendenze)
    - [7.1 Assunzioni](#71-assunzioni)
    - [7.2 Vincoli](#72-vincoli)
    - [7.3 Dipendenze](#73-dipendenze)

**[SECONDA PARTE · IL COME](#seconda-parte--il-come)**

- [8. Stima del carico](#8-stima-del-carico)
    - [8.1 Utenti concorrenti](#81-utenti-concorrenti)
    - [8.2 Profilo di carico](#82-profilo-di-carico)
    - [8.3 Stima dello storage](#83-stima-dello-storage)
- [9. Scelte tecnologiche](#9-scelte-tecnologiche)
- [10. Architettura](#10-architettura)
    - [10.1 Diagramma dei componenti](#101-diagramma-dei-componenti)
    - [10.2 I livelli](#102-i-livelli)
    - [10.3 Le dipendenze fra i livelli](#103-le-dipendenze-fra-i-livelli)
- [11. Le API](#11-le-api)
    - [11.1 Le risorse](#111-le-risorse)
    - [11.2 Il contratto delle API principali](#112-il-contratto-delle-api-principali)
    - [11.3 Errori, validazione e paginazione](#113-errori-validazione-e-paginazione)
    - [11.4 Documentazione e verifica](#114-documentazione-e-verifica)
    - [11.5 Contratto di integrazione con il bot (fase 1)](#115-contratto-di-integrazione-con-il-bot-fase-1)
- [12. Persistenza e modello dei dati](#12-persistenza-e-modello-dei-dati)
    - [12.1 Entità](#121-entità)
    - [12.2 Diagramma ER](#122-diagramma-er)
    - [12.3 Identificatori](#123-identificatori)
    - [12.4 Tre modelli diversi](#124-tre-modelli-diversi)
    - [12.5 Normalizzazione e letture aggregate](#125-normalizzazione-e-letture-aggregate)
    - [12.6 Accesso ai dati](#126-accesso-ai-dati)
- [13. Sicurezza e integrazione](#13-sicurezza-e-integrazione)
    - [13.1 Autenticazione e token](#131-autenticazione-e-token)
    - [13.2 Chi può fare cosa](#132-chi-può-fare-cosa)
    - [13.3 L’API esterna](#133-lapi-esterna)
    - [13.4 Privacy e dati di minori](#134-privacy-e-dati-di-minori)
    - [13.5 Configurazione e segreti](#135-configurazione-e-segreti)
- [14. Qualità architetturale](#14-qualità-architetturale)
    - [14.1 Organizzazione del codice](#141-organizzazione-del-codice)
    - [14.2 Dependency inversion e IoC](#142-dependency-inversion-e-ioc)
    - [14.3 Testabilità](#143-testabilità)
    - [14.4 Development e Production](#144-development-e-production)
- [15. Dimensionamento e costi](#15-dimensionamento-e-costi)
- [16. Piano di deployment](#16-piano-di-deployment)

**[TERZA PARTE · TEMPI E VALUTAZIONE](#terza-parte--tempi-e-valutazione)**

- [17. Milestone](#17-milestone)
    - [17.1 Milestone](#171-milestone)
    - [17.2 Priorità e tagli](#172-priorità-e-tagli)
- [18. Piano di valutazione](#18-piano-di-valutazione)
- [19. Acceptance Criteria di questa PRD](#19-acceptance-criteria-di-questa-prd)

**ALLEGATI** (file separato [`PRD_allegati.md`](PRD_allegati.md)): A Gestione delle modifiche · B Schede informative · C Rischi · D Domande di verifica · E Storico completo delle versioni · F Domande da fare all’associazione · G Ricerca: link e fonti · H Brain dump iniziale · I Modulo di consenso della famiglia


# Informazioni sul documento


| Campo | Valore |
| --- | --- |
| Prodotto | Gestionale Effatà – Piattaforma Sostenitori e Automazione Contabile |
| Team | Andrea Pavan (progetto individuale) |
| Autori | Andrea Pavan |
| Cliente reale | Effatà Italia ODV |
| Contesto | Progetto ITS – 2° anno. Progetto personale che segue la metodologia della traccia “ScuolaChill”. |
| Versione | 3.20 |
| Data | 02/01/2027 |
| Stato | Validato dal docente (v3.0); in sviluppo (M1) |

## Storico delle versioni

| Versione | Data | Autore | Cosa è cambiato |
| --- | --- | --- | --- |
| 0.x | 23–24/09/2026 | Andrea Pavan | Bozze di lavoro: struttura sul template del docente, brain dump, prime decisioni, perimetro in tre fasi, bot esistente |
| 1.0 | 24/09/2026 | Andrea Pavan | Prima versione condivisa: capitolo 1 definitivo, flusso rovesciato (prima la registrazione, poi la donazione), rapporto con VERIF!CO |
| 1.1 | 29/09/2026 | Andrea Pavan | Capitoli 2 e 3 definitivi |
| 1.2 | 30/09/2026 | Andrea Pavan | Capitolo 4.1; carrello solidale, pagamenti, credito solidale |
| 1.3 | 01/10/2026 | Andrea Pavan | Capitolo 5 definitivo: 23 user story con acceptance criteria e decisioni per area; requisiti impliciti |
| 1.4 | 01/10/2026 | Andrea Pavan | Il bot social diventa la porta d’ingresso del materiale; vetrina con richieste personali e voci fisse; recupero dei padrini da VERIF!CO |
| 1.5 | 02/10/2026 | Andrea Pavan | Capitolo 4.2 definitivo; accesso ospite; voci fisse senza conteggio; anno scolastico; caricamento in VERIF!CO |
| 1.6 | 02/10/2026 | Andrea Pavan | Capitoli 6–9 definitivi: requisiti non funzionali, vincoli, carico, tecnologie |
| 1.7 | 03/10/2026 | Andrea Pavan | Capitoli 10–11 definitivi: architettura e API |
| 1.8 | 03/10/2026 | Andrea Pavan | Capitoli 12–13 definitivi: modello dei dati e sicurezza |
| 1.9 | 03/10/2026 | Andrea Pavan | Capitoli 14–16 definitivi: qualità, costi, deployment |
| 1.10 | 03/10/2026 | Andrea Pavan | Capitoli 17–18 definitivi: milestone e valutazione; rischi |
| 1.11 | 03/10/2026 | Andrea Pavan | Documento diviso in due file: il PRD segue l’indice del template del docente; tutto il resto passa nel file degli allegati. Capitolo 19 (Acceptance Criteria) compilato |
| 1.12 | 03/10/2026 | Andrea Pavan | Rilettura dei capitoli 1–5: numeri e fasi allineati alle ultime decisioni, perimetro più asciutto, doppioni fra storie e decisioni sostituiti da rimandi; legenda delle sigle |
| 1.13 | 04/10/2026 | Andrea Pavan | Intervista a una sostenitrice (cap. 6.2): totale dell’anno nell’area riservata (SOS-08 AC-07); avanzamento degli obiettivi e contatori di impatto in vetrina in fase 2 (FR-DASH-03) |
| 1.14 | 04/10/2026 | Andrea Pavan | Rilettura dei capitoli 6–19: permessi del simpatizzante, numeri del picco, backup, modello dei dati e route allineati fra i capitoli; dipendenze collegate alle milestone; intestazione compilata |
| 1.15 | 04/10/2026 | Andrea Pavan | Consenso della famiglia con una casella per ogni scopo (foto al padrino, pubblicazione, compleanno, salute) e modulo bilingue italiano-inglese (Allegato I); raccolta graduale per le famiglie già seguite; senza consenso alla pubblicazione la richiesta resta in vetrina senza foto; notizie e newsletter nella vetrina in fase 1, visibili dall’ospite in poi (FR-INF-01) |
| 2.0 | 09/10/2026 | Andrea Pavan | Versione consegnata al docente per la validazione: contenuto della v1.15, senza nuove decisioni |
| 2.1 | 09/10/2026 | Andrea Pavan | Correzioni richieste dal docente alla consegna: indice di capitoli e sottocapitoli all’inizio del documento; nuovo capitolo 1.1 “Chi è Effatà” sul contesto dell’associazione (i successivi diventano 1.2–1.4) |
| 2.2 | 28/10/2026 | Andrea Pavan | Adozione come impegno annuale ricorrente, senza interventi né checklist: annualità, promemoria e riaffido per mancato rinnovo; aggiornamenti della scheda al posto delle prove annuali; gestione della casa famiglia separata da Casa struttura; beneficiario solo bambino o famiglia; modello dei dati aggiornato |
| 2.3 | 28/10/2026 | Andrea Pavan | Modello dei dati completato: contenuti di un bambino oppure di una famiglia; prova con una o più foto; foto delle richieste in vetrina; famiglia obbligatoria nelle consegne delle voci fisse; credito solidale esportato a VERIF!CO solo quando viene usato o scade; specie degli animali come categorie del gruppo “Animali”; tutte le relazioni nel capitolo 12.2 e un quarto diagramma ER |
| 3.0 | 28/10/2026 | Andrea Pavan | PRD validato dal docente: contenuto della v2.3, senza nuove decisioni. Da qui il codice segue il PRD (si parte da M1) |
| 3.1 | 02/11/2026 | Andrea Pavan | Modello dei dati completato per gli accessi (cap. 12): nuove tabelle `sessione` e `token_monouso` (39 tabelle); su `utente` nome, cognome, conferma dell’email, verifica in due passaggi attivata e blocco temporaneo; l’utente diventa un possibile destinatario di `email_inviata` |
| 3.2 | 21/12/2026 | Andrea Pavan | Nuovo piano dei tempi (cap. 17): M1 in ritardo di cinque settimane e consegna del progetto ITS il 15/04/2027. Consegna ITS (M6) separata dall’apertura all’associazione (M7); vista d’insieme unita alla contabilità (M5). Tagli applicati (cap. 17.2): riepilogo mensile su Instagram, nome del padrino nei post, riepilogo annuale in PDF, import automatico del calendario solidale, chiusura annuale, obiettivi e andamento, esportazione in Excel passano in fase 2; importazione iniziale da VERIF!CO e fine della raccolta di dati personali nel bot passano a dopo la consegna |
| 3.3 | 24/12/2026 | Andrea Pavan | Reverse proxy per M1: Nginx, già presente sul server, con certificati Certbot (cap. 9, 10.1, 16); Traefik rinviato a dopo M1. Il PRD lo dava per presente sul server, ma non c'è. |
| 3.4 | 24/12/2026 | Andrea Pavan | Primo amministratore (FR-REG-06): alla prima accensione, con la variabile ADMIN_EMAIL, il sistema crea l'account amministratore se non esiste ancora; la password si imposta dal link “Password dimenticata”. Serve per il primo rilascio di M1. |
| 3.5 | 26/12/2026 | Andrea Pavan | Gestione delle categorie (FR-CAT-01, cap. 11.1): amministratore e volontario abilitato gestiscono categorie e checklist; una categoria si nasconde e si cancella solo se non è mai stata usata; una modifica alla checklist vale solo per gli interventi nuovi |
| 3.6 | 27/12/2026 | Andrea Pavan | Risposte di Andrea su M2: il volontario cancella le bozze create da lui; per approvare serve la scheda del bambino confermata (AMM-01); il carrello passa nei preferiti anche quando la sessione scade (FR-SOS-02); foto generali nelle notizie, con la conferma sui minori (FR-INF-01); il volontario non legge `/famiglie` (cap. 11.1); email delle bozze in M5 (cap. 17.1) |
| 3.7 | 27/12/2026 | Andrea Pavan | Risposte di Andrea su M3: categorie segnate come “adozione” (FR-CAT-01); promemoria del rinnovo il 1° novembre e il 1° dicembre, non rinnovata dal 1° febbraio, chi adotta da novembre paga l’anno dopo (FR-ADO-04); un credito solidale per ogni richiesta già sostenuta (FR-CAR-02, cap. 12); sostegno valido anche con la quietanza più bassa e annullamento da parte del sostenitore (SOS-05); pagamento registrato dall’amministratore (FR-DON-01); trattino semplice nella causale (FR-SOS-01); codice fiscale modificabile dal sostenitore (FR-SEC-02); moduli ed elenchi veri solo per l’apertura (cap. 7.3); tolta la pausa di fine anno (cap. 17) e nessun prossimo taglio indicato (cap. 17.2) |
| 3.8 | 28/12/2026 | Andrea Pavan | Risposte di Andrea su M4: un bambino che non è in archivio lo crea solo l’amministratore, il bot avvisa e il volontario rimanda le foto (AMM-01, FR-BOT-05, cap. 4.2 e 13.2); il volontario può riaprire le foto riservate che ha caricato lui (FR-FOTO-01); per la detrazione vale il codice fiscale scritto nel bonifico, altrimenti quello del gestionale (FR-FIS-01) |
| 3.9 | 29/12/2026 | Andrea Pavan | Importazione dell’estratto conto, file del calendario solidale e file per VERIF!CO escono da M5 e diventano un **extra finale**, da sviluppare per ultimo: per un periodo l’associazione continua a mano (AMM-04, AMM-06, parte di AMM-05, cap. 17). L’amministratore conferma a mano i bonifici che vede sul conto (AMM-04 AC-10, FR-DON-02, cap. 11.1 e 13.2). Il promemoria dell’estratto conto nelle Scadenze arriva con l’importazione (FR-REP-01) |
| 3.10 | 29/12/2026 | Andrea Pavan | Risposte di Andrea dopo M5: quando l’ultimo figlio è uscito da 10 anni si cancellano anche genitore o tutore, villaggio e modulo di consenso della famiglia (NFR-09); il limite di 3 secondi si misura su un 3G da 1,6 Mbit/s (NFR-11); chi chiede un dato di un altro riceve “non trovato” (404) invece di “vietato” (403), così non scopre che esiste (cap. 11.2, 13.2 e 14.3); nuovo indirizzo `/salute/lavori` per controllare il worker (cap. 11.1 e 16) |
| 3.11 | 29/12/2026 | Andrea Pavan | I dati della famiglia si cancellano quando sono passati 10 anni sia dall’uscita dell’ultimo figlio sia dall’ultimo aiuto alla famiglia, e nessuna sua richiesta è in corso (NFR-09) |
| 3.12 | 30/12/2026 | Andrea Pavan | **Porta chiusa** prima dell’apertura: finché l’amministratore non apre l’area riservata entrano solo gli amministratori e le email invitate (FR-REG-07, SOS-01 AC-09 e AC-10, FR-IMP-01, cap. 11.1). **Prova con dati reali** a porta chiusa, prima dell’apertura: foto senza persone, poi 2 o 3 famiglie con il sì della presidente e il modulo firmato (DIP-07, DIP-14, cap. 16) |
| 3.13 | 31/12/2026 | Andrea Pavan | **Prova interna con foto e dati reali** a porta chiusa: con il sì della presidente (DIP-07) basta un modulo segnato “DI PROVA”, che non vale come consenso della famiglia; niente social, persone esterne o informazioni sulla salute; prima dell’apertura si cancella tutto, copie di sicurezza comprese, e i codici ripartono da 1. Il modulo firmato (DIP-14) serve quando le famiglie rientrano (FR-REG-07, FR-CON-01, cap. 7.3 e 16) |
| 3.14 | 01/01/2027 | Andrea Pavan | **Foto, frase e “In evidenza”** per gli aiuti sempre disponibili (FR-CAT-02, SOS-03 AC-10) e **“Regala questo aiuto”**, la cartolina da stampare o mandare (FR-CAT-03, SOS-07 AC-10), nate dalle gift card di Natale 2024 rifatte senza il Natale. Nella tabella delle API tre voci che mancavano (cap. 11.1) |
| 3.15 | 01/01/2027 | Andrea Pavan | Anche **sedia a rotelle, terreno da coltivare e casetta** fra gli aiuti sempre disponibili, accanto alle richieste per una famiglia precisa (FR-CAT-01); le foto degli aiuti sono grandi come quelle delle richieste, con il titolo sotto (FR-CAT-02) |
| 3.16 | 01/01/2027 | Andrea Pavan | **Adozione in casa famiglia a 500 € all’anno**, distinta da quella scolastica che resta a 180 € (cap. 3.1, FR-ADO-04). Alla **prova interna** possono entrare, oltre agli amministratori, pochi volontari di fiducia invitati per nome, dopo il sì della presidente (FR-REG-07, DIP-07, cap. 16) |
| 3.17 | 01/01/2027 | Andrea Pavan | **Link diretto alla vetrina**, senza email né password: lo crea e lo spegne l’amministratore, scade dopo 7 giorni e apre anche a porta chiusa la vetrina e l’area da ospite (FR-REG-08, SOS-01 AC-11 e AC-12, cap. 11.1, 12 e 16) |
| 3.18 | 01/01/2027 | Andrea Pavan | **Data vera di foto, notizie e pagelle**, che si vedono in ordine di data, e **dati della pagella** (anno, trimestre, classe, voti, posizione, commento) con una tabella nell’area del padrino (FR-FOTO-02, VOL-02 AC-09 e AC-10, SOS-07 AC-11, cap. 12 e 13) |
| 3.19 | 02/01/2027 | Andrea Pavan | **Pagina “Oggi”**: che cosa tocca all’amministratore, ai volontari e ai sostenitori, nei sette passi del lavoro (AMM-07 AC-07). **A che punto è** una richiesta, dalla bozza a ciò che vede chi ha donato (AMM-01 AC-07). Due indirizzi dell’API in sola lettura (cap. 11.1) |
| 3.20 | 02/01/2027 | Andrea Pavan | **Letterine fra padrino e bambino**: dal bambino al padrino in fase 1, tramite il bot e con approvazione dell’amministratore; dal padrino al bambino e pacchi in fase 2, con regole di tutela (SOS-10, AMM-10, FR-LET-01…04) |

Lo storico completo, con il dettaglio di ogni versione, è nell’Allegato E; la regola di gestione delle modifiche nell’Allegato A.


## Legenda delle sigle

Ogni elemento del PRD ha un codice, così si può citare in un altro punto senza ripeterlo e ogni requisito resta tracciabile fino ai test.

| Sigla | Cosa indica | Dove |
| --- | --- | --- |
| AMM-, VOL-, SOS-, SOC- | User story dell’amministratore, del volontario, di simpatizzante e sostenitore, del socio, nel formato “Come… voglio… così da…” | Cap. 5 |
| AC-01, AC-02… | Acceptance criteria di una storia, nel formato “Dato che / Quando / Allora”: le condizioni che la rendono realizzata, e i futuri test | Cap. 5 |
| FR-[AREA]-[NN] | Decisione su una regola che le storie lasciano aperta (es. FR-CAR-02, credito solidale) | Cap. 5.6 |
| NFR-01…20 | Requisito non funzionale con soglia | Cap. 6 |
| ARC-001…004 | Archetipo di utente | Cap. 3.2 |
| ASS-, VIN-, DIP- | Assunzione, vincolo, dipendenza | Cap. 7 |
| M0…M7 | Milestone | Cap. 17 |
| RIS-01…22 | Rischio | Allegato C |

Le aree delle decisioni: ACC accessi, ADO adozioni, BOT bot social, CAN canali di entrata, CAR carrello, CAT catalogo della vetrina, COD codici, COM comunicazioni, CON consenso della famiglia, DASH vista d’insieme, DON donazioni, FIS dati fiscali, FOTO foto, IMP impostazioni, INF spazio informativo, INT interventi, LET letterine, PAG pagamenti, REG registrazione, REP report e ricerca, RIC certificazioni, RING ringraziamenti, RUO ruoli, SEC sicurezza, SOC soci, SOS vetrina e causale, STO dati storici, VER VERIF!CO, VIS visibilità.

BAM-0215, FAM-0045 e RIC-0042 non sono sigle del documento: sono i codici che il gestionale assegna a bambini, famiglie e richieste (FR-COD-01).

# Prima parte · Il cosa

Cosa fa il Gestionale Effatà, per chi e con quali regole, senza scelte tecniche.


# 1. Scopo e perimetro

## 1.1 Chi è Effatà

Il gestionale nasce per un’associazione reale. Prima di descriverlo, ecco chi è e come lavora, con le parole con cui si presenta.

**Chi siamo.** Effatà Charity Organisation Italia è un’associazione nata nel 2023 per sostenere l’azione di Silvia, volontaria trevigiana che dal 2020 vive in Uganda, nel distretto di Mukono. È riconosciuta e iscritta al RUNTS (Registro Unico Nazionale del Terzo Settore) e ha una controparte in Uganda, Effatà Charity Organisation Uganda, che gestisce le attività sul posto. L’obiettivo è creare una relazione fra chi dona e chi riceve: sostenere bambini e famiglie in condizioni di povertà estrema, malnutrizione, violenza e abbandono, grazie a una rete di sostenitori in Italia e a progetti ben identificati.

**Come opera.**

- **Relazione diretta:** chi dona riceve aggiornamenti quotidiani da Silvia in un gruppo WhatsApp dedicato.
- **Raccolta fondi:** le attività sono finanziate con donazioni, 5×1000 e altre iniziative.
- **Intervento sul campo:** Silvia visita regolarmente famiglie e bambini, ne segue i progressi e porta il supporto necessario.

**I progetti.**

- **Adozioni scolastiche:** circa 1.200 bambini con la retta scolastica pagata, che comprende un pasto caldo al giorno, la divisa, il materiale didattico e l’assistenza alla famiglia.
- **Aiuto alle famiglie in difficoltà:** costruzione di piccole case in mattoni per chi vive in ripari provvisori; affitto di terreni agricoli; donazione di animali da allevare; beni di prima necessità come pappe per bambini denutriti, materassi e scarpe.
- **Assistenza medica:** interventi chirurgici e spese ospedaliere per bambini con malformazioni e problemi congeniti; sedie a rotelle e supporti per bambini con disabilità.
- **Casa famiglia:** già in funzione, oggi accoglie 38 bambini orfani; ha una fattoria per l’autosostentamento.

Questo è il contesto del gestionale: ogni progetto diventa una richiesta di sostegno nella vetrina, e il rapporto diretto fra chi dona e chi riceve è ciò che il gestionale deve rendere tracciabile (cap. 1.2).

## 1.2 Perché esiste il Gestionale Effatà

**Dal lato business.** Oggi Effatà Italia gestisce con strumenti separati e molto lavoro manuale il rapporto con i propri sostenitori: gli estratti conto vengono inseriti riga per riga in VERIF!CO, i dati dei sostenitori sono spesso incompleti, molti bonifici arrivano senza una registrazione a monte e le foto dall’Uganda passano a mano da WhatsApp al bot. Per questo è difficile collegare ogni donazione al suo beneficiario e dimostrare a chi dona che l’aiuto è arrivato. Il Gestionale Effatà serve agli amministratori e ai volontari, ai circa 700 padrini e oltre 1.000 donatori, ai soci, e indirettamente ai circa 1.200 bambini e alle loro famiglie in Uganda: meno lavoro manuale, dati completi e trasparenza verso chi dona. L’obiettivo di fondo è rovesciare il flusso di oggi: prima la persona si registra, con i suoi dati, i consensi e le informazioni per la detrazione, poi parte l’adozione o la donazione, già corretta e tracciabile fin dal primo bonifico.

**Dal lato tecnico.** Il sistema accompagna la persona dalla registrazione in poi: raccolta dei dati e del consenso privacy, spazio riservato con lo storico delle proprie donazioni e dei beneficiari, carrello solidale con richieste di sostegno precise e pagamento con carta o bonifico. Riunisce in un unico punto di accesso, per i sostenitori e per l’associazione, informazioni oggi sparse fra il bot e il gestionale contabile, e le smista verso chi deve riceverle. I dati verso VERIF!CO passano con caricamenti massivi invece dell’inserimento a mano, e i dati storici vengono completati. La comunicazione diretta con i beneficiari è prevista in futuro.

## 1.3 Cosa è incluso

**Fase 1 – consegna il 15 aprile 2027, poi apertura all’associazione**

- **Gestione dell’associazione:** ruoli e permessi dei volontari; visibilità dei dati non sensibili decisa dall’amministratore; vista d’insieme con numeri e anomalie; ricerca; elenchi filtrabili ed esportabili; Scadenze; “Cose da fare” per i volontari.
- **Beneficiari:** famiglie e bambini con codice, adozioni con rinnovo annuale, promemoria, riaffido e storico, modulo di consenso della famiglia applicato in automatico.
- **Vetrina e carrello solidale:** richieste personali (adozioni, operazioni, carrozzine, case, terreni) e voci fisse (materassi, scarpe, animali, casa famiglia), aperte agli utenti registrati e agli ospiti; preferiti e condivisione su WhatsApp; credito solidale quando una richiesta è già sostenuta; notizie dell’associazione e ultime newsletter visibili a tutti, ospiti compresi.
- **Pagamenti e comunicazioni:** carta e Satispay, oppure bonifico con quietanza; conferma con ringraziamento, promemoria, email del credito solidale.
- **Area riservata:** accesso ospite di 7 giorni con la sola email; registrazione; dati per la detrazione; preferenze e consensi; storico delle donazioni con la rendicontazione e il totale dell’anno.
- **Rendicontazione e bot:** un solo caricamento nel bot pubblica sui social e porta foto e prove nel gestionale; checklist delle prove per ogni intervento.
- **Letterine dal bambino al padrino:** letterine, disegni e foto dei regali consegnati arrivano dal bot e, dopo l’approvazione dell’amministratore, il padrino li vede nella scheda del bambino (FR-LET-01).
- **Contabilità:** conferma a mano dei bonifici arrivati sul conto. Come extra finale (cap. 17.2): importazione dell’estratto conto e del file mensile del calendario solidale, quadrature, file mensili per VERIF!CO.
- **Recupero dei dati esistenti:** padrini importati da VERIF!CO, bambini censiti poco alla volta, abbinamenti confermati dalla referente.

**Fase 2 – dopo l’apertura**

- PayPal e pagamento ricorrente con carta per il rinnovo delle adozioni.
- Area soci: adesione, quota associativa, convocazioni, verbali e bilanci.
- Scadenza degli accessi inattivi; avvisi di novità e di compleanno al sostenitore; pulsante “Scrivi un messaggio”.
- Letterine dal padrino al bambino, approvate dall’amministratore e consegnate dalla referente, e pacchi spediti (FR-LET-02, FR-LET-04).
- Proposta di imputazione delle causali libere con l’AI, sempre confermata dall’amministratore.
- Inviti ai padrini storici e ritorno delle anagrafiche complete verso VERIF!CO; inviti ai donatori delle campagne esterne.
- Avanzamento degli obiettivi e contatori di impatto in vetrina (FR-DASH-03).
- Funzioni spostate dalla fase 1 con la v3.2 (cap. 17.2): riepilogo mensile su Instagram con i numeri del gestionale; nome del padrino nei post; riepilogo annuale in PDF; import automatico del calendario solidale; chiusura annuale per le certificazioni; obiettivi annuali e andamento; esportazione in formato Excel.

## 1.4 Cosa non è incluso

- **Contabilità ufficiale e certificazioni fiscali:** restano in VERIF!CO, comprese uscite, fornitori e bilancio. Il gestionale prepara i dati delle entrate e delle anagrafiche, ma non produce documenti fiscali: le certificazioni per la detrazione sono inviate da VERIF!CO una volta l’anno.
- **Newsletter:** creazione e invio restano in VERIF!CO.
- **Pubblicazione sui social:** resta al bot esistente, che il gestionale integra senza sostituirlo.
- **Pubblicazione di contenuti informativi:** resta sul sito dell’associazione; il gestionale vi rimanda con collegamenti.
- **Spese effettive dei progetti:** la spesa di un intervento coincide con il costo dichiarato nel listino; non si registrano fatture di spesa.
- **Lettura automatica (OCR) degli estratti conto in PDF:** non prevista, perché la banca fornisce gli estratti conto in formato CSV/Excel, leggibili in modo esatto.
- **Chat** fra sostenitori, famiglie e associazione, e integrazione del **gruppo WhatsApp**. Le letterine (FR-LET-01…04) non sono una chat: ognuna passa dall’approvazione dell’amministratore.
- **App sugli store** (Apple, Google): il sistema è una web app installabile dal browser.
- **Accesso diretto dall’Uganda** per Silvia e i volontari locali, e interfaccia in **inglese**.

*Gli obiettivi misurabili del progetto sono nel capitolo 18, Piano di valutazione.*

# 2. Stakeholder

| Stakeholder | Cosa fa | Cosa gli interessa | Come lo coinvolgiamo |
| --- | --- | --- | --- |
| **Presidente e amministratore** (i due soci fondatori di Effatà Italia ODV; l'amministratore può coincidere con il tesoriere registrato in VERIF!CO, da verificare) | Decidono le priorità, approvano il progetto e i costi, gestiscono anagrafiche e contabilità | Trasparenza verso i donatori, sostenibilità economica, meno lavoro manuale, dati corretti | Presentazione del PRD, approvazione del perimetro, verifica dei formati VERIF!CO, collaudo della fase 1 |
| **Volontari in Italia** (circa 12) | Caricano dati e foto secondo i permessi ricevuti; oggi pubblicano le storie con il bot | Strumenti semplici e compiti chiari | Configurazione dei permessi, collaudo |
| **Silvia, referente in Uganda** | Ogni sera invia foto e notizie via WhatsApp; è il primo contatto di molti sostenitori; è tutore dei bambini della casa famiglia; custodisce negli appunti cartacei il collegamento fra padrini e bambini | Continuare a usare WhatsApp; meno richieste di dati mancanti | Consultata sul nuovo flusso: indirizza i padrini alla vetrina invece di gestire le donazioni; compila gli elenchi dei bambini per villaggio; conferma gli abbinamenti; in futuro accesso diretto |
| **Sostenitori** (circa 700 padrini, oltre 1.000 donatori in archivio) **e simpatizzanti** | Donano, adottano, seguono i beneficiari | Vedere dove va la propria donazione, detrazione fiscale, riservatezza | Intervista per i requisiti impliciti; collaudo con alcuni sostenitori reali |
| **Soci** (10) | Gli associati registrati dal 23/05/2023: presidente, tesoriere e 8 volontari; l'associazione intende aprire l'adesione, con quota associativa, a chi vorrà partecipare | Quote, assemblee, documenti | Area soci in fase 2 |
| **Bambini e famiglie in Uganda** (circa 1.200 bambini) | Ricevono adozioni e interventi; non usano il sistema | Tutela della privacy e uso corretto di foto e dati | Consensi raccolti dal genitore o tutore tramite la referente; minimizzazione dei dati |
| **Donatori delle campagne esterne** | Donano tramite piattaforme come GoFundMe | Semplicità e fiducia | Invito alla registrazione (fase 2) |
| **Commercialista** | Usa VERIF!CO per contabilità e bilancio | Dati corretti e conformi (detrazioni, commissioni) | Verifica del formato di importazione e delle regole fiscali |
| **Docente del corso** | Valida il PRD | Rispetto della traccia e del metodo, scelte motivate | Presentazione e domande; repository condivisa |
| **Collaudatori reali** | Usano il sistema durante il collaudo | Facilità d'uso | Collaudo della fase 1 |
| **Chi manterrà il sistema** | Andrea Pavan, come volontario; con la possibilità di affidarlo ad altri sviluppatori | Codice comprensibile, documentazione aggiornata, costi contenuti | README, documentazione nel codice (OpenAPI, test), account di servizio intestati all'associazione |

VERIF!CO, UniCredit, Brevo e Hostinger non sono stakeholder ma **fornitori**: compaiono fra le dipendenze del capitolo 7.

# 3. Destinatari e contesto d'uso

## 3.1 L'associazione

Effatà Italia Charity Organisation ODV è un'organizzazione di volontariato con sede in Italia che sostiene bambini e famiglie in condizioni di estrema povertà in Uganda: adozioni a distanza, costruzione di casette, affitto di terreni, animali da cortile, materassi, scarpe, sedie a rotelle, operazioni chirurgiche. È guidata dai due soci fondatori (presidente e amministratore); gli associati sono 10 e i volontari in Italia circa dodici; in Uganda l'attività è seguita da una referente locale, Silvia. La contabilità, le anagrafiche e la newsletter sono gestite con VERIF!CO; la comunicazione con i sostenitori passa oggi da un gruppo WhatsApp; le storie dei beneficiari vengono pubblicate sui social tramite un bot sviluppato internamente.

| | Valore | Fonte |
| --- | --- | --- |
| Sostenitori | Circa 700 padrini con un’adozione (690 nel 2025); 1.067 anagrafiche in VERIF!CO (1.021 persone, 46 enti) | VERIF!CO, ottobre 2026 |
| Donazioni | 2025: circa 567.000 € di erogazioni liberali in circa 1.850 movimenti; 2026, fino a settembre: circa 208.000 € | VERIF!CO, ottobre 2026 |
| Quota di adozione | Adozione scolastica: 180 € all’anno. Adozione in casa famiglia: 500 € all’anno, salvo un importo diverso per il singolo bambino. Senza rate | Associazione, ottobre 2026 e gennaio 2027 |
| Dati delle anagrafiche | Codice fiscale 99,6%, email 71%, cellulare 31%, indirizzo 3%; nessun IBAN | VERIF!CO, ottobre 2026 |
| Bambini adottati | circa 1.200 (1,5–1,7 per sostenitore; un solo sostenitore attivo per bambino) | Associazione, settembre 2026 |
| Famiglie seguite | *da verificare* (domanda nell’Allegato F) | |
| Interventi non di adozione all'anno | *da verificare* (domanda nell’Allegato F) | |
| Soci | 10 associati (presidente, tesoriere e 8 volontari, dal 23/05/2023); adesione con quota da aprire ad altri in futuro | VERIF!CO, ottobre 2026 |
| Amministratori | 2 (presidente e amministratore, soci fondatori; l'amministratore può coincidere con il tesoriere) | Associazione, settembre 2026 |
| Volontari in Italia | circa 12 | Associazione, settembre 2026 |
| Referente in Uganda | 1 (Silvia); oggi invia il materiale via WhatsApp | Associazione |
| Iscritti alla newsletter | *da verificare in VERIF!CO* (domanda nell’Allegato F) | |
| Canali delle donazioni | Conto UniCredit; campagne esterne (es. GoFundMe); calendario solidale (sito calendario.effataitalia.it, carta e Satispay tramite Stripe, dal 2026) | Associazione, ottobre 2026 |
| Archivio dei bambini | Non esiste un elenco digitale né un codice dei bambini: in VERIF!CO ci sono i padrini e, nelle note di 248 anagrafiche, il nome del bambino; il collegamento padrino–bambino è negli appunti cartacei della referente | Associazione, ottobre 2026 |
| Gestionale contabile | VERIF!CO Maxi (contabilità per competenza; piano dei conti attuale dal 2025) | Associazione, settembre 2026 |
| Estratto conto | Esportazione CSV/Excel, caricata ogni mese | Associazione, ottobre 2026 |
| Orari d'uso | Amministratori e volontari soprattutto la sera; sostenitori in qualsiasi momento, con picchi dopo l'invio della newsletter e a inizio anno (detrazioni) | Stima |
| Connettività | Buona in Italia; debole e costosa in Uganda (rilevante solo per l'accesso futuro dall'Uganda) | Associazione |

## 3.2 Gli archetipi

| ID | Archetipo | Contesto d'uso | Competenze digitali | Dispositivo principale | Frequenza d'uso |
| --- | --- | --- | --- | --- | --- |
| ARC-001 | **Amministratore** (presidente e amministratore) | Imputa le entrate, abbina le donazioni, rendiconta, prepara i dati per VERIF!CO, configura regole e permessi | Medio-alte: usa VERIF!CO e i fogli di calcolo | PC | Settimanale, più intensa a ogni importazione mensile e nella chiusura annuale (gennaio–febbraio) |
| ARC-002 | **Volontario** (circa 12) | Carica foto e dati dei beneficiari secondo i permessi ricevuti; spesso la sera, a partire dal materiale inviato da Silvia | Base o intermedie: usa WhatsApp e Telegram | PC la sera, smartphone | Settimanale o quotidiana |
| ARC-003 | **Sostenitore, simpatizzante e ospite** | Entra come ospite dal link della referente, si registra, dona o adotta, carica la quietanza, guarda foto e aggiornamenti; arriva spesso da un link nell'email o su WhatsApp | Base; molti sostenitori non sono giovani | Smartphone | Sporadica: 1–2 volte al mese, di più dopo una newsletter o una nuova foto |
| ARC-004 | **Socio** | Oltre a quanto fa il sostenitore, consulta quote e documenti associativi (fase 2) | Base | Smartphone o PC | Occasionale |

Una persona può avere più ruoli insieme (per esempio sostenitore e socio, oppure volontario e socio). La referente in Uganda non è per ora un utente del sistema: il suo accesso diretto è previsto in futuro (cap. 1.4).

## 3.3 Come si lavora oggi e come si lavorerà

**Oggi.** Molti sostenitori contattano Silvia, l'adozione parte, e il bonifico arriva spesso senza una registrazione a monte: i dati vanno ricostruiti dopo. Silvia invia ogni sera foto e notizie nel gruppo WhatsApp; un volontario le seleziona e le passa al bot, che genera i contenuti social e manda il ringraziamento al padrino. Gli estratti conto vengono inseriti a mano, riga per riga, in VERIF!CO, che invia poi le certificazioni per la detrazione. Le offerte del calendario solidale arrivano su un sito separato.

**Domani.**

1. Silvia manda nel gruppo WhatsApp foto e storia di un bisogno; il volontario le trascina nel bot, che pubblica sui social e crea la richiesta in bozza nel gestionale; l'amministratore la approva e la richiesta va in vetrina.
2. Silvia non gestisce più la donazione: manda al padrino interessato il collegamento della richiesta, oppure il link promozionale che per 7 giorni apre tutta la vetrina con la sola email.
3. Per donare la persona si registra come simpatizzante (nome, cognome, email, password) e alla prima donazione indica il codice fiscale ed eventualmente l'avente diritto alla detrazione.
4. Sceglie la richiesta o la voce fissa dal carrello e paga con carta o Satispay, oppure con bonifico e causale standard caricando la quietanza: parte la conferma di donazione con il ringraziamento.
5. Quando Silvia manda le foto dell'aiuto consegnato, il volontario le carica nel bot: escono sui social e diventano la rendicontazione che il sostenitore vede nella sua area.
6. L’amministratore vede il bonifico sul conto e conferma la donazione, che poi passa a VERIF!CO (a mano, finché non c’è l’importazione dell’estratto conto); a inizio anno VERIF!CO invia a tutti la certificazione per la detrazione.

Il bot social resta lo strumento con cui i volontari pubblicano; il suo collegamento con il gestionale è descritto nel capitolo 5.6 (FR-BOT) e nel capitolo 11.5, la sua struttura attuale nel documento `docs/bot/TECHNICAL-INTEGRATION.md`.

# 4. Panoramica e casi d’uso

## 4.1 Il Gestionale Effatà in poche righe

Il Gestionale Effatà è lo spazio online dell’associazione, raggiungibile dall’area riservata del sito o installabile sul telefono come un’app. Chi riceve dalla referente il link della vetrina può guardarla per una settimana lasciando solo l’email; chi vuole donare si registra come simpatizzante e, con la prima donazione, diventa sostenitore.

Il cuore è un “carrello solidale”, come nei negozi online, ma al posto dei prodotti ci sono richieste di sostegno vere: l’adozione scolastica di un bambino preciso, l’accoglienza di un bambino con disabilità nella casa famiglia Effatà, una carrozzina, una capretta o delle galline per una famiglia, un terreno, una casetta, delle scarpe. Ogni richiesta ha le foto e la storia che Silvia ci manda dall’Uganda, le stesse che pubblichiamo sui social e sul blog, e il suo costo. Il sostenitore sceglie, paga con la carta o con Satispay, oppure con un bonifico caricando la ricevuta della banca, e riceve subito la lettera di ringraziamento. Se nel frattempo qualcun altro ha già sostenuto la stessa richiesta, la sua donazione diventa un credito da usare per un’altra.

Da quel momento, nella sua area, segue ciò che ha sostenuto: l’iscrizione a scuola, le foto della consegna, i documenti, lo storico delle sue donazioni. Ognuno vede solo ciò che ha donato lui.

Per l’associazione, amministratori e volontari lavorano sugli stessi dati, ciascuno con i permessi che gli spettano; i volontari continuano a caricare dal bot le foto della referente, che arrivano anche nel gestionale. In una seconda fase i soci troveranno qui i documenti della vita associativa. I dati arrivano completi fin dall’inizio e passano a VERIF!CO in un’unica operazione, senza essere ricopiati a mano.

## 4.2 User flow e scenari

Per ogni storia principale (★ nel capitolo 5) sono descritti il percorso passo per passo, uno scenario concreto e gli scenari alternativi. Nomi, codici e importi sono di fantasia. Le storie del volontario VOL-01 e VOL-02 si svolgono nel bot; tutte le altre nel gestionale web.

### Amministratore (ARC-001)

| Voce | Contenuto |
| --- | --- |
| **Storia** | AMM-01 · Pubblicare una richiesta di sostegno |
| **User flow** | 1. Silvia manda nel gruppo WhatsApp foto e testi di un bisogno. 2. Il volontario trascina tutto nel bot e sceglie 🆘 Richiesta di aiuto, poi la categoria (es. adozione scolastica). 3. Il bot legge dal messaggio di Silvia il nome del bambino e chiede al gestionale i candidati, solo fra i bambini senza sostenitore: se ne resta uno chiede la conferma, altrimenti li mostra con codice, età, villaggio e foto profilo e il volontario tocca quello giusto; “Cerca fra tutti” allarga la ricerca, “Nessuno: è nuovo” spiega che il bambino va prima creato dall’amministratore. 4. Il bot propone il costo di listino; il volontario lo conferma o indica l’importo scritto da Silvia. 5. Il bot chiede al gestionale se la famiglia ha il modulo di consenso. 6. Nel foglio provini, l’anteprima numerata delle foto, il volontario tocca le foto per i social nell’ordine della storia. 7. Il bot pubblica i post e invia al gestionale tutte le foto (le scelte come pubbliche, le altre come riservate al padrino), i testi agganciati e il testo proposto per la vetrina. 8. Il gestionale crea la richiesta in bozza; l’amministratore la trova nell’email riassuntiva del giorno. 9. L’amministratore corregge se serve testo, foto, copertina, costo, oppure la rimanda al volontario con una nota, e la approva. 10. La richiesta compare in vetrina come “aperta” con il suo codice (RIC-0042); Silvia ne manda il collegamento ai padrini interessati. |
| **Scenario principale** | Martedì sera Silvia scrive nel gruppo: “Grace, 7 anni, vorrebbe andare a scuola”, con venti foto. Marta, volontaria, le trascina nel bot; delle tre Grace in archivio solo una non ha un sostenitore, BAM-0215, e Marta conferma guardando la foto profilo. Sceglie otto foto per i social, nell’ordine del racconto. Il post esce, la bozza arriva nel gestionale. Mercoledì mattina l’amministratore riceve l’email “1 bozza da approvare”, cambia la foto di copertina e approva. Giovedì una sostenitrice apre il collegamento ricevuto da Silvia e sostiene Grace con la carta. |
| **Scenari alternativi** | **Più candidati:** il bot li mostra con età, villaggio e foto profilo, il volontario sceglie. **Bambino non in archivio:** il bot avvisa il volontario e non invia nulla al gestionale; l’amministratore crea la scheda, con la famiglia e il modulo di consenso, e il gestionale assegna il codice; poi il volontario rimanda le foto. **Famiglia senza modulo di consenso:** il bot non pubblica sui social, le foto arrivano comunque al gestionale ma restano non visibili e la bozza non si può approvare finché il modulo non è caricato. **Bozza da correggere:** l’amministratore la corregge o la rimanda al volontario con una nota. **Gestionale non raggiungibile:** il post esce, il bot mette l’invio in coda, ritenta ogni 10 minuti e avvisa il volontario quando è arrivato. **Volontario senza permesso:** il bot non mostra il bottone 🆘. **Costo da cambiare dopo un pagamento:** non si può più; storia e foto restano modificabili. **Nessun sostenitore dopo 30 giorni:** la richiesta compare fra le segnalazioni. |

| Voce | Contenuto |
| --- | --- |
| **Storia** | AMM-04 · Importare l’estratto conto e confermare le donazioni (extra finale, cap. 17.2; fino ad allora l’amministratore conferma i bonifici a mano, AC-10) |
| **User flow** | 1. All’inizio del mese l’amministratore scarica da UniCredit l’estratto del mese precedente (CSV o Excel); la sezione Scadenze glielo ricorda entro il giorno 10. 2. Nel gestionale apre “Contabilità → Importa estratto conto” e carica il file. 3. Il gestionale ignora le uscite e scarta i movimenti già importati. 4. Per ogni entrata cerca la corrispondenza: una donazione dichiarata con quietanza (stesso importo, data vicina, causale standard) passa a “confermata”; un versamento di Stripe viene collegato ai pagamenti con carta e Satispay già registrati, compresi quelli del calendario solidale; un IBAN già noto viene abbinato al suo sostenitore; un nome nella causale che corrisponde a un sostenitore diventa una proposta di abbinamento. 5. Il gestionale mostra il riepilogo, per esempio “58 confermate · 3 versamenti Stripe quadrati · 6 da abbinare · 1 anomalia”. 6. Per ogni entrata da abbinare l’amministratore conferma la proposta con un clic, oppure collega l’entrata a un sostenitore esistente (e l’IBAN viene ricordato), crea un’anagrafica da completare o la mette nella Cassa sostegno. 7. Le anomalie restano nella vista d’insieme finché l’amministratore non le risolve. 8. Le donazioni confermate sono pronte per i file di VERIF!CO (AMM-06). |
| **Scenario principale** | Il 5 novembre l’amministratore carica l’estratto di ottobre: 72 righe. In un minuto il gestionale conferma 58 donazioni dichiarate e quadra i 3 versamenti di Stripe. Restano 6 bonifici da IBAN sconosciuti: 4 sono di padrini storici, riconosciuti dal nome nella causale, e li collega con un clic; 1 è di una persona nuova, di cui crea l’anagrafica da completare; 1 ha la causale “offerta” e va nella Cassa sostegno. In un quarto d’ora ottobre è chiuso. |
| **Scenari alternativi** | **File già caricato** o periodo che si sovrappone: le righe già presenti vengono riconosciute e non si duplicano. **Formato del file sbagliato** (non CSV/Excel, o colonne diverse da quelle attese): errore chiaro, nulla viene importato. **Quietanza senza bonifico:** la donazione dichiarata non si trova nel mese e diventa un’anomalia; l’amministratore aspetta il mese successivo oppure annulla la donazione e riapre la richiesta. **Versamento di Stripe che non torna** (es. un rimborso o una commissione diversa): anomalia, con la differenza indicata. **Importo diverso dalla quietanza:** se è maggiore, la differenza va nella Cassa sostegno; se è minore, l’amministratore riceve una segnalazione. **Estratto non importato entro il giorno 10:** il promemoria resta in Scadenze. **Volontario** che prova a importare: operazione negata. |

| Voce | Contenuto |
| --- | --- |
| **Storia** | AMM-06 · Preparare il caricamento in VERIF!CO (extra finale, cap. 17.2) |
| **User flow** | 1. Chiuso l’estratto del mese (AMM-04), l’amministratore apre “Contabilità → Prepara VERIF!CO” e sceglie il mese. 2. Il gestionale controlla le quadrature: esclude le donazioni ancora “dichiarate” o con anomalie aperte e dice quante sono; se i totali non tornano, blocca e mostra la differenza. 3. File 1, anagrafiche: i sostenitori nuovi o modificati nel mese, con il codice fiscale e un’email uguale a quella usata nei pagamenti. 4. File 2, bonifici: il tracciato master, una riga per ogni bonifico confermato, con importo, data, causale, IBAN del mittente e progetto. 5. File 3, pagamenti con carta e Satispay: il tracciato Stripe, una riga per ogni pagamento (calendario compreso), con l’email del donatore e il progetto. 6. Il gestionale indica l’ordine di caricamento, prima le anagrafiche e poi i movimenti, e ricorda che i versamenti di Stripe sull’estratto si registrano come giroconto, non come donazioni. 7. L’amministratore carica i file in VERIF!CO da “Contabilità → Importazione movimenti” e segna nel gestionale il mese come “caricato”. 8. Da quel momento ogni correzione su quel mese resta tracciata, e il gestionale avvisa che va riportata anche in VERIF!CO. |
| **Scenario principale** | Il 6 novembre, chiuso ottobre, l’amministratore prepara i file: 4 anagrafiche nuove, 61 bonifici, 9 pagamenti con carta. I totali tornano. Carica le anagrafiche in VERIF!CO, poi i due file dei movimenti, e segna ottobre come caricato. In tutto dieci minuti, senza ricopiare nulla. |
| **Scenari alternativi** | **Totali che non tornano:** l’esportazione resta bloccata finché la differenza non viene risolta (NFR-17). **Mese già caricato:** il gestionale avvisa prima di rigenerare i file, per evitare doppi caricamenti. **Email usata da più anagrafiche:** il gestionale la segnala prima di generare il file Stripe, perché VERIF!CO collegherebbe il pagamento alla persona sbagliata. **Donatore senza codice fiscale:** la donazione entra nei file, ma il donatore finisce nell’elenco di chi non riceverà la certificazione (FR-VER-03). **Volontario:** operazione negata. |

### Volontario (ARC-002)

| Voce | Contenuto |
| --- | --- |
| **Storia** | VOL-01 · Caricare le prove di realizzazione |
| **User flow** | 1. Silvia manda nel gruppo WhatsApp le foto di un aiuto consegnato, per esempio la casa finita della famiglia di Mary. 2. Il volontario le trascina tutte nel bot, con i testi di Silvia agganciati come didascalia o con “Rispondi”. 3. Il bot chiede il tipo, ✅ Aiuto consegnato, poi la categoria: costruzione casa. 4. Il bot legge “Mary” dal messaggio e chiede al gestionale i candidati solo fra i beneficiari con un intervento pagato e prove mancanti: ne resta uno, la famiglia FAM-0045, e il volontario conferma. 5. Il gestionale manda le voci mancanti della checklist della casa (foto della casa finita, contratto, fattura); l’AI del bot propone “Foto della casa finita”, il volontario conferma con un tocco. 6. Il bot controlla il consenso della famiglia. 7. Il volontario sceglie nel foglio provini le foto per i social, nell’ordine della storia; il bot pubblica il post, con il nome della sostenitrice solo se ha acconsentito. 8. Il gestionale riceve tutte le foto: la voce “Foto della casa finita” risulta completata e la sostenitrice vede subito le foto nella sua area. 9. Con tutte le prove della checklist l’intervento diventa “rendicontato”. |
| **Scenario principale** | Giovedì sera Silvia manda sei foto della nuova casa di Mary e dei suoi figli. Luca, volontario, le trascina nel bot e sceglie ✅ Aiuto consegnato → Costruzione casa. Il bot propone una sola famiglia, FAM-0045 (casa pagata, mancano le foto della casa finita), e Luca conferma; poi conferma la voce “Foto della casa finita” proposta dall’AI e sceglie tre foto per i social. Il post esce con “Grazie a Maria R. di Treviso”; pochi minuti dopo la sostenitrice trova nella sua area le sei foto con le parole di Silvia. |
| **Scenari alternativi** | **Voce fissa:** per una consegna di materassi il volontario sceglie ✅ Aiuto consegnato → Materassi e la famiglia che li ha ricevuti; tutte le donazioni per i materassi ancora da rendicontare ricevono le foto di quella consegna, senza contare i pezzi (FR-INT-08). **Nessun intervento pagato per quel bambino:** con “Cerca fra tutti” il volontario lo trova, le foto vanno nella scheda come aggiornamento e l’amministratore riceve una segnalazione. **Famiglia senza modulo di consenso:** foto archiviate, nessun post; il sostenitore vede solo “consegna avvenuta” con la data. **Foto di bambini diversi nello stesso messaggio:** invii separati. **Gestionale non raggiungibile:** coda e nuovo tentativo ogni 10 minuti. **Prova caricata per errore:** l’amministratore la nasconde. **Volontario senza permesso:** il bot non mostra ✅. |

| Voce | Contenuto |
| --- | --- |
| **Storia** | VOL-02 · Aggiornare la scheda di un bambino |
| **User flow** | 1. Silvia manda nel gruppo foto o notizie di un bambino adottato: Grace che gioca, la pagella del primo trimestre, “Grace sta bene, ha imparato a leggere”. 2. Il volontario trascina tutto nel bot e sceglie ✅ Aiuto consegnato, categoria adozione scolastica. 3. Il bot cerca solo fra i bambini con un’adozione attiva e propone Grace (BAM-0215); il volontario conferma. 4. L’adozione non ha una checklist: l’invio è un aggiornamento della scheda (FR-ADO-06); per un intervento il volontario sceglie invece “Nessuna: solo aggiornamento” fra le voci della checklist. 5. Se c’è un testo, il bot chiede “Contiene informazioni sulla salute?”. 6. Nel foglio provini il volontario sceglie le foto per i social, se vuole pubblicarne; se non ne sceglie nessuna, il bot non pubblica nulla. 7. Il gestionale aggiunge foto, pagella e notizie alla scheda di Grace, con i testi di Silvia agganciati; le foto non scelte per i social sono riservate alla madrina, che vede tutto subito. |
| **Scenario principale** | Domenica sera Silvia manda tre foto di Grace che gioca con le compagne e scrive “Ha imparato a leggere”. Marta le carica dal bot come aggiornamento, risponde “No” alla domanda sulla salute e sceglie una foto per i social. La madrina trova nella sua area le tre foto con la frase di Silvia. |
| **Scenari alternativi** | **Notizia sulla salute** (es. “Grace è stata in ospedale”): con “Sì” il testo va nel campo sanitario, visibile solo all’amministratore, e non esce sui social; senza il consenso della famiglia alle informazioni sulla salute il testo non viene registrato (FR-CON-01). **Bambino senza padrino:** il contenuto resta nella scheda e lo vedrà il prossimo padrino (FR-ADO-02). **Famiglia senza modulo di consenso:** foto archiviate ma non visibili, nessun post. **Volontario senza permesso di aggiornare le schede:** il bot non gli mostra l’opzione. **Gestionale non raggiungibile:** coda e nuovo tentativo. |

| Voce | Contenuto |
| --- | --- |
| **Storia** | VOL-03 · Consultare le cose da fare (gestionale web) |
| **User flow** | 1. Il volontario apre il gestionale dal PC o dal telefono e va su “Cose da fare”. 2. Vede solo le voci consentite dai suoi permessi, dalla più vecchia: interventi pagati con prove mancanti (es. casa senza le foto della costruzione); richieste in bozza da completare; bambini senza aggiornamenti da 6 mesi. 3. Tocca “Prendo in carico” su una voce: gli altri volontari vedono il suo nome accanto. 4. Chiede a Silvia il materiale mancante e lo carica dal bot; quando arriva, la voce sparisce da sola dall’elenco. |
| **Scenario principale** | Lunedì sera Marta apre “Cose da fare”: 7 voci. La più vecchia è la carrozzina di Joseph, pagata da due mesi e senza le foto della consegna. La prende in carico e scrive a Silvia su WhatsApp; giovedì arrivano le foto di Joseph con la carrozzina, Marta le carica dal bot e la voce scompare. |
| **Scenari alternativi** | **Voce già presa** da un altro volontario: la vede, ma non la può prendere; l’amministratore può riassegnarla. **Elenco lungo:** filtri per tipo e per villaggio, e pagine. **Presa in carico senza novità da 30 giorni:** la voce torna libera e l’amministratore riceve una segnalazione. **Voce fuori dai propri permessi:** il volontario non la vede. |

### Simpatizzante e sostenitore (ARC-003)

| Voce | Contenuto |
| --- | --- |
| **Storia** | SOS-03 · Scegliere una richiesta di sostegno |
| **User flow** | 1. Una persona scrive a Silvia che vorrebbe aiutare; Silvia le manda il link promozionale della vetrina, oppure il collegamento di una richiesta precisa. 2. Chi non ha un account lascia solo l’email, prende visione dell’informativa privacy e riceve un link per entrare: per 7 giorni è ospite e vede tutta la vetrina, con le sole foto pubbliche e senza poterle scaricare. Chi è registrato accede come sempre. 3. Nella vetrina trova le richieste personali aperte (foto, storia, costo), le voci fisse e la card “Adotta un giorno” del calendario solidale, e filtra per tipo e costo. 4. Mette nel carrello una richiesta, oppure una voce fissa indicando “quanti” (es. 3 materassi × 10 € = 30 €) solo per calcolare l’importo. 5. Può salvare una richiesta nei preferiti o condividerla su WhatsApp. 6. Al 5° giorno l’ospite riceve un promemoria; per donare si registra (nome, cognome, email, password) e ritrova il carrello. |
| **Scenario principale** | Sabato Paolo scrive a Silvia che vorrebbe dare una mano, ma non sa come. Silvia gli manda il link promozionale. Paolo lascia l’email, entra e gira la vetrina: le adozioni, poi i materassi e gli animali. Mette nel carrello due galline e l’affitto di un terreno per la famiglia di Moses, e condivide la richiesta del terreno con la moglie. Lunedì si registra e passa al pagamento (SOS-04). |
| **Scenari alternativi** | **Richiesta già sostenuta:** mostra “Sostenuto ✓”, non è più acquistabile e vengono proposte richieste simili. **Carrello lasciato a metà:** alla chiusura della sessione il contenuto passa nei preferiti. **Famiglia senza modulo di consenso:** la richiesta non compare nella vetrina. **Accesso ospite scaduto:** la persona può chiedere un nuovo link con la stessa email. **Ospite che prova a donare o a scaricare una foto:** gli viene chiesto di registrarsi; le foto non si scaricano. |

| Voce | Contenuto |
| --- | --- |
| **Storia** | SOS-04 · Donare con carta |
| **User flow** | 1. La sostenitrice, o l’ospite che ha appena completato la registrazione, apre il carrello: per esempio l’adozione di Grace, 180 €. 2. Sceglie “Paga con carta”. Il gestionale chiede solo i dati mancanti per la certificazione (codice fiscale ed eventuale avente diritto diverso), spiegando a cosa servono. 3. Legge e accetta la regola “Come funziona la tua donazione”: la donazione si conclude solo con il pagamento, e se un altro paga prima nasce un credito solidale. 4. Paga sulla pagina sicura di Stripe, con carta o Satispay; i dati della carta non passano mai dal gestionale. 5. Torna al gestionale: la donazione è confermata e la richiesta passa a “Sostenuto ✓”. 6. Riceve subito l’email di conferma con il ringraziamento, con l’indicazione che non vale ai fini fiscali e che la certificazione arriverà dall’associazione entro marzo. 7. Nella sua area trova Grace con lo stato “pagato”. |
| **Scenario principale** | Martedì sera Laura riceve da Silvia il link promozionale, lascia l’email e gira la vetrina. Si innamora della storia di Grace, la mette nel carrello, si registra, inserisce il codice fiscale e paga con la carta. Dopo un minuto riceve l’email di ringraziamento, e nella sua area vede Grace con la scritta “Pagato”. |
| **Scenari alternativi** | **Carta rifiutata o pagamento abbandonato:** nulla viene registrato, la richiesta resta disponibile e si può riprovare. **Un altro ha pagato la stessa richiesta un attimo prima:** la donazione diventa un credito solidale di 180 € per un’altra adozione, e Laura riceve un messaggio che lo spiega. **Conferma di Stripe che non arriva al gestionale:** il controllo periodico con Stripe la recupera e la registra una sola volta. **Codice fiscale non valido:** errore chiaro prima del pagamento. **Codice fiscale non indicato:** si può donare lo stesso, con l’avviso che non arriverà la certificazione. **Voce fissa** (3 materassi, 30 €): stesso percorso, senza “Sostenuto ✓”, perché le voci fisse restano sempre disponibili. |

| Voce | Contenuto |
| --- | --- |
| **Storia** | SOS-07 · Seguire ciò che ho sostenuto |
| **User flow** | 1. La madrina entra nella sua area quando vuole, dal link nell’email di conferma, oppure dall’avviso “Ci sono novità per Grace” (fase 2). 2. Vede Grace con l’adozione attiva, l’anno 2026 pagato e il prossimo rinnovo (FR-ADO-04). 3. Apre la sequenza degli aggiornamenti, dalla più recente: foto pubbliche e riservate, ognuna con il testo di Silvia, notizie e pagelle (iscrizione, divisa, fine anno…). 4. Può scaricare una foto per sé, con l’avviso che ritrae una minore e non va pubblicata né condivisa. 5. A fine anno riceve il promemoria del rinnovo per l’anno successivo. 6. Per una voce fissa (es. 3 materassi) vede “In attesa di consegna” e poi, alla consegna, le foto con “Consegnato”. |
| **Scenario principale** | A novembre Laura riceve l’email “Grace ha ricevuto la divisa”. Apre il link, vede le tre foto con le parole di Silvia (“È felicissima, l’ha indossata subito”) e ne scarica una da tenere sul telefono. |
| **Scenari alternativi** | **Famiglia senza modulo di consenso:** Laura vede le notizie e le date degli aggiornamenti (“divisa consegnata il 12/11”), ma non le foto. **Adozione chiusa:** vede i contenuti fino alla data di chiusura, nulla dopo. **Bambino non suo**, aperto da un altro collegamento: accesso negato. **Padrino storico non ancora abbinato:** vede le proprie donazioni e il messaggio “Stiamo ritrovando il tuo bambino: presto vedrai le sue foto”. |

# 5. Requisiti funzionali

Le user story descrivono ciò che ogni ruolo deve poter fare, nel formato **Come** [ruolo] **voglio** [azione] **così da** [beneficio]. Ogni storia ha i suoi acceptance criteria nel formato **Dato che / Quando / Allora**, uno per condizione, e almeno uno riguarda ciò che **viene negato**. Le regole che le storie lasciano aperte sono decise nel capitolo 5.6 con un identificativo **FR-[AREA]-[NN]**.

Le storie segnate con ★ sono le principali di ogni ruolo: per ciascuna il capitolo 4.2 descrive user flow, scenario principale e scenari alternativi.

Il materiale che la referente manda dall’Uganda entra nel gestionale soprattutto dal bot social, che i volontari già usano: un solo caricamento pubblica sui social e alimenta richieste, schede e rendicontazione (FR-BOT-01…08). Le stesse operazioni si possono fare anche dalle schermate del gestionale.

## 5.1 Riepilogo delle user story

| ID | Ruolo | Storia | Fase | AC |
| --- | --- | --- | --- | --- |
| AMM-01 ★ | Amministratore | Pubblicare una richiesta di sostegno | 1 | 7 |
| AMM-02 | Amministratore | Gestire famiglie e bambini | 1 | 7 |
| AMM-03 | Amministratore | Chiudere e riaffidare un’adozione | 1 | 6 |
| AMM-04 ★ | Amministratore | Importare l’estratto conto e confermare le donazioni | 1 (extra finale) | 10 |
| AMM-05 | Amministratore | Imputare le entrate | 1 | 5 |
| AMM-06 ★ | Amministratore | Preparare il caricamento in VERIF!CO | 1 (extra finale) | 9 |
| AMM-07 | Amministratore | Vedere tutto: numeri, andamento, anomalie | 1 | 7 |
| AMM-08 | Amministratore | Configurare permessi e impostazioni | 1 | 6 |
| AMM-09 | Amministratore | Recuperare padrini e bambini già seguiti | 1 | 6 |
| AMM-10 | Amministratore | Approvare le letterine | 1 e 2 | 5 |
| VOL-01 ★ | Volontario | Caricare le prove di realizzazione | 1 | 7 |
| VOL-02 ★ | Volontario | Aggiornare la scheda di un bambino | 1 | 10 |
| VOL-03 ★ | Volontario | Consultare le cose da fare | 1 | 6 |
| VOL-04 | Volontario | Usare il bot collegato al gestionale | 1 | 6 |
| SOS-01 | Ospite e simpatizzante | Entrare e registrarsi | 1 | 12 |
| SOS-02 | Sostenitore | Completare i miei dati | 1 | 5 |
| SOS-03 ★ | Ospite, simpatizzante e sostenitore | Scegliere una richiesta di sostegno | 1 | 10 |
| SOS-04 ★ | Sostenitore | Donare con carta | 1 | 5 |
| SOS-05 | Sostenitore | Donare con bonifico | 1 | 9 |
| SOS-06 | Sostenitore | Usare il credito solidale | 1 | 6 |
| SOS-07 ★ | Sostenitore | Seguire ciò che ho sostenuto | 1 | 11 |
| SOS-08 | Sostenitore | Storico e riepilogo annuale | 1 | 7 |
| SOS-09 | Sostenitore | Preferenze e dati sensibili | 1 | 6 |
| SOS-10 | Sostenitore | Letterine e regali | 1 e 2 | 9 |
| SOC-01 | Socio | Aderire e gestire la mia quota | 2 | 7 |
| SOC-02 | Socio | Consultare convocazioni e verbali | 2 | 4 |
| SOC-03 | Socio | Consultare i bilanci | 2 | 2 |

Con la v3.2 alcuni acceptance criteria di storie della fase 1 passano in fase 2 (cap. 17.2): AMM-06 AC-08, AMM-07 AC-02 e AC-03, SOS-08 AC-02. Nella tabella il numero degli AC resta quello complessivo.

Con la v3.9 AMM-04 e AMM-06 sono un **extra finale**: si sviluppano per ultime (cap. 17.2). Restano nel resto della fase 1 la conferma a mano dei bonifici (AMM-04 AC-10) e l’avviso sulla validità fiscale (AMM-06 AC-07). Di AMM-05 passano all’extra AC-02, AC-03 e AC-04, che lavorano sulle entrate importate.

Con la v3.20 le storie delle letterine sono divise fra le due fasi: in fase 1 SOS-10 AC-01…04 e AMM-10 AC-01 e AC-02 (dal bambino al padrino); in fase 2 SOS-10 AC-05…09 e AMM-10 AC-03…05 (dal padrino al bambino, e pacchi).

## 5.2 Amministratore

### AMM-01 · Pubblicare una richiesta di sostegno ★

**Come** Amministratore **voglio** pubblicare nel carrello solidale una richiesta con foto, storia e costo **così da** trovare un sostenitore per quel bambino o quel progetto.

- **AC-01** · **Dato che** un volontario abilitato ha preparato una richiesta in bozza, dal bot o dal gestionale, **Quando** la approvo, **Allora** la richiesta riceve il suo codice (es. RIC-0042) e compare nella vetrina con stato “aperta”, con le sole foto pubbliche. (FR-COD-01, FR-FOTO-01)
- **AC-02** · **Dato che** la famiglia del beneficiario non ha il modulo di consenso caricato, **Quando** provo ad approvare la richiesta, **Allora** il sistema lo impedisce e me lo segnala. (FR-CON-01)
- **AC-03** · **Dato che** sono un Volontario o un Sostenitore, **Quando** provo a pubblicare una richiesta, **Allora** l’operazione viene negata.
- **AC-04** · **Dato che** una richiesta ha già ricevuto un pagamento, **Quando** provo a modificarne il costo, **Allora** l’operazione viene negata; storia e foto restano modificabili. (FR-INT-04)
- **AC-05** · **Dato che** una richiesta è aperta da più di 30 giorni senza sostenitori, **Quando** apro la vista d’insieme, **Allora** la trovo fra le segnalazioni. (FR-IMP-01)
- **AC-06** · **Dato che** apro una bozza, **Quando** la controllo, **Allora** posso correggere testo, foto, copertina, ordine e costo proposto dal volontario, oppure rimandarla al volontario con una nota.
- **AC-07** · **Dato che** sono l’amministratore, **Quando** apro la scheda di una richiesta, **Allora** vedo a che punto è: preparata, approvata, sostenuta, pagamento confermato, aiuto consegnato, visibile a chi ha donato.

**Regole collegate.** Pubblicare significa rendere visibile la richiesta nella vetrina del gestionale; la pubblicazione sui social resta al bot. Le bozze da approvare arrivano all’amministratore anche con un’email riassuntiva giornaliera, disattivabile (FR-IMP-01). Il volontario abilitato può cancellare le bozze create da lui, finché non sono approvate; l’amministratore può cancellarle tutte. Una richiesta per un bambino si approva solo se la sua scheda è confermata. Il flusso dal bot è descritto nel capitolo 4.2.

### AMM-02 · Gestire famiglie e bambini

**Come** Amministratore **voglio** creare e aggiornare famiglie e bambini con i loro consensi **così da** avere un archivio completo e conforme.

- **AC-01** · **Dato che** sono autenticato come Amministratore, **Quando** creo una famiglia con i suoi bambini, **Allora** ogni bambino riceve automaticamente un codice univoco (es. BAM-0102) ed è collegato alla famiglia. (FR-COD-01)
- **AC-02** · **Dato che** invio dati incompleti o non validi, **Quando** confermo, **Allora** ricevo l’indicazione puntuale dei campi errati e nulla viene salvato.
- **AC-03** · **Dato che** esiste già un bambino con lo stesso nome e la stessa data di nascita, **Quando** ne creo uno nuovo, **Allora** il sistema mi avvisa del possibile doppione e decido io se proseguire.
- **AC-04** · **Dato che** un bambino esce dal programma, **Quando** lo segnalo con data e motivo, **Allora** non viene cancellato, passa allo stato “uscito dal programma” e il suo storico resta consultabile. Le sue richieste aperte passano a “chiusa” e non sono più acquistabili; le bozze restano, ma non si possono approvare. Le richieste già sostenute non cambiano: decide l’amministratore.
- **AC-05** · **Dato che** sono un Volontario, **Quando** consulto una scheda, **Allora** non vedo i dati sensibili (dati sanitari, modulo di consenso) e non posso creare famiglie o bambini. (FR-RUO-02)
- **AC-06** · **Dato che** sono un Sostenitore, **Quando** consulto la scheda del bambino che sostengo, **Allora** vedo nome, età, scuola, distretto e foto, ma non il cognome né il luogo esatto in cui vive. (FR-RUO-04)
- **AC-07** · **Dato che** la famiglia ha dato il consenso al compleanno, **Quando** il sostenitore consulta la scheda, **Allora** vede giorno e mese del compleanno, senza l’anno; senza consenso non lo vede. (FR-ADO-05)

**Regole collegate.** Solo l’amministratore crea famiglie e bambini; se un bambino non è in archivio il bot avvisa il volontario, che rimanda le foto quando la scheda è pronta (FR-BOT-05). Il volontario aggiorna foto, pagelle e notizie (VOL-02). I codici li genera il gestionale: non esiste un codice precedente da conservare (FR-COD-01). La casa famiglia è registrata come una famiglia, con la referente come tutore. Nessun bambino viene cancellato: si archivia. Dati obbligatori: nome, data di nascita, famiglia, villaggio; facoltativi: cognome, scuola e classe (Allegato B).

### AMM-03 · Chiudere e riaffidare un’adozione

**Come** Amministratore **voglio** chiudere un’adozione e affidare il bambino a un nuovo sostenitore **così da** garantirgli continuità.

- **AC-01** · **Dato che** un bambino ha un’adozione attiva, **Quando** la chiudo indicando data e motivo, **Allora** il bambino torna disponibile e posso preparare per lui una nuova richiesta di sostegno.
- **AC-02** · **Dato che** un bambino ha già un’adozione attiva, **Quando** provo ad aprirne una seconda, **Allora** il sistema lo impedisce con un errore esplicito. (FR-ADO-01)
- **AC-03** · **Dato che** il bambino è stato riaffidato, **Quando** il nuovo sostenitore apre la sua scheda, **Allora** vede tutto lo storico del bambino e nessun dato del sostenitore precedente. (FR-ADO-02)
- **AC-04** · **Dato che** la mia adozione è stata chiusa, **Quando** accedo all’area riservata, **Allora** vedo le informazioni del bambino fino alla data di chiusura e nulla di successivo. (FR-ADO-03)
- **AC-05** · **Dato che** chiudo un’adozione, **Quando** confermo, **Allora** il sostenitore riceve un’email di ringraziamento per il sostegno dato, con l’invito a scoprire un’altra richiesta. (FR-RING-01)
- **AC-06** · **Dato che** un padrino non ha pagato il rinnovo dopo il promemoria, **Quando** apro le Scadenze, **Allora** vedo l’adozione fra quelle non rinnovate e posso chiuderla con il motivo “mancato rinnovo” e riaffidare il bambino a un altro sostenitore. (FR-ADO-04)

### AMM-04 · Importare l’estratto conto e confermare le donazioni ★

**Come** Amministratore **voglio** caricare ogni mese l’estratto conto della banca e confermare le donazioni **così da** verificare ciò che è stato dichiarato.

*Extra finale (cap. 17.2): si sviluppa per ultima. Fino ad allora l’associazione conferma i bonifici uno per uno (AC-10).*

- **AC-01** · **Dato che** carico il file CSV/Excel dell’estratto conto, **Quando** l’importazione termina, **Allora** le donazioni dichiarate ritrovate passano a “confermate” e le altre entrate compaiono nell’elenco “da abbinare”. (FR-DON-02)
- **AC-02** · **Dato che** un’entrata proviene da un IBAN sconosciuto, **Quando** la collego a un sostenitore, **Allora** il sistema salva quell’IBAN nella sua scheda e lo riconosce automaticamente nelle importazioni successive.
- **AC-03** · **Dato che** una donazione dichiarata con quietanza non compare nell’estratto del periodo, **Quando** l’importazione termina, **Allora** viene segnalata come anomalia nella vista d’insieme.
- **AC-04** · **Dato che** nell’estratto c’è un versamento cumulativo del fornitore dei pagamenti con carta, **Quando** lo importo, **Allora** viene collegato ai pagamenti con carta e Satispay già registrati e non genera nuove donazioni; per VERIF!CO è un giroconto (FR-VER-02).
- **AC-05** · **Dato che** ricarico un estratto conto già importato, oppure due file con periodi sovrapposti, **Quando** confermo, **Allora** i movimenti già presenti non vengono duplicati.
- **AC-06** · **Dato che** sono un Volontario, **Quando** provo a caricare un estratto conto, **Allora** l’operazione viene negata.
- **AC-07** · **Dato che** carico il file mensile delle donazioni del calendario solidale, **Quando** l’importazione termina, **Allora** ogni giorno adottato compare come donazione confermata, imputata al sostegno della casa famiglia, con l’anagrafica del donatore, e i versamenti del fornitore delle carte tornano con le quadrature. (FR-CAN-03)
- **AC-08** · **Dato che** un’entrata proviene da un IBAN sconosciuto ma la causale contiene il nome di un sostenitore, **Quando** l’importazione termina, **Allora** il gestionale mi propone l’abbinamento e io lo confermo con un clic; senza conferma l’entrata resta da abbinare.
- **AC-09** · **Dato che** è il giorno 10 del mese e l’estratto del mese precedente non è stato importato, **Quando** apro la sezione Scadenze, **Allora** trovo il promemoria dell’importazione. (FR-REP-01, FR-IMP-01)
- **AC-10** · **Dato che** vedo sul conto il bonifico di una donazione dichiarata, **Quando** la confermo, **Allora** passa a “confermata” e resta registrato chi l’ha fatto e quando; un Volontario non può farlo. (FR-DON-02)

**Regole collegate.** Un’entrata da IBAN sconosciuto si collega a un sostenitore esistente, a una nuova anagrafica da completare oppure alla Cassa sostegno Effatà. Il nome nella causale produce solo una proposta, mai un abbinamento automatico. Le uscite presenti nell’estratto vengono ignorate: la contabilità resta in VERIF!CO (cap. 1.4). Il formato del file UniCredit va verificato su una copia anonimizzata (DIP-01).

### AMM-05 · Imputare le entrate

**Come** Amministratore **voglio** imputare ogni entrata a un intervento, a una raccolta fondi o alla Cassa sostegno **così da** sapere a cosa serve ogni euro.

- **AC-01** · **Dato che** un’entrata ha una causale standard o proviene dal carrello, **Quando** viene confermata, **Allora** è imputata automaticamente alla richiesta corrispondente.
- **AC-02** · **Dato che** un’entrata ha una causale libera, **Quando** la imputo a mano a uno o più interventi, **Allora** la parte che non corrisponde a nessun intervento va nella Cassa sostegno Effatà. (FR-INT-05, FR-INT-06)
- **AC-03** · **Dato che** un’entrata proviene da una campagna esterna, **Quando** la imputo, **Allora** viene collegata alla raccolta fondi corrispondente. (FR-CAN-01)
- **AC-04** · **Dato che** un’imputazione è già stata esportata verso VERIF!CO, **Quando** la correggo, **Allora** la modifica resta registrata con chi e quando, e il sistema segnala che va riportata anche in VERIF!CO. (NFR-17)
- **AC-05** · **Dato che** sono un Volontario, **Quando** provo a imputare un’entrata, **Allora** l’operazione viene negata.

**Regole collegate.** In fase 1 l’imputazione automatica avviene solo con la causale standard o con il pagamento dal carrello; le causali libere si imputano a mano. La proposta automatica dell’imputazione con l’AI è in fase 2. Prima dell’esportazione le correzioni sono libere, dopo sono tracciate.

### AMM-06 · Preparare il caricamento in VERIF!CO ★

**Come** Amministratore **voglio** generare ogni mese i file per il caricamento massivo in VERIF!CO **così da** non ricopiare più movimenti e anagrafiche a mano.

*Extra finale (cap. 17.2): si sviluppa per ultima. Fino ad allora l’associazione inserisce i movimenti in VERIF!CO a mano, come oggi.*

- **AC-01** · **Dato che** esistono donazioni confermate nel periodo scelto, **Quando** genero i file, **Allora** ottengo i bonifici nel tracciato master e i pagamenti con carta e Satispay nel tracciato Stripe, una riga per pagamento, con solo importi positivi e il progetto o la raccolta fondi. (FR-VER-01, FR-VER-02)
- **AC-02** · **Dato che** nel periodo si sono registrati nuovi sostenitori o qualcuno ha modificato i propri dati, **Quando** genero i file, **Allora** ottengo anche il file delle anagrafiche da creare o aggiornare in VERIF!CO, con codice fiscale ed email uguale a quella usata nei pagamenti, e l’indicazione di caricarlo prima dei movimenti.
- **AC-03** · **Dato che** alcune donazioni sono ancora “dichiarate” o hanno anomalie aperte, **Quando** genero i file, **Allora** sono escluse e me ne viene indicato il numero.
- **AC-04** · **Dato che** un movimento è già stato esportato, **Quando** genero di nuovo i file dello stesso periodo, **Allora** il sistema me lo segnala per evitare doppi caricamenti.
- **AC-05** · **Dato che** i totali dei file non coincidono con le donazioni confermate del periodo, **Quando** li genero, **Allora** il sistema blocca l’esportazione e segnala la differenza. (NFR-17)
- **AC-06** · **Dato che** sono un Volontario, **Quando** provo a generare i file, **Allora** l’operazione viene negata.
- **AC-07** · **Dato che** un sostenitore riceve la conferma di donazione dal gestionale, **Quando** la legge, **Allora** vi trova l’indicazione che non è valida ai fini fiscali e che la certificazione per la detrazione arriverà dall’associazione entro marzo dell’anno successivo. (FR-RIC-01)
- **AC-08** · *(fase 2, cap. 17.2)* **Dato che** siamo fra il 1° gennaio e il 15 febbraio, **Quando** apro la sezione Scadenze, **Allora** trovo la checklist di chiusura dell’anno precedente con l’elenco di ciò che manca per le certificazioni. (FR-VER-03)
- **AC-09** · **Dato che** ho caricato i file in VERIF!CO, **Quando** segno il mese come “caricato”, **Allora** ogni correzione successiva su quel mese resta registrata e il sistema mi avvisa che va riportata anche in VERIF!CO. (NFR-17)

**Regole collegate.** Ordine dei file, giroconti di Stripe e destinazione contabile sono in FR-VER-01/02 e FR-INT-02. Gli inviti ai padrini e il ritorno delle anagrafiche complete restano in fase 2 (FR-STO-02/03).

### AMM-07 · Vedere tutto: numeri, andamento, anomalie

**Come** Amministratore **voglio** una vista d’insieme con numeri, andamento e anomalie **così da** tenere sotto controllo l’associazione e intervenire in tempo.

- **AC-01** · **Dato che** sono autenticato come Amministratore, **Quando** apro la vista d’insieme, **Allora** vedo sostenitori, bambini con e senza sostenitore, donazioni del periodo (dichiarate e confermate separatamente), Cassa sostegno, crediti solidali attivi, interventi per stato e segnalazioni. (FR-DASH-01)
- **AC-02** · *(fase 2, cap. 17.2)* **Dato che** ho fissato un obiettivo annuale per un capitolo, **Quando** apro la vista d’insieme, **Allora** vedo raccolto contro obiettivo, con la percentuale raggiunta. (FR-DASH-02)
- **AC-03** · *(fase 2, cap. 17.2)* **Dato che** scelgo un periodo, **Quando** consulto l’andamento, **Allora** vedo donazioni e interventi mese per mese, confrontati con lo stesso periodo dell’anno precedente. (FR-DASH-02)
- **AC-04** · **Dato che** le quadrature fra estratto conto, imputazioni e file per VERIF!CO non tornano, **Quando** apro la vista d’insieme, **Allora** vedo un’anomalia al posto di un totale sbagliato. (NFR-17)
- **AC-05** · **Dato che** un elenco supera la dimensione di una pagina, **Quando** lo consulto, **Allora** i risultati sono paginati, filtrabili per categoria e periodo, ed esportabili in CSV, che si apre con Excel. (FR-REP-01)
- **AC-06** · **Dato che** sono un Volontario, **Quando** apro la vista d’insieme, **Allora** vedo solo i numeri operativi, senza importi; **dato che** sono un Sostenitore, l’accesso viene negato.
- **AC-07** · **Dato che** sono l’amministratore, **Quando** apro “Oggi”, **Allora** vedo che cosa tocca a me, ai volontari e ai sostenitori, diviso nei sette passi del lavoro (preparare, approvare, trovare chi sostiene, ricevere la donazione, realizzare, raccontare, rinnovare); ogni voce porta dove si risolve.

**Regole collegate.** Dalla vista d’insieme l’amministratore cerca una persona o un beneficiario e ne apre la situazione completa (FR-REP-02). I requisiti nascono dalle interviste del 01/10/2026 (cap. 6.2).

### AMM-08 · Configurare permessi e impostazioni

**Come** Amministratore **voglio** stabilire cosa può fare ogni volontario, il listino, le scadenze e i testi delle comunicazioni **così da** adattare il sistema senza interventi tecnici.

- **AC-01** · **Dato che** sono autenticato come Amministratore, **Quando** abilito a un volontario un’azione (es. preparare richieste o caricare prove), **Allora** il volontario può eseguirla da quel momento. (FR-RUO-01)
- **AC-02** · **Dato che** tento di concedere a un volontario l’accesso ai dati sensibili, o di rendere visibile al sostenitore un dato protetto, **Quando** salvo, **Allora** il sistema non lo permette. (FR-RUO-02, FR-RUO-04)
- **AC-03** · **Dato che** modifico il costo di un tipo di intervento o la sua checklist, **Quando** salvo, **Allora** la modifica vale solo per le nuove richieste; quelle già pagate restano invariate. (FR-INT-04)
- **AC-04** · **Dato che** resterebbe nel sistema un solo amministratore, **Quando** provo a togliergli il ruolo, **Allora** l’operazione viene negata.
- **AC-05** · **Dato che** modifico un’impostazione, **Quando** salvo, **Allora** la modifica resta registrata con chi, quando, valore precedente e nuovo valore.
- **AC-06** · **Dato che** sono un Volontario, **Quando** provo ad aprire le impostazioni, **Allora** l’operazione viene negata.

**Regole collegate.** L’elenco delle impostazioni e dei valori predefiniti è in FR-IMP-01. Un amministratore può nominarne altri.

### AMM-09 · Recuperare padrini e bambini già seguiti

**Come** Amministratore **voglio** importare i padrini da VERIF!CO e abbinarli ai bambini che sostengono **così da** portare nel gestionale le adozioni già in corso senza perdere nessuno.

- **AC-01** · **Dato che** carico l’esportazione delle anagrafiche e dei movimenti di VERIF!CO dal 2025, **Quando** l’importazione termina, **Allora** ogni anagrafica con almeno un versamento di 180 € (o multipli) nel conto delle adozioni scolastiche entra come “padrino storico” con il suo storico delle donazioni, senza account, e ricevo un rapporto con doppioni e dati mancanti da controllare prima di confermare. (FR-STO-01)
- **AC-02** · **Dato che** nelle note di VERIF!CO o nelle storie del bot c’è il nome di un bambino collegato a un padrino, **Quando** l’importazione termina, **Allora** quel nome compare come indizio nella scheda del padrino, non come bambino.
- **AC-03** · **Dato che** la referente ha compilato l’elenco dei bambini di un villaggio, **Quando** lo carico, **Allora** i bambini nuovi ricevono il loro codice e quelli già presenti mi vengono segnalati come possibili doppioni.
- **AC-04** · **Dato che** apro le liste “padrini senza bambino” e “bambini senza padrino”, **Quando** collego un padrino a un bambino con la conferma della referente, **Allora** nasce l’adozione attiva e da quel momento il padrino, una volta registrato, vede le foto del bambino.
- **AC-05** · **Dato che** un’adozione storica non ha ancora un bambino identificato, **Quando** il padrino accede, **Allora** vede le proprie donazioni ma nessuna foto, e l’adozione resta nelle liste da abbinare.
- **AC-06** · **Dato che** sono un Volontario, **Quando** provo a importare o abbinare, **Allora** l’operazione viene negata.

**Regole collegate.** Le regole dell’importazione e del censimento sono in FR-STO-01. La referente compila gli elenchi dal telefono con un modello semplice (nome, età, famiglia, villaggio, nome del padrino). Gli inviti ai padrini storici sono in fase 2 (FR-STO-02).

### AMM-10 · Approvare le letterine

**Come** Amministratore **voglio** controllare le letterine prima che arrivino al padrino o al bambino **così da** proteggere i bambini e la riservatezza delle famiglie.

- **AC-01** · **Dato che** un volontario ha caricato dal bot una letterina o la foto di un regalo consegnato, **Quando** apro le cose da fare, **Allora** la trovo fra i contenuti da approvare e posso approvarla o nasconderla. (FR-LET-01)
- **AC-02** · **Dato che** sono un Volontario, **Quando** provo ad approvare una letterina, **Allora** l’operazione viene negata. (FR-RUO-01)
- **AC-03** · *(fase 2, cap. 17.2)* **Dato che** un padrino ha mandato una letterina, **Quando** la apro, **Allora** vedo il testo, il promemoria delle regole di tutela e i pulsanti “Approva” e “Rimanda indietro” (con motivo obbligatorio). (FR-LET-02, FR-LET-03)
- **AC-04** · *(fase 2, cap. 17.2)* **Dato che** approvo una letterina, **Quando** confermo, **Allora** entra fra le cose da fare della consegna, pronta da stampare, e al padrino risulta “Approvata”. (FR-LET-02)
- **AC-05** · *(fase 2, cap. 17.2)* **Dato che** una letterina contiene un numero di telefono, un’email, un indirizzo o un profilo social, **Quando** provo ad approvarla, **Allora** il gestionale la segnala e chiede di rimandarla indietro. (FR-LET-03)

**Regole collegate.** Le regole delle letterine sono in FR-LET-01…04.

## 5.3 Volontario

### VOL-01 · Caricare le prove di realizzazione ★

**Come** Volontario **voglio** caricare foto e documenti su un intervento **così da** rendicontarlo al sostenitore.

- **AC-01** · **Dato che** ho il permesso di caricare prove e carico dal bot le foto di un aiuto consegnato, **Quando** confermo il beneficiario, scelto fra quelli con un intervento pagato e prove mancanti (FR-BOT-05), e la voce della checklist proposta, **Allora** la voce risulta completata e le foto sono visibili ai sostenitori di quell’intervento. (FR-INT-03)
- **AC-02** · **Dato che** tutte le voci della checklist hanno la loro prova, **Quando** carico l’ultima, **Allora** l’intervento passa allo stato “rendicontato”. (FR-INT-03)
- **AC-03** · **Dato che** la famiglia non ha dato il consenso alle foto per il padrino né alla pubblicazione, **Quando** carico una foto, **Allora** la foto viene archiviata ma il sostenitore vede solo “consegna avvenuta” con la data, e il bot non la pubblica sui social. (FR-CON-01)
- **AC-04** · **Dato che** carico le foto della consegna di una voce fissa (es. materassi alla famiglia FAM-0045), **Quando** confermo la categoria e la famiglia, che è obbligatoria, **Allora** tutte le donazioni per quella voce ancora da rendicontare ricevono le foto e passano a “rendicontate”, senza contare le unità. (FR-INT-08)
- **AC-05** · **Dato che** carico un file che non è un’immagine o un PDF, o supera la dimensione massima, **Quando** confermo, **Allora** ricevo un errore chiaro e nulla viene salvato.
- **AC-06** · **Dato che** non ho il permesso di caricare prove, **Quando** provo a farlo, **Allora** il bot non mi mostra l’opzione e il gestionale nega l’operazione. (FR-RUO-01)
- **AC-07** · **Dato che** una prova è stata caricata per errore, **Quando** l’amministratore la nasconde o la elimina, **Allora** il sostenitore non la vede più e resta registrato chi l’ha caricata e chi l’ha rimossa.

**Regole collegate.** Le prove sono visibili subito, senza approvazione preventiva. Le risposte date al bot valgono per tutte le foto dello stesso invio; foto di interventi diversi si caricano con invii diversi. Se le foto non corrispondono a nessuna voce, il volontario sceglie “solo aggiornamento” e finiscono nella scheda (VOL-02). Si possono caricare più foto insieme anche dal gestionale (NFR-19).

### VOL-02 · Aggiornare la scheda di un bambino ★

**Come** Volontario **voglio** aggiungere foto, pagelle e notizie alla scheda di un bambino **così da** tenere aggiornato chi lo sostiene.

- **AC-01** · **Dato che** ho il permesso di aggiornare le schede, **Quando** aggiungo dal bot o dal gestionale una foto, una pagella o una notizia, **Allora** il contenuto compare nella scheda e il sostenitore attivo lo vede (per le foto vale FR-CON-01).
- **AC-02** · **Dato che** sono un Volontario, **Quando** provo a modificare nome, data di nascita o famiglia del bambino, **Allora** l’operazione viene negata. (AMM-02)
- **AC-03** · **Dato che** il bambino non ha un sostenitore attivo, **Quando** aggiungo un contenuto, **Allora** resta nello storico del bambino e lo vedrà il prossimo sostenitore. (FR-ADO-02)
- **AC-04** · **Dato che** scrivo una notizia, **Quando** la salvo, **Allora** il sistema mi ricorda che è visibile al sostenitore e che le informazioni sanitarie vanno nell’apposito campo riservato.
- **AC-05** · **Dato che** non ho il permesso di aggiornare le schede, **Quando** provo a farlo, **Allora** l’operazione viene negata.
- **AC-06** · **Dato che** la referente ha scritto un testo per una foto, **Quando** lo carico come didascalia o con “Rispondi” sulla foto, **Allora** il testo resta legato a quella foto anche nella scheda del bambino. (FR-BOT-04)
- **AC-07** · **Dato che** carico dal bot un testo per la scheda, **Quando** il bot mi chiede “Contiene informazioni sulla salute?” e rispondo “Sì”, **Allora** il testo va nel campo sanitario, visibile solo all’amministratore, e non viene pubblicato sui social; se la famiglia non ha dato il consenso alle informazioni sulla salute, il bot avvisa che il testo non può essere registrato. (FR-BOT-04, FR-CON-01)
- **AC-08** · **Dato che** carico un aggiornamento, **Quando** nel foglio provini non scelgo nessuna foto per i social, **Allora** il bot non pubblica nulla e tutte le foto arrivano nella scheda come riservate al padrino. (FR-FOTO-01)
- **AC-09** · **Dato che** la foto, la notizia o la pagella è di un altro giorno, **Quando** la aggiungo dal gestionale, **Allora** ne indico la data; se non la indico vale il giorno del caricamento, e una data futura è rifiutata. (FR-FOTO-02)
- **AC-10** · **Dato che** sono l’amministratore, **Quando** apro la scheda di un bambino, **Allora** posso correggere la data di ogni contenuto e scrivere i dati di una pagella; gli altri ruoli ricevono un rifiuto. (FR-FOTO-02)

**Regole collegate.** Il volontario aggiorna foto, pagelle, notizie e storia, non l’anagrafica; il campo notizie è separato dal campo sanitario. Ricerca del bambino, foto e testi: FR-BOT-04, FR-BOT-05, FR-FOTO-01. In fase 2 il sostenitore riceve un avviso per ogni novità.

### VOL-03 · Consultare le cose da fare ★

**Come** Volontario **voglio** vedere l’elenco delle cose su cui posso lavorare **così da** sapere da dove cominciare.

- **AC-01** · **Dato che** ho il permesso di caricare prove, **Quando** apro “Cose da fare”, **Allora** vedo gli interventi pagati ma non ancora rendicontati, con le prove mancanti, ordinati dal più vecchio. (FR-INT-03)
- **AC-02** · **Dato che** ho il permesso di aggiornare le schede, **Quando** apro “Cose da fare”, **Allora** vedo anche i bambini senza aggiornamenti da più di 6 mesi. (FR-IMP-01)
- **AC-03** · **Dato che** prendo in carico una voce, **Quando** un altro volontario apre la sua lista, **Allora** vede il mio nome accanto alla voce e non può prenderla; l’amministratore può riassegnarla.
- **AC-04** · **Dato che** una voce non rientra nei miei permessi, **Quando** apro “Cose da fare”, **Allora** non la vedo.
- **AC-05** · **Dato che** l’elenco supera la dimensione di una pagina, **Quando** lo consulto, **Allora** i risultati sono paginati e filtrabili per tipo e per villaggio.
- **AC-06** · **Dato che** ho preso in carico una voce, **Quando** passano 30 giorni senza novità, **Allora** la voce torna libera e l’amministratore riceve una segnalazione. (FR-IMP-01)

**Regole collegate.** “Cose da fare” si usa nel gestionale web, non nel bot. L’elenco comprende anche le richieste in bozza da completare. Una voce sparisce da sola quando arriva la prova mancante. In fase 2 l’elenco comprende anche le letterine approvate da consegnare (FR-LET-02).

### VOL-04 · Usare il bot collegato al gestionale

**Come** Volontario **voglio** caricare nel bot il materiale della referente una sola volta **così da** pubblicarlo sui social e allo stesso tempo portarlo nel gestionale.

- **AC-01** · **Dato che** dal mio profilo nel gestionale genero il codice “Collega Telegram”, **Quando** scrivo nel bot `/collega` seguito dal codice entro 10 minuti, **Allora** il mio account Telegram viene collegato al mio profilo. (FR-BOT-02)
- **AC-02** · **Dato che** il mio account Telegram non è collegato, oppure sono stato disattivato, **Quando** scrivo al bot, **Allora** il bot non esegue nessuna azione e mi dice di rivolgermi all’amministratore.
- **AC-03** · **Dato che** sono collegato, **Quando** avvio un caricamento, **Allora** il bot mi chiede prima il tipo (🆘 Richiesta di aiuto, ✅ Aiuto consegnato, 📣 Solo social), poi la categoria, e mi mostra solo le opzioni che i miei permessi consentono. (FR-BOT-01, FR-BOT-03)
- **AC-04** · **Dato che** ho caricato tutte le foto di un invio, **Quando** tocco nel foglio provini le foto per i social nell’ordine della storia, **Allora** il bot pubblica quelle foto in quell’ordine e invia al gestionale tutte le foto, con le scelte come pubbliche e le altre come riservate al padrino. (FR-BOT-04, FR-FOTO-01)
- **AC-05** · **Dato che** il gestionale non è raggiungibile, **Quando** il bot ha già pubblicato, **Allora** conserva l’invio, ritenta ogni 10 minuti e mi avvisa quando è arrivato; se il gestionale lo rifiuta, mi spiega il motivo. (FR-BOT-06)
- **AC-06** · **Dato che** pubblico un contenuto 📣 Solo social, **Quando** confermo, **Allora** il bot mi chiede di confermare che nelle foto non ci sono minori riconoscibili senza consenso. (FR-CON-01)

**Regole collegate.** Le regole complete del collegamento sono in FR-BOT-01…08; il contratto delle API è nel capitolo 11.5.

## 5.4 Simpatizzante e sostenitore

### SOS-01 · Entrare e registrarsi

**Come** Simpatizzante **voglio** conoscere la vetrina e registrarmi in modo semplice **così da** entrare nell’area riservata di Effatà e poter donare.

- **AC-01** · **Dato che** inserisco nome, cognome, email, password e spunto la presa visione dell’informativa privacy, **Quando** confermo, **Allora** ricevo un’email con il link di conferma. (FR-REG-01)
- **AC-02** · **Dato che** apro il link di conferma, **Quando** l’account viene attivato, **Allora** entro nell’area riservata come simpatizzante; se ero partito da una richiesta, torno a quella richiesta.
- **AC-03** · **Dato che** non spunto la presa visione dell’informativa privacy, **Quando** provo a registrarmi o a entrare come ospite, **Allora** la registrazione non viene completata.
- **AC-04** · **Dato che** scelgo una password troppo corta o presente negli elenchi di password violate, **Quando** confermo, **Allora** ricevo un errore chiaro e la password viene rifiutata. (FR-SEC-01)
- **AC-05** · **Dato che** l’email è già registrata, **Quando** provo a registrarmi, **Allora** ricevo lo stesso messaggio di una registrazione nuova (“controlla la tua email”), e il titolare dell’indirizzo riceve un avviso con il link per accedere o recuperare la password.
- **AC-06** · **Dato che** il link di conferma è scaduto, **Quando** lo apro, **Allora** posso richiederne uno nuovo.
- **AC-07** · **Dato che** apro il link promozionale ricevuto dalla referente, **Quando** lascio la mia email e spunto la presa visione dell’informativa, **Allora** ricevo un link per entrare come ospite e vedo tutta la vetrina per 7 giorni, con un promemoria al 5° giorno. (FR-REG-05)
- **AC-08** · **Dato che** sono ospite, **Quando** mi registro, **Allora** non devo prendere di nuovo visione dell’informativa (salvo una nuova versione) e ritrovo il mio carrello.
- **AC-09** · **Dato che** l’area riservata non è ancora aperta e la mia email non è fra gli invitati, **Quando** provo a registrarmi, a entrare come ospite o ad accedere, **Allora** non entro; le pagine d’ingresso spiegano che l’area è in preparazione. (FR-REG-07)
- **AC-10** · **Dato che** l’area non è ancora aperta e la mia email è fra gli invitati, **Quando** mi registro, **Allora** entro come se fosse aperta. (FR-REG-07)
- **AC-11** · **Dato che** ho il link diretto alla vetrina, **Quando** lo apro, **Allora** entro subito come ospite, senza email né password, anche se l’area non è ancora aperta: vedo la vetrina e la mia area, non la gestione. (FR-REG-08)
- **AC-12** · **Dato che** il link diretto è scaduto o è stato spento, **Quando** lo apro, **Allora** non entro e leggo che devo chiederne uno nuovo; chi era già dentro esce entro 15 minuti. (FR-REG-08)

**Regole collegate.** I dati si chiedono per fasi (FR-REG-01). La pagina di accesso offre “Non hai un account? Registrati” e “Password dimenticata?”; l’accesso con Google o Apple e quello senza password per tutti sono in fase 2.

### SOS-02 · Completare i miei dati

**Come** Sostenitore **voglio** indicare i miei dati e quelli dell’avente diritto alla detrazione **così da** ottenere la certificazione per la detrazione fiscale.

- **AC-01** · **Dato che** faccio la mia prima donazione e non ho indicato il codice fiscale, **Quando** arrivo al pagamento, **Allora** il sistema me lo chiede spiegando che serve per la certificazione; posso proseguire anche senza, con l’avviso “Senza codice fiscale la donazione è valida ma non riceverai la certificazione per la detrazione”. (FR-FIS-01)
- **AC-02** · **Dato che** la detrazione spetta a un’altra persona, **Quando** lo indico, **Allora** inserisco nome, cognome e codice fiscale dell’avente diritto, che compaiono nella causale standard. (FR-FIS-01)
- **AC-03** · **Dato che** inserisco un codice fiscale formalmente errato o non coerente con nome e cognome, **Quando** confermo, **Allora** ricevo un errore chiaro e il dato non viene salvato.
- **AC-04** · **Dato che** non voglio che i miei dati siano inviati all’Agenzia delle Entrate, **Quando** lo indico, **Allora** la scelta viene registrata e trasmessa a VERIF!CO con l’anagrafica. (FR-FIS-01)
- **AC-05** · **Dato che** sono un altro sostenitore o un volontario, **Quando** provo a vedere o modificare questi dati, **Allora** l’operazione viene negata. (FR-RUO-02)

**Regole collegate.** I dati si possono compilare anche prima, dal profilo. L’avente diritto è il sostenitore stesso, salvo indicazione diversa. L’indirizzo non serve alla certificazione e non viene chiesto; il telefono è facoltativo.

### SOS-03 · Scegliere una richiesta di sostegno ★

**Come** Ospite, Simpatizzante o Sostenitore **voglio** consultare, salvare e condividere le richieste di sostegno **così da** scegliere chi aiutare.

- **AC-01** · **Dato che** ho fatto l’accesso, come utente registrato o come ospite, **Quando** apro la vetrina, **Allora** vedo le richieste personali aperte con foto, storia e costo, le voci fisse sempre disponibili e il collegamento “Adotta un giorno” al calendario solidale, e posso filtrare per tipo e costo. (FR-SOS-02)
- **AC-02** · **Dato che** non ho fatto l’accesso, **Quando** provo ad aprire la vetrina o il collegamento di una richiesta, **Allora** posso entrare come ospite con la sola email oppure accedere, e poi arrivo alla richiesta. (SOS-01, FR-REG-05)
- **AC-03** · **Dato che** apro la vetrina, **Quando** scorro le richieste, **Allora** vedo anche quelle sostenute negli ultimi 30 giorni con l’etichetta “Sostenuto ✓”, senza l’identità di chi le ha sostenute né gli aggiornamenti successivi. (FR-VIS-01, FR-IMP-01)
- **AC-04** · **Dato che** la famiglia del bambino non ha dato il consenso alla pubblicazione, **Quando** la richiesta è pubblicata, **Allora** compare nella vetrina senza foto, con solo nome ed età. (FR-CON-01)
- **AC-05** · **Dato che** una richiesta unica viene pagata da un altro sostenitore, **Quando** aggiorno la pagina o apro il carrello, **Allora** passa a “Sostenuto ✓”, non è più acquistabile e mi vengono proposte richieste simili. (FR-CAR-01)
- **AC-06** · **Dato che** chiudo la sessione con qualcosa nel carrello, **Quando** accedo di nuovo, **Allora** lo ritrovo nei preferiti. (FR-SOS-02)
- **AC-07** · **Dato che** una richiesta mi colpisce, **Quando** tocco “Condividi”, **Allora** posso inviarne il collegamento su WhatsApp; chi lo riceve entra come ospite o accede per vederla.
- **AC-08** · **Dato che** scelgo una voce fissa (es. materassi, animali), **Quando** la metto nel carrello, **Allora** posso indicare “quanti” (e, per gli animali, la specie, ognuna con il suo prezzo) solo per calcolare l’importo; il gestionale registra importo e categoria, e la voce resta sempre disponibile per altri sostenitori. (FR-CAT-01)
- **AC-09** · **Dato che** sono ospite, **Quando** provo a donare o a scaricare una foto, **Allora** mi viene chiesto di registrarmi; le foto della vetrina non si scaricano. (FR-REG-05)
- **AC-10** · **Dato che** l’amministratore ha messo un aiuto sempre disponibile “In evidenza fino al” 31 gennaio, **Quando** apro la vetrina entro quel giorno compreso, **Allora** lo vedo in cima con foto e frase, una volta sola; dal giorno dopo torna fra gli altri. (FR-CAT-02)

**Regole collegate.** Le regole della vetrina sono in FR-SOS-02, FR-CAT-02 e FR-REG-05.

### SOS-04 · Donare con carta ★

**Come** Sostenitore **voglio** pagare con la carta le richieste nel mio carrello **così da** confermare subito il mio sostegno.

- **AC-01** · **Dato che** ho una o più richieste nel carrello e i miei dati sono completi, **Quando** pago con carta o Satispay sulla pagina sicura del fornitore e il pagamento va a buon fine, **Allora** la donazione è confermata, le richieste uniche passano a “Sostenuto ✓” e ricevo subito la conferma di donazione con il ringraziamento. (FR-PAG-01, FR-RING-01)
- **AC-02** · **Dato che** il pagamento viene rifiutato o lo abbandono, **Quando** torno al gestionale, **Allora** nulla viene registrato, le richieste restano disponibili e posso riprovare.
- **AC-03** · **Dato che** nel frattempo un altro sostenitore ha pagato la stessa richiesta unica, **Quando** il mio pagamento va a buon fine, **Allora** la mia donazione diventa un credito solidale e ricevo un messaggio che lo spiega. (FR-CAR-02)
- **AC-04** · **Dato che** il fornitore ha confermato il pagamento ma il gestionale non ha ricevuto la notifica, **Quando** il sistema esegue il controllo periodico con il fornitore, **Allora** la donazione viene recuperata e registrata una sola volta.
- **AC-05** · **Dato che** pago, **Quando** inserisco i dati della carta, **Allora** lo faccio sulla pagina del fornitore e il gestionale non li riceve né li conserva mai.

**Regole collegate.** Satispay passa dalla stessa pagina di Stripe, come la carta (FR-PAG-01). Il versamento cumulativo del fornitore sul conto serve solo alle quadrature (AMM-04, AC-04). Il pagamento ricorrente con carta per il rinnovo dell’adozione è in fase 2 (FR-ADO-04). Il recupero delle conferme perse è la gestione del fallimento dell’API esterna (cap. 13.3).

### SOS-05 · Donare con bonifico

**Come** Sostenitore **voglio** fare un bonifico con la causale pronta e caricare la quietanza **così da** donare anche senza carta.

- **AC-01** · **Dato che** scelgo il bonifico, **Quando** confermo il carrello, **Allora** vedo e ricevo via email l’IBAN dell’associazione, la causale standard già compilata con il codice dell’intervento e il codice fiscale dell’avente diritto (entro 140 caratteri) e il suggerimento di usare il bonifico istantaneo. (FR-SOS-01, FR-FIS-01)
- **AC-02** · **Dato che** ho fatto il bonifico, **Quando** carico la quietanza con importo e data, **Allora** la donazione passa a “dichiarata”, le richieste uniche passano a “Sostenuto ✓” e ricevo la conferma di donazione con il ringraziamento. (FR-DON-01, FR-CAR-01)
- **AC-03** · **Dato che** sono passati 7 giorni senza quietanza, **Quando** il sistema controlla gli impegni aperti, **Allora** ricevo un promemoria; dopo 30 giorni l’impegno decade e il contenuto torna nei miei preferiti. (FR-IMP-01)
- **AC-04** · **Dato che** la mia quietanza non corrisponde a un bonifico arrivato sul conto, **Quando** l’amministratore lo verifica, **Allora** può annullare la donazione e riaprire la richiesta. (FR-DON-02)
- **AC-05** · **Dato che** l’importo della quietanza è maggiore del carrello, **Quando** la donazione viene confermata, **Allora** la differenza va alla Cassa sostegno Effatà; se è minore, il sostegno vale subito e l’amministratore riceve una segnalazione con la cifra che manca. (FR-INT-06)
- **AC-06** · **Dato che** l’impegno appartiene a un altro sostenitore, **Quando** provo a caricarvi una quietanza, **Allora** l’operazione viene negata.
- **AC-07** · **Dato che** sto per donare, con bonifico o con carta, **Quando** arrivo al pagamento, **Allora** vedo spiegato che la donazione si conclude solo con il pagamento o la quietanza, e la regola del credito solidale, e devo accettarla per proseguire. (FR-CAR-02)
- **AC-08** · **Dato che** non ho ancora caricato la quietanza e il pagamento non è stato registrato, **Quando** annullo la donazione, **Allora** l’impegno si chiude e il contenuto torna nei miei preferiti; dopo la quietanza o la registrazione può annullarla solo l’amministratore. (FR-DON-02)
- **AC-09** · **Dato che** l’amministratore vede il bonifico sul conto ma la quietanza manca, **Quando** registra il pagamento con importo e data, **Allora** la donazione passa a “dichiarata” con gli stessi effetti della quietanza. (FR-DON-01, FR-CAR-01)

**Regole collegate.** Non si chiede il codice TRN/CRO del bonifico. Il bonifico istantaneo ha lo stesso costo del bonifico ordinario per regolamento europeo e rende la conferma più rapida. Il messaggio “Come funziona la tua donazione” compare nella scheda della richiesta, nel carrello e al pagamento.

### SOS-06 · Usare il credito solidale

**Come** Sostenitore **voglio** usare il mio credito solidale per un’altra richiesta **così che** la mia donazione non vada persa.

- **AC-01** · **Dato che** ho un credito attivo, **Quando** apro la mia area riservata, **Allora** vedo importo, tipologia, data di scadenza e le richieste compatibili disponibili.
- **AC-02** · **Dato che** scelgo una richiesta compatibile, **Quando** confermo l’uso del credito, **Allora** la donazione viene assegnata a quella richiesta senza nuovo pagamento, il credito si chiude e ricevo la conferma con il ringraziamento.
- **AC-03** · **Dato che** apro il pulsante dell’email settimanale, **Quando** ho fatto l’accesso, **Allora** arrivo alla proposta e confermo con un clic. (FR-CAR-03)
- **AC-04** · **Dato che** provo a usare il credito su una richiesta di tipologia o importo diverso, **Quando** confermo, **Allora** l’operazione viene negata.
- **AC-05** · **Dato che** è trascorso un mese senza utilizzo, **Quando** il credito scade, **Allora** ricevo un’email che mi ringrazia e mi informa che è stato destinato al sostentamento della casa famiglia Effatà, e il credito non è più utilizzabile. (FR-INT-07)
- **AC-06** · **Dato che** il credito appartiene a un altro sostenitore, **Quando** provo a usarlo o a vederlo, **Allora** l’operazione viene negata.

**Regole collegate.** Se non ci sono richieste compatibili, il credito resta valido fino alla scadenza e le nuove richieste compatibili arrivano con l’email settimanale.

### SOS-07 · Seguire ciò che ho sostenuto ★

**Come** Sostenitore **voglio** vedere foto, documenti e rendicontazione di ciò che ho sostenuto **così da** sapere che l’aiuto è arrivato.

- **AC-01** · **Dato che** ho sostenuto un’adozione o un intervento, **Quando** apro la mia area riservata, **Allora** vedo per ogni intervento lo stato (pagato, in corso, realizzato, rendicontato), per ogni adozione gli anni pagati e il prossimo rinnovo, e la sequenza di foto, pagelle, notizie e documenti, comprese le foto riservate al padrino. (FR-FOTO-01, FR-ADO-04)
- **AC-02** · **Dato che** un mio intervento ha tutte le prove caricate, **Quando** lo apro, **Allora** risulta “rendicontato” con le prove visibili. (FR-INT-03)
- **AC-03** · **Dato che** la famiglia non ha dato il consenso alle foto per il padrino, **Quando** apro la scheda, **Allora** vedo lo stato e le date ma non le foto. (FR-CON-01)
- **AC-04** · **Dato che** la mia adozione è stata chiusa, **Quando** la apro, **Allora** vedo i contenuti fino alla data di chiusura e nulla di successivo. (FR-ADO-03)
- **AC-05** · **Dato che** scarico una foto, **Quando** la salvo, **Allora** vedo l’avviso che ritrae un minore e non va pubblicata né condivisa.
- **AC-06** · **Dato che** provo ad aprire la scheda di un bambino o di un intervento che non ho sostenuto, **Quando** invio la richiesta, **Allora** l’operazione viene negata. (FR-VIS-01)
- **AC-07** · **Dato che** sono un padrino storico e il mio bambino non è ancora stato abbinato, **Quando** apro la mia area, **Allora** vedo le mie donazioni e il messaggio “Stiamo ritrovando il tuo bambino: presto vedrai le sue foto”. (AMM-09)
- **AC-08** · **Dato che** ho donato per una voce fissa, **Quando** apro la mia area, **Allora** vedo “In attesa di consegna” e, dopo la consegna, le foto con “Consegnato”. (FR-INT-08)
- **AC-09** · **Dato che** la mia adozione è attiva e l’anno sta finendo, **Quando** si avvicina il rinnovo, **Allora** ricevo il promemoria per pagare l’anno successivo e, dopo il pagamento, vedo il nuovo anno fra quelli pagati. (FR-ADO-04)
- **AC-10** · **Dato che** ho pagato un aiuto che ha una foto di categoria, **Quando** tocco “Prepara la cartolina”, **Allora** posso scrivere per chi è, una dedica e chi la manda, e scaricare la cartolina; prima del pagamento non è disponibile, e non mostra mai il beneficiario. (FR-CAT-03)
- **AC-11** · **Dato che** il bambino che sostengo ha più pagelle, **Quando** apro la sua scheda, **Allora** vedo foto, notizie e pagelle dalla più vecchia alla più recente, con la loro data vera, e una tabella con trimestre, classe, totale e posizione di ogni pagella, da cui apro i voti e il file. (FR-FOTO-02)

**Regole collegate.** Le foto sono scaricabili per uso personale. Le letterine e i regali del bambino compaiono nella sua scheda (FR-LET-01); in fase 2 il padrino gli scrive con una letterina (FR-LET-02). In fase 2 il pulsante “Scrivi un messaggio” resta per i messaggi all’associazione, che inoltra alla referente (anche per gli auguri di compleanno, FR-ADO-05); la chat resta fra gli sviluppi futuri.

### SOS-08 · Storico e riepilogo annuale

**Come** Sostenitore **voglio** consultare le mie donazioni e il riepilogo dell’anno **così da** avere tutto in ordine per la dichiarazione dei redditi.

- **AC-01** · **Dato che** ho fatto delle donazioni, **Quando** apro lo storico, **Allora** le vedo con data, importo, destinazione, metodo e stato, filtrabili per anno e paginate.
- **AC-02** · *(fase 2, cap. 17.2)* **Dato che** è iniziato il nuovo anno, **Quando** apro il riepilogo dell’anno precedente, **Allora** posso scaricarlo in PDF con l’indicazione che non è valido ai fini fiscali e che la certificazione arriverà dall’associazione entro marzo. (FR-RIC-01, FR-VER-03)
- **AC-03** · **Dato che** trovo un errore nel riepilogo, **Quando** tocco “Segnala un errore” e lo descrivo, **Allora** l’amministratore riceve la segnalazione nella sua lista di cose da fare.
- **AC-04** · **Dato che** ho bisogno di una copia della certificazione, **Quando** tocco “Richiedi copia della certificazione”, **Allora** la richiesta arriva all’amministratore. (FR-RIC-01)
- **AC-05** · **Dato che** provo a consultare lo storico di un altro sostenitore, **Quando** invio la richiesta, **Allora** l’operazione viene negata.
- **AC-06** · **Dato che** consulto lo storico, **Quando** apro una donazione, **Allora** arrivo alla scheda di ciò che ha finanziato, con lo stato della sua rendicontazione. (SOS-07)
- **AC-07** · **Dato che** ho fatto delle donazioni quest’anno, **Quando** apro la mia area riservata, **Allora** vedo il totale donato nell’anno in corso, aggiornato a ogni nuova donazione confermata o dichiarata. (intervista 5, cap. 6.2)

**Regole collegate.** Lo storico mostra il lato economico, la scheda del sostegno (SOS-07) la rendicontazione: le due viste sono collegate.

### SOS-09 · Preferenze e dati sensibili

**Come** Sostenitore **voglio** scegliere le comunicazioni che ricevo e modificare i miei dati in sicurezza **così da** avere il controllo delle mie informazioni.

- **AC-01** · **Dato che** apro le preferenze, **Quando** attivo o disattivo avvisi di novità, promemoria, newsletter e, in fase 2, la possibilità di comparire nei post social (FR-COM-02), **Allora** la scelta vale da subito; ringraziamenti, conferme e comunicazioni obbligatorie restano sempre attive. (FR-COM-01)
- **AC-02** · **Dato che** cambio la mia email, **Quando** confermo, **Allora** ricevo un link di conferma sulla nuova email e un avviso sulla vecchia. (FR-SEC-02)
- **AC-03** · **Dato che** cambio IBAN, **Quando** confermo, **Allora** ricevo un avviso e la modifica diventa effettiva solo dopo l’approvazione dell’amministratore; **dato che** cambio codice fiscale, la modifica vale subito, solo per le donazioni nuove, e ricevo un’email di avviso. (FR-SEC-02)
- **AC-04** · **Dato che** voglio più sicurezza, **Quando** attivo la verifica in due passaggi dal profilo, **Allora** dal successivo accesso mi viene chiesto anche il codice. (FR-SEC-01)
- **AC-05** · **Dato che** chiedo la cancellazione del mio account, **Quando** confermo, **Allora** la richiesta arriva all’amministratore e vengo informato che i dati delle donazioni restano conservati per gli obblighi fiscali.
- **AC-06** · **Dato che** provo a modificare i dati di un altro sostenitore, **Quando** invio la richiesta, **Allora** l’operazione viene negata.

**Regole collegate.** Il diritto alla cancellazione (GDPR) è limitato dalla conservazione dei dati fiscali per 10 anni (cap. 13.4).

### SOS-10 · Letterine e regali

**Come** Padrino (Sostenitore con un’adozione) **voglio** ricevere le letterine del bambino che sostengo e mandargli le mie **così da** mantenere un legame con lui.

- **AC-01** · **Dato che** è stata approvata una letterina, un disegno o la foto di un regalo consegnato al bambino che sostengo, **Quando** apro la sua scheda, **Allora** la vedo fra foto, notizie e pagelle, con la sua data vera. (FR-LET-01, FR-FOTO-02)
- **AC-02** · **Dato che** un contenuto del bambino è in attesa di approvazione, **Quando** apro la sua scheda, **Allora** non lo vedo. (FR-LET-01)
- **AC-03** · **Dato che** la famiglia non ha dato il consenso alle foto per il padrino, **Quando** arriva la foto di un regalo consegnato, **Allora** vedo solo che è stato consegnato e la data, senza la foto. (FR-CON-01)
- **AC-04** · **Dato che** la mia adozione è stata chiusa o riaffidata, **Quando** apro la mia area, **Allora** vedo le letterine fino alla data di chiusura, e il nuovo padrino non vede né le mie né quelle ricevute da me. (FR-ADO-02, FR-ADO-03)
- **AC-05** · *(fase 2, cap. 17.2)* **Dato che** sostengo un bambino, **Quando** scrivo una letterina (testo, o foto di una lettera scritta a mano) e la mando, **Allora** la vedo “In attesa di approvazione”, con le regole di tutela mostrate prima dell’invio. (FR-LET-02, FR-LET-03)
- **AC-06** · *(fase 2, cap. 17.2)* **Dato che** la mia letterina è stata approvata e poi consegnata, **Quando** apro la mia area, **Allora** la vedo “Consegnata”, con la data e la foto della consegna se la famiglia ha dato il consenso. (FR-LET-02)
- **AC-07** · *(fase 2, cap. 17.2)* **Dato che** l’amministratore ha rimandato indietro la mia letterina, **Quando** la apro, **Allora** vedo il motivo e posso correggerla e rimandarla. (FR-LET-02)
- **AC-08** · *(fase 2, cap. 17.2)* **Dato che** ho spedito un pacco a Silvia, **Quando** lo dichiaro nella mia area, **Allora** lo vedo “Spedito” e poi “Consegnato” con la foto della consegna. (FR-LET-04)
- **AC-09** · *(fase 2, cap. 17.2)* **Dato che** non sostengo un bambino, **Quando** provo a scrivergli, **Allora** l’operazione viene negata. (FR-VIS-01)

**Regole collegate.** Le regole delle letterine sono in FR-LET-01…04; chi le approva è in AMM-10.

## 5.5 Socio (fase 2)

### SOC-01 · Aderire e gestire la mia quota

**Come** Sostenitore o Socio **voglio** chiedere l’adesione e pagare la quota associativa **così da** partecipare ed essere in regola.

- **AC-01** · **Dato che** sono registrato, **Quando** invio la richiesta di adesione, **Allora** l’amministratore la riceve e, se la approva, ottengo anche il ruolo di Socio.
- **AC-02** · **Dato che** sono Socio, **Quando** apro il mio pannello, **Allora** vedo lo storico delle quote pagate e lo stato della quota dell’anno in corso.
- **AC-03** · **Dato che** voglio pagare la quota dell’anno in corso o del successivo, **Quando** la metto nel carrello, **Allora** posso pagarla con carta oppure con bonifico e caricamento della quietanza, come una donazione. (FR-PAG-01, FR-DON-01)
- **AC-04** · **Dato che** la quota sta per scadere, **Quando** mancano pochi giorni alla scadenza, **Allora** ricevo un’email di avviso; se non la rinnovo, ricevo un promemoria nei tre mesi successivi.
- **AC-05** · **Dato che** il pagamento è con bonifico, **Quando** l’estratto conto viene importato, **Allora** la quota passa da “dichiarata” a “confermata”. (AMM-04)
- **AC-06** · **Dato che** non sono Socio, **Quando** provo ad aprire l’area soci, **Allora** l’accesso viene negato. (FR-RUO-03)
- **AC-07** · **Dato che** pago la quota, **Quando** ricevo la conferma, **Allora** la causale e la conferma la indicano come quota associativa, non come erogazione liberale, ed è esclusa dal riepilogo per la detrazione. (FR-SOC-01)

### SOC-02 · Consultare convocazioni e verbali

**Come** Socio **voglio** trovare convocazioni e verbali delle assemblee **così da** partecipare alla vita associativa.

- **AC-01** · **Dato che** l’amministratore pubblica una convocazione, **Quando** apro l’area soci, **Allora** la trovo con data, luogo e ordine del giorno, e ricevo un avviso via email.
- **AC-02** · **Dato che** apro una convocazione, **Quando** tocco “Parteciperò” o “Non parteciperò”, **Allora** l’amministratore vede il numero dei presenti previsti.
- **AC-03** · **Dato che** un’assemblea si è svolta, **Quando** apro l’area soci, **Allora** trovo il verbale approvato.
- **AC-04** · **Dato che** non sono Socio, **Quando** provo ad aprire convocazioni o verbali, **Allora** l’accesso viene negato.

### SOC-03 · Consultare i bilanci

**Come** Socio **voglio** consultare i bilanci approvati **così da** conoscere l’andamento dell’associazione.

- **AC-01** · **Dato che** un bilancio è stato approvato, **Quando** apro l’area soci, **Allora** lo trovo in PDF, caricato dall’amministratore (il bilancio è prodotto con VERIF!CO).
- **AC-02** · **Dato che** non sono Socio, **Quando** provo ad aprire i bilanci, **Allora** l’accesso viene negato.

**Regole collegate.** Tessera socio digitale, stato “in regola” secondo lo statuto ed esportazione del libro dei soci verranno valutati dopo la verifica del modulo “Associati” di VERIF!CO (Allegato F).

## 5.6 Decisioni

Ogni scelta che le storie lasciano aperta è decisa qui, in modo verificabile, con le storie a cui si collega e, dove serve, la motivazione.

### Ruoli e visibilità

**FR-RUO-01 · Permessi dei volontari** (AMM-08, VOL-01…04). Il volontario vede le informazioni non sensibili ed esegue solo le azioni abilitate dall’amministratore: preparare richieste, caricare prove, aggiornare schede, pubblicare sui social (contenuti 📣 e pubblicazione delle bozze Facebook). Le altre vengono negate dal sistema, anche quando la richiesta arriva dal bot. Report e promozioni del bot sono riservati all’amministratore.

**FR-RUO-02 · Dati sensibili solo all’amministratore** (AMM-02, SOS-02). Dati bancari e fiscali, quietanze, dati sanitari e moduli di consenso sono accessibili solo agli amministratori; la regola non è configurabile. **Motivazione:** minimizzazione richiesta dal GDPR.

**FR-RUO-03 · Area soci** (SOC-01, SOC-02, SOC-03; fase 2). Il socio vede stato della quota, convocazioni, verbali e bilanci; chi non è socio riceve un diniego.

**FR-RUO-04 · Visibilità dei dati configurabile** (AMM-02, AMM-08). Dalla dashboard l’amministratore stabilisce quali dati non sensibili di bambini e famiglie vedono volontari e sostenitori (per esempio il cognome per il volontario, scuola e classe, storia completa o riassunto per il sostenitore). Restano fisse: dati sanitari e moduli di consenso solo all’amministratore; cognome e luogo esatto di residenza mai al sostenitore; il sostenitore vede solo ciò che ha sostenuto (FR-VIS-01); il compleanno è legato al consenso della famiglia (FR-ADO-05). Ogni modifica della configurazione viene registrata (chi, quando, cosa).

**FR-VIS-01 · Ogni sostenitore vede solo ciò che ha donato** (SOS-03, SOS-07, FR-INT-01). Una famiglia o un beneficiario può ricevere da più sostenitori, ma ognuno vede solo le adozioni e gli interventi che ha finanziato, con foto, prove e documenti. Nelle foto possono comparire altri membri della famiglia (accettato); non vede le schede degli altri bambini né gli altri interventi ricevuti dalla famiglia, né donazioni e identità degli altri sostenitori. Negli interventi con più finanziatori vede la propria quota e lo stato, non gli altri finanziatori. Nella vetrina, una richiesta sostenuta da altri mostra solo l’etichetta “Sostenuto ✓”. Ogni tentativo di vedere dati non propri viene negato.

### Registrazione, accesso e sicurezza

**FR-REG-01 · Registrazione libera e dati per fasi** (SOS-01, SOS-02). Chiunque può registrarsi (anche dal menu di effataitalia.it) con nome, cognome, email e password, la presa visione dell’informativa privacy (casella non preselezionata, data e versione dell’informativa salvate) e la conferma dell’email; dopo la conferma l’account è attivo subito. Consensi facoltativi, separati e non preselezionati: newsletter e comunicazioni; in fase 2 anche comparire nei post social (FR-COM-02). Chi era ospite non prende di nuovo visione dell’informativa, salvo una nuova versione. I dati si chiedono un po’ alla volta: all’ospite solo l’email; alla registrazione l’identità; alla prima donazione il codice fiscale (facoltativo), l’eventuale avente diritto, il telefono (facoltativo), l’eventuale opposizione all’invio dei dati all’Agenzia delle Entrate e l’accettazione di “Come funziona la tua donazione”. Limite ai tentativi ripetuti contro le registrazioni automatiche. **Motivazione:** minimizzazione richiesta dal GDPR; l’informativa si legge, mentre i veri consensi sono solo quelli facoltativi, revocabili dal profilo (SOS-09).

**FR-REG-02 · Disattivazione da parte dell’amministratore.** L’amministratore può disattivare o archiviare un account in qualsiasi momento, con le regole di FR-ACC-02.

**FR-REG-03 · Collegamento ai dati storici** (fase 2, AMM-09). Un nuovo account viene collegato a un padrino storico solo con una prova di identità: email verificata coincidente con quella in archivio, codice di invito monouso inviato ai contatti già noti, conferma dell’amministratore su un canale già in archivio, oppure bonifico con codice da un IBAN già noto. Mai sulla sola base di codice fiscale, nome o IBAN inseriti dall’utente. **Motivazione:** questi dati identificano una persona ma non dimostrano che sei tu.

**FR-REG-04 · Ospiti, simpatizzanti e sostenitori** (SOS-01). Chi entra con il link promozionale è ospite per 7 giorni (FR-REG-05); chi si registra è simpatizzante; diventa sostenitore automaticamente con la prima donazione o la prima adozione. Il ruolo di socio si aggiunge in modo indipendente (SOC-01).

**FR-REG-05 · Accesso ospite** (SOS-01, SOS-03). La referente manda a chi vuole aiutare il link promozionale della vetrina, sempre lo stesso. Chi lo apre lascia solo l’email e prende visione dell’informativa; riceve un link per entrare, senza password, e per 7 giorni vede tutta la vetrina (richieste personali, voci fisse, calendario solidale), con le sole foto pubbliche e senza poterle scaricare. Può riempire il carrello, salvare preferiti e condividere; per donare si registra e ritrova il carrello. Al 5° giorno riceve un promemoria; dopo 7 giorni l’accesso scade e può chiederne un altro. La durata è configurabile (FR-IMP-01); la vista d’insieme mostra quanti ospiti diventano sostenitori (FR-DASH-01). L’accesso senza password per tutti gli utenti è in fase 2. **Motivazione:** chi contatta la referente spesso non sa ancora come aiutare, e vedere tutta la vetrina lo aiuta a scegliere (materassi, terreni, adozioni); l’email permette di sapere chi ha visto le foto dei minori e di ricontattarlo.

**FR-SEC-01 · Password e accesso** (SOS-01, SOS-09). Password di almeno 12 caratteri, rifiutata se presente negli elenchi di password violate; salvata solo in forma non leggibile (cap. 13.1); blocco temporaneo dopo tentativi errati; recupero con link a scadenza e monouso; nessun messaggio che riveli se un’email è registrata; verifica in due passaggi obbligatoria per amministratori e volontari, facoltativa per sostenitori e soci.

**FR-SEC-02 · Modifica dei dati critici** (SOS-09). Cambio email: conferma sulla nuova e avviso alla vecchia. Cambio IBAN: avviso al sostenitore e conferma dell’amministratore prima che diventi effettivo. Cambio codice fiscale, del donante o dell’avente diritto: lo fa il sostenitore da solo, vale subito e parte un’email di avviso; le donazioni già fatte conservano i dati di allora. **Motivazione:** la detrazione può spettare al coniuge o a un altro familiare. Gli altri dati si modificano liberamente.

**FR-ACC-01 · Scadenza dell’accesso per inattività** (fase 2). Senza transazioni economiche per un periodo configurabile (predefinito 12 mesi) l’accesso viene disattivato, con avvisi email nei giorni configurati.

**FR-ACC-02 · Archiviazione e ripristino** (fase 2). L’account scaduto passa allo stato archiviato: niente accesso, dati conservati, ripristinabile con tutto lo storico. Il tempo massimo di archiviazione dei dati non fiscali si decide con l’associazione prima della fase 2 (Allegato F); i dati delle donazioni seguono NFR-09.

**FR-ACC-03 · Impostazioni dell’accesso** (AMM-08; fase 2). L’amministratore configura periodo di inattività, avvisi e modalità di ripristino (manuale o automatico al nuovo pagamento).

### Famiglie, bambini e adozioni

**FR-ADO-01 · Un bambino, un solo sostenitore attivo** (AMM-03). Un bambino può avere nel tempo più adozioni, ma al massimo una attiva. Per riaffidarlo l’amministratore chiude l’adozione (data di fine e motivo) e ne apre una nuova (AMM-03 AC-02). **Motivazione:** quando un sostenitore interrompe, il bambino viene riaffidato; lo storico serve alla rendicontazione e alle certificazioni.

**FR-ADO-02 · Cosa passa con il riaffido** (AMM-03, VOL-02). Il nuovo sostenitore vede tutto lo storico del bambino (foto, pagelle, notizie) e nessun dato del sostenitore precedente (identità, donazioni, lettere, messaggi). Letterine, disegni e regali, mandati o ricevuti, restano del padrino precedente: il nuovo non li vede (FR-LET-03). **Motivazione:** continuità per il bambino, riservatezza per il sostenitore.

**FR-ADO-03 · Cosa vede il sostenitore dopo la chiusura** (AMM-03, SOS-07). Il sostenitore precedente vede le informazioni del bambino e le proprie fino alla data di chiusura, nulla di successivo.

**FR-ADO-04 · Durata e rinnovo dell’adozione** (AMM-03, SOS-07). L’adozione è un impegno annuale ricorrente: 180 € per l’adozione scolastica, 500 € per l’adozione in casa famiglia. Il primo pagamento copre l’anno in corso (chi adotta a marzo 2026 paga il 2026); chi adotta a novembre o dicembre paga già l’anno dopo, e il primo rinnovo gli arriva a novembre dell’anno dopo. Poi il padrino rinnova a fine anno per l’anno successivo, con bonifico, anche ricorrente (codice 12 nel tracciato VERIF!CO), o con carta. Ogni anno è registrato come annualità dell’adozione (anno, importo, stato: in attesa, pagata, non rinnovata). Il padrino riceve un promemoria il 1° novembre e, se non ha ancora pagato, un secondo il 1° dicembre, con l’invito a pagare entro il 10 dicembre. Dal 1° febbraio l’annualità non pagata risulta “non rinnovata”: l’adozione compare fra le Scadenze e l’amministratore la chiude e riaffida il bambino a un altro sostenitore (AMM-03). L’adozione in casa famiglia funziona allo stesso modo, con un importo di 500 € che si può cambiare all’apertura della richiesta (per esempio per un bambino con disabilità, FR-INT-04) e imputata alla gestione della casa famiglia (FR-INT-02). In fase 2: pagamento ricorrente con carta.

**FR-ADO-05 · Compleanno** (AMM-02). Con il consenso al compleanno (FR-CON-01), il sostenitore vede giorno e mese del compleanno del bambino, mai l’anno di nascita. In fase 2 riceve un’email qualche giorno prima, con l’invito a mandare gli auguri tramite l’associazione.

**FR-ADO-06 · Adozione e aggiornamenti** (VOL-02, SOS-07). L’adozione è il rapporto fra padrino e bambino: resta attiva finché il padrino rinnova e il bambino è nel programma (AMM-03). Non è un intervento: non ha una checklist né uno stato “rendicontato”. Si apre quando viene pagata la richiesta di adozione (RIC), insieme all’annualità dell’anno in corso. Iscrizione, foto con la divisa, pagelle e lavori di fine anno sono aggiornamenti della scheda del bambino (VOL-02), visibili al padrino con le regole del consenso (FR-CON-01). **Motivazione:** l’adozione è un sostegno continuativo al bambino, rinnovato ogni anno, non una consegna da rendicontare.

**FR-CON-01 · Consenso della famiglia** (AMM-01, AMM-02, VOL-01, SOS-03, SOS-07). Ogni famiglia firma **un solo modulo bilingue, italiano e inglese, con una casella per ogni scopo** (modello nell’Allegato I). Gli scopi sono quattro:
1. **foto e notizie al padrino**: foto riservate, pagelle e notizie visibili solo al sostenitore del bambino;
2. **pubblicazione**: foto e storie nella vetrina, sul sito e sui social, anche tramite il bot;
3. **compleanno**: giorno e mese di nascita comunicati al padrino;
4. **informazioni sulla salute**: conservate solo dall’associazione per organizzare gli aiuti, mai mostrate al padrino né pubblicate.
- Il modulo riporta nome del genitore o tutore, villaggio e data. La referente lo fa firmare (o apporre l’impronta digitale davanti a un testimone), lo fotografa e lo invia via WhatsApp; l’originale cartaceo resta alla referente. Per i bambini della casa famiglia firma la referente stessa, che ne è il tutore, e aggiorna il modulo quando entra un nuovo bambino.
- L’amministratore aggancia il modulo alla scheda famiglia giusta, carica la foto o la scansione e riporta le **quattro caselle come le ha segnate la famiglia**, con data e nome di chi l’ha raccolto. Il modulo è un dato sensibile (FR-RUO-02).
- Il sistema applica ogni scopo automaticamente a ogni visualizzazione e pubblicazione, compresa quella del bot, che chiede al gestionale prima di pubblicare. **Senza modulo caricato tutte le caselle valgono “no”**: foto archiviate ma non mostrate, nessuna pubblicazione nella vetrina né sui social, nessun compleanno, nessuna informazione sanitaria registrata. Senza il consenso alla pubblicazione una richiesta di sostegno compare comunque nella vetrina, ma senza foto e con solo nome ed età del bambino: dire no non toglie l’aiuto. Per i contenuti social senza un beneficiario preciso il volontario conferma che non ci sono minori riconoscibili senza consenso.
- La famiglia può revocare uno o più scopi in qualsiasi momento: la revoca ha effetto immediato anche sui contenuti già caricati.
- La vista d’insieme mostra le famiglie con e senza modulo caricato. I consensi delle famiglie già seguite si raccolgono **gradualmente** durante le visite della referente; finché il modulo manca, il padrino vede stati e date ma non le foto. Le richieste nuove richiedono il modulo prima dell’approvazione. Per il collaudo bastano alcune famiglie di fantasia con un modulo finto.

**Motivazione:** il GDPR chiede un consenso specifico per ogni scopo, e i dati sanitari di un minore richiedono un consenso esplicito. Un solo modulo con quattro caselle resta semplice da raccogliere per la referente e permette alla famiglia di scegliere. Il modello va verificato con il referente privacy dell’associazione e con la referente in Uganda (Allegato F, DIP-14).

### Richieste di sostegno, carrello e pagamenti

**FR-CAT-01 · Richieste personali e voci fisse** (AMM-01, SOS-03). La vetrina offre due tipi di sostegno.
- **Richieste personali**, per un beneficiario preciso (bambino o famiglia): adozione scolastica, adozione in casa famiglia, operazione chirurgica, carrozzina, costruzione casa, affitto terreno agricolo, acquisto terreno edificabile. Ognuna ha foto pubbliche, storia, costo, codice (RIC-0042) e stato (bozza, aperta, sostenuta, chiusa). Nasce dal bot (🆘 Richiesta di aiuto) o dal gestionale, preparata da un volontario abilitato; l’amministratore la approva. Una richiesta aperta da più di 30 giorni senza sostenitori viene segnalata. Per le operazioni la storia descrive il bisogno in modo generico, mai la diagnosi, anche nei testi social.
- **Voci fisse**, bisogni sempre presenti e non legati a un beneficiario al momento della donazione: materassi, scarpe, animali (il sostenitore sceglie la specie, ognuna con il suo prezzo: ogni specie è una categoria del gruppo “Animali”, mostrate insieme in vetrina), sedia a rotelle, terreno da coltivare, casetta, opere della casa famiglia (importo libero) e sostegno della casa famiglia, che rimanda al calendario solidale (FR-CAN-03). Il sostenitore può indicare “quanti” (es. 3 materassi × 10 € = 30 €) solo per calcolare l’importo: il gestionale registra importo e categoria, non le unità. Il beneficiario si decide alla consegna (FR-INT-08). Un post di richiesta di aiuto per una voce fissa non crea una richiesta nuova, ma rimanda alla voce.

Sedia a rotelle, terreno e casetta esistono in tutti e due i modi, con due categorie distinte: la voce fissa per chi vuole aiutare senza scegliere la famiglia, la richiesta personale quando c’è una famiglia precisa. **Motivazione:** chi guarda la vetrina vede sempre tutti gli aiuti possibili, anche quando nessuna famiglia ha una richiesta aperta.

Una categoria di richieste personali può essere segnata come “adozione”: le sue richieste, quando vengono sostenute, aprono un’adozione con rinnovo annuale (FR-ADO-04) e non un intervento.

L’amministratore aggiunge o toglie dalla vetrina, dalla dashboard, sia le richieste sia le voci fisse. Le categorie sono un’unica lista gestita nel gestionale e usata anche dal bot (FR-BOT-03). L’amministratore e il volontario abilitato le aggiungono e le modificano, con la loro checklist (FR-INT-03). Una categoria si nasconde dalla vetrina e dal bot per le nuove richieste (`in_vetrina`); si cancella solo se non è mai stata usata da richieste, interventi, donazioni, crediti o carrelli. Ogni modifica a una categoria o alla sua checklist è registrata con chi, quando, valore precedente e nuovo (FR-IMP-01). La checklist di un intervento si copia nell’intervento quando viene creato: una modifica alla checklist vale solo per gli interventi nuovi, come il costo (FR-INT-04).

**FR-CAT-02 · Come si presenta una categoria** (SOS-03, AMM-01). Ogni categoria può avere una **foto** generale (JPG o PNG, fino a 10 MB). In vetrina la foto di una voce fissa è grande come quella di una richiesta, con il nome dell’aiuto sotto (es. “Un materasso”). Una voce fissa può avere anche una **frase** (fino a 160 caratteri) e una data **“In evidenza fino al”**: fino a quel giorno compreso sta in cima alla vetrina invece che fra gli altri aiuti. Le impostano l’amministratore e il volontario abilitato, dalla scheda della categoria; ogni modifica è registrata. La foto non è legata a una richiesta né a un beneficiario, quindi non segue il modulo di consenso della famiglia: se ci sono persone riconoscibili, minori compresi, serve la loro liberatoria e chi carica la conferma (FR-CON-01). La vede solo chi è entrato, ospiti compresi, con un link firmato (NFR-08). **Motivazione:** un aiuto con la sua foto si capisce subito; l’evidenza permette una promozione a tempo senza dover ricordare di toglierla.

**FR-CAT-03 · “Regala questo aiuto”** (SOS-07). Dalla pagina di una donazione pagata, per ogni aiuto la cui categoria ha una foto, il sostenitore prepara una **cartolina** con la foto, il tipo di aiuto, e a scelta il nome di chi la riceve, una dedica e chi la manda; la scarica come immagine, da stampare o mandare. La cartolina si crea nel browser: nomi e dedica sono dati di un’altra persona e il gestionale **non li riceve e non li salva**. Non riporta mai il beneficiario, il suo codice o l’importo. **Motivazione:** riprende le gift card di Natale 2024, ma vale per ogni occasione.

**FR-SOS-01 · Causale standard** (SOS-05). Al momento del bonifico il sostenitore trova la causale già compilata da copiare (es. `EROGAZIONE LIBERALE - CF … - ADOZIONE BAM-0102`, `EROGAZIONE LIBERALE - CF … - UN MATERASSO`), secondo FR-FIS-01. Si usa il trattino semplice, perché quello lungo può essere rifiutato dalle banche.

**FR-REG-06 · Primo amministratore** (ARC-001). Alla prima accensione, se il database non ha ancora un account amministratore e la configurazione indica l'indirizzo `ADMIN_EMAIL` con `ADMIN_NOME` e `ADMIN_COGNOME`, il sistema crea l'account amministratore con quell'email, già confermata, e manda il link per impostare la password (come “Password dimenticata”). Se un amministratore esiste già, la variabile non ha effetto. La password non passa mai dalla configurazione. **Motivazione:** su un database nuovo nessuno potrebbe accedere, e senza un amministratore non c'è chi configura permessi e volontari.

**FR-REG-07 · Porta chiusa prima dell’apertura** (SOS-01, AMM-08). Il gestionale parte **chiuso**: entrano gli amministratori e le persone la cui email è nell’elenco degli invitati, qualunque sia il loro ruolo. Il controllo vale per registrazione, accesso, accesso ospite e rinnovo della sessione: chi viene tolto dall’elenco esce entro 15 minuti. A chi non è invitato la registrazione e l’ingresso come ospite danno la risposta di sempre, senza dire chi è nell’elenco, ma non creano nulla e non mandano email; le pagine d’ingresso avvisano che l’area è in preparazione. L’amministratore apre a tutti, o richiude, dalle impostazioni; ogni cambio resta nel registro. **Motivazione:** si prova il percorso vero dei contenuti sul server vero senza mostrarli a nessuno. La porta chiusa non sostituisce il consenso delle famiglie: anche a porta chiusa le foto restano sul server e nelle copie di sicurezza. Per questo la prova interna con dati reali ha regole proprie e finisce con la cancellazione di tutto (cap. 16, FR-CON-01, DIP-07, DIP-14).

**FR-REG-08 · Link diretto alla vetrina** (SOS-01, AMM-08). Dalle impostazioni l’amministratore crea un link che apre la vetrina **senza email né password**, anche a porta chiusa. Ogni persona che lo apre è un ospite a sé: vede la vetrina con le sole foto pubbliche e ha la sua area, con carrello e preferiti; per donare si registra come tutti gli altri, con la presa visione dell’informativa. Non vede la gestione. Vale un link alla volta: dura quanto l’accesso ospite (7 giorni), crearne uno nuovo o spegnerlo chiude quello di prima, e chi è dentro esce entro 15 minuti. L’indirizzo si vede solo quando viene creato: nel database resta l’impronta, con chi l’ha creato e quando. Chi entra così non riceve email e non si conta fra gli ospiti della vista d’insieme. **Limite accettato:** se il link viene inoltrato entra anche chi lo riceve, e non si sa chi è; per questo scade e si può spegnere. **Motivazione:** far vedere la vetrina a pochi volontari di fiducia senza passaggi.

**FR-SOS-02 · Vetrina e carrello solidale** (SOS-03). La vetrina è riservata agli utenti registrati e agli ospiti (FR-REG-05): richieste personali aperte e sostenute negli ultimi 30 giorni, voci fisse, card “Adotta un giorno” verso il calendario solidale. Mettere una richiesta nel carrello **non la prenota**; alla chiusura della sessione il contenuto passa nei **preferiti**, con un avviso se una richiesta salvata viene sostenuta da altri. La sessione si chiude con “Esci” oppure quando scade: in tutti e due i casi il carrello passa nei preferiti. Filtri, condivisione e comportamenti: SOS-03. **Motivazione:** il pubblico conosce già le storie dai social; la vetrina è il passo successivo per chi vuole seguire da vicino.

**FR-PAG-01 · Metodi di pagamento** (SOS-04, SOS-05, SOC-01). Metodo principale: **carta**, tramite un fornitore di pagamenti esterno, con conferma immediata; i dati della carta non passano mai dal gestionale. Ultima scelta: **bonifico**, con IBAN e causale standard e caricamento della quietanza (FR-DON-01). Satispay è offerto dalla stessa pagina di Stripe, insieme alla carta, senza integrazioni in più; PayPal in fase 2.

**FR-CAR-01 · Chi paga per primo** (SOS-03, SOS-04, SOS-05). Vale solo per le richieste personali: le voci fisse non si esauriscono. Una richiesta personale resta disponibile finché non arriva un pagamento: con carta vale la conferma immediata, con bonifico il caricamento della quietanza o la registrazione del pagamento da parte dell’amministratore (FR-DON-01). Il primo pagamento vince: la richiesta passa a “Sostenuto ✓” e non è più acquistabile.

**FR-CAR-02 · Credito solidale** (SOS-04, SOS-05, SOS-06). Se arriva un secondo pagamento per una richiesta già sostenuta, la donazione diventa un **credito solidale** nell’area riservata del sostenitore, utilizzabile per un’altra richiesta **della stessa tipologia e dello stesso importo**. Se in una donazione le richieste già sostenute da altri sono più di una, nasce un credito per ciascuna, con la sua tipologia, il suo importo e il suo stato. Le voci fisse non generano crediti, perché non si esauriscono. Il credito non è rimborsabile né cedibile; la regola è spiegata e accettata prima del pagamento (SOS-04 AC-03, SOS-05 AC-07). Finché tutti i suoi crediti non sono usati o scaduti, la donazione non va a VERIF!CO: entra nel file del mese in cui si chiude l’ultimo, con la destinazione definitiva (FR-VER-02).

**FR-CAR-03 · Scadenza del credito solidale** (SOS-06). Chi ha un credito attivo riceve **un’email ogni settimana** con le richieste compatibili disponibili e un pulsante che porta nell’area riservata per accettarne una dopo l’accesso, più un avviso prima della scadenza. Dopo **1 mese** il credito scade e diventa **erogazione liberale per il sostentamento della casa famiglia Effatà** (FR-INT-07); il sostenitore riceve un’email di ringraziamento che lo informa.

**FR-DON-01 · Quietanza caricata dal sostenitore** (SOS-05). Dopo il bonifico il sostenitore carica nell’area riservata la quietanza della banca, con importo e data: la donazione passa allo stato “dichiarata”. La quietanza è un dato sensibile (FR-RUO-02). Se l’amministratore vede il bonifico sul conto e la quietanza manca, registra lui il pagamento con importo e data: vale come la quietanza, parte il ringraziamento e il registro delle modifiche segna chi l’ha fatto. La conferma definitiva arriva dopo, quando l’amministratore controlla il conto (FR-DON-02). Promemoria e decadenza dell’impegno: SOS-05 AC-03 e FR-IMP-01.

**FR-DON-02 · Conferma e anomalie** (AMM-04, SOS-05). L’amministratore controlla il conto e conferma a mano ogni donazione dichiarata che ritrova: passa a “confermata” e il registro delle modifiche segna chi e quando. Una donazione confermata non si annulla più. Con l’importazione mensile dell’estratto conto (extra finale, cap. 17.2) la conferma diventa automatica: le donazioni dichiarate vengono ritrovate e passano a “confermate”; solo quelle confermate vanno a VERIF!CO. Una donazione dichiarata non ritrovata diventa un’anomalia: l’amministratore verifica e, se la quietanza non corrisponde a un bonifico reale, annulla la donazione (con il motivo) e riapre la richiesta. Una donazione non viene mai cancellata.

**FR-FIS-01 · Donante e avente diritto alla detrazione** (SOS-02, SOS-05). Nel modulo dati si indica l’avente diritto alla detrazione (nome, cognome, codice fiscale) se diverso dal donante, e l’eventuale opposizione all’invio dei dati all’Agenzia delle Entrate. La causale standard contiene la dicitura “erogazione liberale”, il codice fiscale dell’avente diritto, nome e cognome se non intestatario del conto e il codice dell’adozione o dell’intervento. Vincolo: la causale resta entro 140 caratteri. Per un bonifico la detrazione va al codice fiscale scritto nella causale ricevuta; se nel bonifico manca, vale quello indicato nel gestionale. Il codice fiscale del donante è facoltativo: senza, la donazione è valida ma non riceve la certificazione, e il donatore ne è avvisato prima del pagamento. L’indirizzo non è richiesto.

**FR-RING-01 · Conferme e ringraziamenti automatici** (SOS-04, SOS-05, AMM-03). Alla scelta del bonifico parte un’email con IBAN e causale standard. La **conferma di donazione con il ringraziamento** parte al pagamento con carta, al caricamento della quietanza o alla registrazione del pagamento da parte dell’amministratore, e indica che non è valida ai fini fiscali (FR-RIC-01). Alla chiusura di un’adozione parte un’email di ringraziamento per il sostegno dato. I testi sono modelli modificabili dall’amministratore; il bot non invia più ringraziamenti; in caso di errore di invio il sistema ritenta e lo segnala nella vista d’insieme.

**FR-COM-01 · Preferenze di comunicazione** (SOS-09). Il sostenitore sceglie quali comunicazioni ricevere: ringraziamenti, conferme e comunicazioni obbligatorie sempre; avvisi di novità, promemoria e newsletter a scelta.

### Interventi e imputazione

**FR-INT-01 · Finanziatori di un intervento.** Un intervento ha uno o più finanziatori, ciascuno con la propria quota; la somma delle quote non supera il costo. Nel caso normale c’è un solo finanziatore. **Motivazione:** prevedere subito il caso multiplo evita migrazioni del modello dei dati.

**FR-INT-02 · Imputazione delle entrate** (AMM-05). Ogni entrata confermata va imputata a un capitolo (adozioni, adozioni in casa famiglia, casetta, affitto, animali, operazione, sedia a rotelle…, casa famiglia Effatà, Cassa sostegno Effatà) e, dove previsto, a un intervento, che diventa una “cosa da fare”, oppure all’annualità di un’adozione (FR-ADO-04). Ogni capitolo corrisponde a un Progetto di VERIF!CO (ID_PROGETTO), che porta il movimento sul conto di ricavo:

| Categorie del gestionale | Progetto e conto di VERIF!CO |
| --- | --- |
| Adozione scolastica | Adozioni scolastiche (215.020.01) |
| Opere della casa famiglia (lavori e acquisti) | Casa struttura (215.020.02) |
| Adozione in casa famiglia; sostegno della casa famiglia; crediti solidali scaduti | Gestione della casa famiglia Effatà: progetto e conto da definire con l’amministratore (Allegato F) |
| Materassi, scarpe, animali, costruzione casa, affitto terreno agricolo, acquisto terreno edificabile | Aiuto famiglie in difficoltà (215.020.03) |
| Operazione chirurgica, carrozzina | Cure ospedaliere (215.020.04) |
| Cassa sostegno Effatà | Da definire con l’amministratore (Allegato F) |

Il tracciato di importazione di VERIF!CO non ha un campo per il conto di bilancio, quindi la destinazione viaggia con il campo Progetti. Che il progetto porti davvero il movimento sul conto giusto va verificato con l’assistenza VERIF!CO (DIP-15). **Motivazione:** oggi l’imputazione in VERIF!CO si fa con il conto di bilancio e i Progetti quasi non sono usati.

**FR-INT-03 · Checklist di rendicontazione per tipo** (VOL-01, SOS-07). Ogni tipo di intervento ha un elenco di prove di realizzazione richieste, configurabile dall’amministratore: foto della consegna per materassi, scarpe, animali e carrozzine; foto, contratto e fattura dove esistono, come per la casetta. Le adozioni non hanno checklist (FR-ADO-06). Un intervento è “rendicontato” solo con tutte le prove caricate, che diventano visibili al donante nella sua area riservata (con le regole di FR-CON-01). Quando le prove arrivano dal bot, il bot mostra le voci mancanti, l’AI propone quella giusta guardando le foto e il volontario conferma con un tocco, una volta per invio; le foto che non corrispondono a una voce vanno nella scheda come aggiornamento.

**FR-INT-04 · Costo dichiarato dell’intervento** (AMM-01, AMM-08). Ogni tipo di intervento ha un costo standard in un listino configurabile, proposto come valore iniziale; ogni richiesta può avere un costo proprio (per esempio l’adozione in casa famiglia di un bambino con disabilità). La spesa coincide con il costo dichiarato e finanziato dal donante; non si registrano fatture di spesa. Il volontario che prepara una richiesta può proporre un costo diverso dal listino (es. il preventivo di un’operazione indicato dalla referente); decide l’amministratore all’approvazione. Il costo si può modificare solo prima del primo pagamento, poi resta congelato.

**FR-INT-05 · Donazioni generiche** (AMM-05). Un’entrata senza destinazione specifica va nel capitolo “Cassa sostegno Effatà”, senza creare interventi.

**FR-INT-06 · Imputazione guidata dalla causale** (AMM-05, SOS-05). La parte dell’entrata che corrisponde a interventi riconoscibili dalla causale (le richieste personali per il loro costo, le voci fisse per l’importo indicato) viene imputata a quegli interventi o a quelle voci; tutto ciò che non corrisponde va nella Cassa sostegno Effatà. Esempio: 200 € con causale “adozione BAM-0102” → 180 € all’adozione + 20 € in cassa. In fase 1 l’amministratore imputa a mano le causali libere; in fase 2 l’AI potrà proporre l’imputazione, sempre confermata dall’amministratore.

**FR-INT-07 · Casa famiglia Effatà** (SOS-06, AMM-07). La casa famiglia Effatà è un progetto specifico dell’associazione: una comunità protetta per minori, di cui la referente è tutore. Ha un proprio capitolo, distinto dalla Cassa sostegno Effatà (la cassa per le donazioni generiche), e un proprio ID_PROGETTO in VERIF!CO. In vetrina ha due voci fisse: **opere della casa famiglia** (lavori e acquisti, importo libero) e **sostegno della casa famiglia** (cibo, cuoca, infermiera, personale assistenziale, manutenzione), che corrisponde ai 50 € al giorno del calendario solidale. Le opere vanno al progetto Casa struttura; il sostegno, le adozioni in casa famiglia e i crediti scaduti alla gestione della casa famiglia (FR-INT-02). Riceve i crediti solidali scaduti (FR-CAR-03), compare fra i capitoli con obiettivo annuale (FR-DASH-02) ed è collegata alle adozioni in casa famiglia.

**FR-INT-08 · Consegne delle voci fisse** (VOL-01, SOS-07). Per le voci fisse si rendiconta la donazione, non si contano le unità. Le donazioni per una voce fissa restano “in attesa di consegna”. Quando la referente manda le foto di una consegna (es. materassi alla famiglia FAM-0045), il volontario le carica con ✅ Aiuto consegnato, la categoria e la famiglia che ha ricevuto la consegna (obbligatoria: le foto entrano nella sua scheda); il gestionale crea l’intervento e gli collega tutte le donazioni di quella voce ancora da rendicontare, che diventano “rendicontate”: ogni donatore vede le foto con “Consegnato”. Le donazioni successive aspettano la consegna seguente. **Motivazione:** la referente compra e consegna secondo i bisogni, non a pezzi per donatore; contare le unità creerebbe consegne “in più” o “in meno” senza utilità per chi dona.

### Canali, VERIF!CO e certificazioni

**FR-CAN-01 · Canali di entrata** (AMM-05). Le donazioni arrivano dal conto UniCredit (bonifici singoli e versamenti cumulativi di Stripe, il fornitore delle carte, che gestisce anche Satispay) e da campagne e iniziative esterne come GoFundMe o il calendario solidale. I versamenti delle campagne si imputano alla raccolta fondi corrispondente (ID_RACCOLTAFONDI di VERIF!CO) e possono finanziare interventi, senza creare sostenitori individuali.

**FR-CAN-03 · Calendario solidale** (AMM-04). Il calendario solidale resta un sito a sé (calendario.effataitalia.it), con la sua griglia dei giorni e le gift card; un giorno si adotta una sola volta, con 50 €, con carta o Satispay tramite Stripe. La vetrina vi rimanda con la card “Adotta un giorno”. Con l’importazione dell’estratto conto (extra finale, cap. 17.2) l’amministratore carica ogni mese il file CSV delle donazioni esportato dal calendario; il gestionale le registra come confermate, senza doppioni se lo stesso file viene caricato di nuovo, le imputa al sostegno della casa famiglia, crea o aggiorna l’anagrafica del donatore e le include nel file per VERIF!CO. **Motivazione:** il calendario usa lo stesso account del fornitore delle carte, quindi senza queste donazioni i versamenti sul conto non tornerebbero con le quadrature; inoltre le offerte diventano visibili nel gestionale (intervista 3). **Fase 2 (cap. 17.2):** importazione automatica ogni notte, con un token in sola lettura e mai con la password dell’amministratore (DIP-18), così le offerte sono visibili il giorno dopo.

**FR-CAN-02 · Invito ai donatori delle campagne** (fase 2). Tramite i messaggi della piattaforma l’associazione invita i donatori a registrarsi; i consensi si raccolgono alla registrazione.

**FR-VER-01 · Dati fra gestionale e VERIF!CO** (AMM-06). VERIF!CO resta il riferimento per contabilità, uscite, fornitori, bilancio, certificazioni e newsletter. Le anagrafiche raccolte e completate nel gestionale passano anche a VERIF!CO (direzione gestionale → VERIF!CO); le correzioni fatte direttamente in VERIF!CO vanno riportate anche nel gestionale. Il collegamento avviene tramite l’ID dell’anagrafica VERIF!CO. L’associazione usa **VERIF!CO Maxi** (contabilità per competenza): il file di caricamento contiene solo le **entrate confermate, con importi positivi**, e usa i campi ID_PROGETTO, ID_RACCOLTAFONDI e ID_5PER1000. I movimenti si collegano alle anagrafiche in due modi: nel tracciato master tramite l’anagrafica, nel tracciato Stripe tramite l’**email**, perché quel tracciato non ha il codice fiscale; per questo l’anagrafica in VERIF!CO deve avere la stessa email usata nel pagamento, e la stessa email non deve appartenere a più anagrafiche. Il tracciato non ha un campo per il conto di bilancio: la destinazione contabile viaggia con il campo Progetti (FR-INT-02).

**FR-VER-02 · Caricamento massivo in VERIF!CO** (AMM-06; extra finale, cap. 17.2). Ogni mese, dopo l’importazione dell’estratto conto, l’amministratore apre “Contabilità → Prepara VERIF!CO” e il gestionale genera tre file: 1) le **anagrafiche** nuove o modificate, con codice fiscale ed email uguale a quella dei pagamenti (file di importazione, se VERIF!CO lo consente, oppure elenco da inserire a mano); 2) i **bonifici** confermati nel tracciato master; 3) i **pagamenti con carta e Satispay** nel tracciato Stripe, una riga per pagamento (calendario compreso), con l’email del donatore. Le donazioni diventate credito solidale entrano nel file del mese in cui il credito viene usato o scade, con la data del pagamento e la destinazione definitiva (FR-CAR-02; da confermare con il commercialista, Allegato F). L’amministratore li carica da “Contabilità → Importazione movimenti” in quest’ordine, prima le anagrafiche e poi i movimenti, e segna il mese come “caricato”. In VERIF!CO i pagamenti con carta entrano sul conto finanziario STRIPE alla data del pagamento; i versamenti di Stripe sul conto UniCredit si registrano come giroconto da STRIPE a UNICREDIT, con le commissioni di Stripe come costo (un movimento per versamento; schema da confermare con il commercialista, Allegato F). Un invio completamente automatico richiederebbe un’API di VERIF!CO (DIP-12).

**FR-VER-03 · Chiusura annuale per le certificazioni** (fase 2, cap. 17.2; AMM-06, SOS-08). La prima chiusura che riguarda il gestionale è quella del 2027, a gennaio 2028; fino ad allora l’amministratore la prepara in VERIF!CO come oggi. Dal 1° gennaio la sezione Scadenze mostra la checklist di chiusura dell’anno precedente, con scadenza predefinita al 15 febbraio: estratto conto di dicembre importato; nessuna donazione dell’anno ancora dichiarata o con anomalie; l’elenco dei donatori dell’anno senza codice fiscale, con la possibilità di inviare inviti a completarlo prima della chiusura; file e anagrafiche caricati in VERIF!CO. **Motivazione:** VERIF!CO invia le certificazioni una volta l’anno, fra fine febbraio e inizio marzo; i dati devono essere completi prima.

**FR-RIC-01 · Certificazioni per la detrazione** (SOS-08, AMM-06). Le certificazioni restano prodotte e inviate da VERIF!CO, una volta l’anno, sulle donazioni dell’anno precedente; il gestionale invia solo la conferma non valida ai fini fiscali (FR-RING-01). Nell’area riservata lo storico delle donazioni con il totale dell’anno (il riepilogo annuale in PDF, non valido ai fini fiscali, è in fase 2, cap. 17.2) e il pulsante “Richiedi copia della certificazione”, che crea una richiesta per l’amministratore. Il caricamento dei PDF delle certificazioni sarà valutato dopo la risposta dell’assistenza VERIF!CO (DIP-12).

### Vista d’insieme, report e impostazioni

**FR-DASH-01 · Vista d’insieme** (AMM-07). La dashboard dell’amministratore mostra: persone per ruolo (ospiti, simpatizzanti, sostenitori, archiviati) e quanti ospiti diventano sostenitori; donatori senza codice fiscale; bambini con e senza sostenitore; famiglie con e senza modulo di consenso; donazioni del periodo, dichiarate e confermate separatamente; entrate da abbinare o da imputare; Cassa sostegno Effatà; crediti solidali attivi; interventi per tipo e per stato con le prove mancanti; padrini storici senza bambino e bambini senza padrino; invii dal bot rifiutati; segnalazioni e anomalie. Ogni numero si apre in un elenco. Il volontario vede solo i numeri operativi, senza importi.

**FR-DASH-02 · Obiettivi e andamento** (fase 2, cap. 17.2; AMM-07). L’amministratore fissa un obiettivo annuale per ogni capitolo; la vista d’insieme mostra raccolto contro obiettivo, con la percentuale, e l’andamento mese per mese di donazioni e interventi, confrontato con lo stesso periodo dell’anno precedente. Gli obiettivi potranno essere ripresi dal piano economico di VERIF!CO, se esiste (Allegato F). **Motivazione:** interviste 1 e 3 (cap. 6.2): avere sempre il dato aggiornato rispetto al previsionale.

**FR-REP-01 · Filtri, report e scadenze** (AMM-07). Ogni elenco è paginato, filtrabile per categoria e periodo ed esportabile in CSV, che si apre con Excel (il file in formato Excel è in fase 2, cap. 17.2). La sezione Scadenze raccoglie in un solo punto le date da rispettare: importazione dell’estratto conto del mese precedente (entro il giorno 10; con l’extra finale, cap. 17.2), chiusura annuale (FR-VER-03, fase 2), crediti solidali in scadenza, impegni con bonifico in attesa di quietanza, richieste senza sostenitori, adozioni da rinnovare e non rinnovate (FR-ADO-04). **Motivazione:** intervista 4 (cap. 6.2).

**FR-REP-02 · Ricerca e situazione di una persona** (AMM-07). L’amministratore cerca una persona per nome, email, codice fiscale o IBAN, oppure un beneficiario per nome o codice, e ne apre la situazione completa: dati, donazioni con il loro stato, adozioni e interventi sostenuti, crediti, comunicazioni inviate. **Motivazione:** intervista 4 (cap. 6.2): trovare subito le informazioni senza scorrere elenchi.

**FR-IMP-01 · Impostazioni configurabili** (AMM-08). L’amministratore modifica senza interventi tecnici le impostazioni seguenti; ogni modifica è registrata con chi, quando, valore precedente e nuovo valore.

| Impostazione | Valore predefinito |
| --- | --- |
| Azioni abilitate per ogni volontario | Nessuna |
| Visibilità dei dati non sensibili (FR-RUO-04) | Come nella scheda beneficiario (Allegato B) |
| Listino dei tipi di intervento e checklist di rendicontazione | Definiti con l’associazione prima del collaudo |
| Obiettivi annuali per capitolo | Nessuno |
| Testi delle email | Modelli iniziali |
| Email riassuntiva giornaliera delle bozze da approvare | Attiva |
| Segnalazione delle richieste senza sostenitori | 30 giorni |
| Richieste sostenute mostrate nella vetrina | 30 giorni |
| Promemoria e decadenza dell’impegno con bonifico | 7 e 30 giorni |
| Promemoria del rinnovo dell’adozione e termine oltre il quale è non rinnovata (FR-ADO-04) | 1° novembre e 1° dicembre (pagamento entro il 10 dicembre); non rinnovata dal 1° febbraio |
| Scadenza del credito solidale | 1 mese |
| Bambini senza aggiornamenti in “Cose da fare” | 6 mesi |
| Scadenza della chiusura annuale | 15 febbraio |
| Durata dell’accesso ospite e promemoria (FR-REG-05) | 7 giorni, promemoria al 5° |
| Area riservata aperta a tutti (FR-REG-07) | No: entrano gli amministratori e gli invitati |
| Link diretto alla vetrina (FR-REG-08) | Nessuno: si crea, si copia e si spegne dalla stessa pagina |
| Email degli invitati a porta chiusa (FR-REG-07) | Nessuna; al massimo 50 |
| Promemoria dell’importazione dell’estratto conto (extra finale, cap. 17.2) | Entro il giorno 10 del mese |
| Scadenza della presa in carico in “Cose da fare” | 30 giorni |
| Inattività dell’accesso (fase 2) | 12 mesi |

### Codici, foto e comunicazioni

**FR-COD-01 · Codici identificativi** (AMM-01, AMM-02, AMM-09). I codici li genera sempre il gestionale, progressivi e mai riutilizzati: **BAM-0215** per un bambino (alla conferma della scheda), **FAM-0045** per una famiglia, **RIC-0042** per una richiesta personale (all’approvazione). Le voci fisse non hanno codice. I codici compaiono nella causale standard, nella scheda vista dal sostenitore e nelle schermate di amministratori e volontari; non contengono dati personali. La referente non deve usarli: continua a scrivere i nomi. **Motivazione:** oggi non esiste un codice dei bambini, e il nome da solo non distingue i molti bambini con lo stesso nome.

**FR-FOTO-01 · Visibilità delle foto** (VOL-02, VOL-04, SOS-07). Ogni foto ha uno di due livelli: **pubblica** (social e vetrina) oppure **riservata al padrino** (solo nella scheda, visibile al padrino dopo l’adozione, all’amministratore e al volontario che l’ha caricata). Le foto scelte per i social sono pubbliche, le altre dello stesso invio riservate. Letterine, disegni e foto dei regali sono sempre riservati al padrino, mai pubblici (FR-LET-01). L’amministratore può nascondere o eliminare qualsiasi foto. Il consenso della famiglia vale per entrambi i livelli (FR-CON-01).

**FR-FOTO-02 · Data dei contenuti e dati della pagella** (VOL-02, SOS-07). Ogni foto, notizia e pagella ha la **data a cui si riferisce**, distinta dal giorno in cui è stata caricata: all’inizio è il giorno del caricamento, chi carica dal gestionale può indicarne un’altra e l’amministratore la corregge in ogni momento. Gli elenchi seguono questa data, dalla più vecchia alla più recente. Per ogni pagella l’amministratore può scrivere **anno, trimestre (1-3), classe, voti per materia con il massimo, posizione e numero di alunni, commento della scuola**; il totale è la somma dei voti, non si scrive a mano. I dati della pagella sono riservati come il file: li vedono solo l’amministratore e il padrino, con il consenso della famiglia (FR-CON-01), e non contengono informazioni sulla salute. Il limite dell’adozione chiusa (FR-ADO-03) resta legato al giorno del caricamento: una data vecchia non mostra all’ex padrino contenuti arrivati dopo. **Motivazione:** foto e pagelle arrivano spesso a gruppi e in ritardo; senza la loro data il padrino non può seguire i progressi del bambino.

**FR-COM-02 · Comparire nei post social** (fase 2, cap. 17.2; SOS-01, SOS-09). In fase 1 i post non nominano i sostenitori e la casella non viene mostrata. Il sostenitore sceglie se il suo nome può comparire nei post dell’associazione: casella facoltativa e non preselezionata alla registrazione, modificabile nel profilo. Se ha acconsentito, il gestionale dà al bot nome, iniziale del cognome e provincia (“Maria R. di Treviso”) per i post di un aiuto consegnato; altrimenti il post non lo nomina.

### Letterine

**FR-LET-01 · Letterine e regali dal bambino** (fase 1; SOS-10, AMM-10, VOL-04). Dal bot, sotto ✅ Aiuto consegnato, c’è il tipo **Letterina o regalo** con tre categorie: letterina del bambino, disegno, regalo consegnato. Il contenuto si aggancia al bambino come gli altri (FR-BOT-05), è sempre riservato al padrino (mai pubblico, mai sui social), ha la data vera (FR-FOTO-02) e resta in attesa finché l’amministratore non lo approva. Il consenso alle foto della famiglia vale come per le altre foto (FR-CON-01). **Motivazione:** oggi letterine e foto dei regali arrivano su WhatsApp e si perdono; l’approvazione protegge i bambini e la riservatezza delle famiglie.

**FR-LET-02 · Letterine del padrino** (fase 2; SOS-10, AMM-10, VOL-03). Il padrino di un’adozione attiva scrive dalla sua area un testo (al massimo 1.500 caratteri) o carica la foto di una lettera scritta a mano. Stati: in attesa → approvata o rimandata indietro (con motivo) → da consegnare → consegnata. La consegna la registra la referente o il volontario con la foto, anche dal bot. L’amministratore può scaricare tutte le letterine approvate in un PDF da stampare, una per pagina, con il nome del bambino e solo il nome del padrino.

**FR-LET-03 · Regole di tutela** (SOS-10, AMM-10). Nelle letterine non possono esserci: telefono, email, indirizzo, profili social o altri contatti diretti; promesse di denaro, regali o viaggi; richieste di foto; contenuti religiosi o politici insistiti; cognome e villaggio del bambino. Le regole sono mostrate al padrino prima dell’invio. Il gestionale segnala numeri di telefono, email e link, ma decide sempre l’amministratore. Letterine e regali non passano mai al nuovo padrino (FR-ADO-02). **Motivazione:** il contatto fra un adulto e un minore passa sempre dall’associazione.

**FR-LET-04 · Pacchi e regali spediti** (fase 2; SOS-10). Il padrino dichiara un pacco spedito a Silvia (data, contenuto in breve). Il gestionale non registra il valore economico dei regali e non lo considera una donazione. Alla consegna la referente o il volontario carica la foto; il pacco risulta “Consegnato”.

### Bot social

Il bot social resta un sistema separato, proprietario dei contenuti social; il gestionale è proprietario dei dati e detta le regole. I due sistemi si parlano solo tramite API, con un token del bot (capitolo 11.5). Le modifiche richieste al codice del bot sono parte della fase 1.

**FR-BOT-01 · Tipi di contenuto** (VOL-04). Dopo il caricamento il bot chiede prima il tipo e poi la categoria: 🆘 **Richiesta di aiuto** (richiesta personale in bozza, oppure rimando a una voce fissa), ✅ **Aiuto consegnato** (prove di rendicontazione, aggiornamento della scheda, oppure **Letterina o regalo**: letterina del bambino, disegno, regalo consegnato; FR-LET-01), 📣 **Solo social** (nessun effetto sul gestionale; solo le categorie generiche: vari, volontariato digitale, grazie ai volontari).

**FR-BOT-02 · Riconoscimento dei volontari** (VOL-04). Ogni volontario collega il proprio account Telegram al profilo nel gestionale con un codice usa e getta valido 10 minuti (“Collega Telegram” nel profilo, `/collega` nel bot). A ogni azione il bot invia al gestionale l’identificativo Telegram e riceve i permessi; mostra solo le opzioni consentite. Un account non collegato o disattivato non può fare nulla. Sostituisce la chat autorizzata unica di oggi.

**FR-BOT-03 · Categorie dal gestionale** (VOL-04). Il bot legge dal gestionale la lista delle categorie e il loro prezzo ogni volta che il volontario sceglie una categoria: una categoria aggiunta dall’amministratore compare subito. Restano nel bot le regole per i testi, le parole chiave dei commenti e i link, che sono contenuti social.

**FR-BOT-04 · Foto, testi e ordine** (VOL-02, VOL-04). Le risposte date al bot valgono per tutto l’invio. Il volontario carica tutte le foto; un testo della referente resta legato a una foto se arriva come didascalia o con “Rispondi” sulla foto. Poi il bot mostra un foglio provini, cioè un’unica immagine con le anteprime numerate delle foto (segnate quelle con un testo agganciato), e il volontario tocca le foto per i social nell’ordine della storia, con “Annulla ultima” per correggere; se non ne sceglie nessuna, il bot non pubblica nulla e le foto vanno solo al gestionale. L’AI del bot scrive carosello, Storie e un testo per la vetrina seguendo quell’ordine e i testi agganciati. Se l’invio contiene un testo per la scheda, il bot chiede “Contiene informazioni sulla salute?”: con “Sì” il testo va nel campo sanitario, visibile solo all’amministratore, e non esce sui social; senza il consenso della famiglia alle informazioni sulla salute il testo non viene registrato (FR-CON-01). Al gestionale arrivano tutte le foto originali, con livello di visibilità, testi e ordine.

**FR-BOT-05 · Aggancio al beneficiario** (AMM-01, VOL-01, VOL-02). Il bot propone il nome del bambino (o del genitore, per una famiglia) letto dal messaggio della referente e chiede al gestionale i candidati, filtrati secondo il tipo di invio: per ✅ Aiuto consegnato solo i bambini o le famiglie con un intervento pagato e prove mancanti; per 🆘 Richiesta di aiuto solo i bambini senza sostenitore e senza una richiesta aperta; per un aggiornamento, una letterina o un regalo solo i bambini con un’adozione attiva. Se resta un solo candidato il bot chiede solo la conferma; altrimenti li mostra con codice, età, villaggio e foto profilo e il volontario tocca quello giusto. “Cerca fra tutti” allarga la ricerca; “Nessuno: è nuovo” non crea la scheda: il bot spiega che la crea l’amministratore, perché servono famiglia, data di nascita, villaggio e modulo di consenso, e che poi le foto vanno rimandate. Se nel messaggio c’è un codice, il bot chiede solo la conferma. Nessun abbinamento avviene senza la conferma di una persona. Il gestionale dà al bot solo i dati che un volontario può già vedere. **Motivazione:** molti bambini hanno lo stesso nome; cercare solo fra quelli che hanno senso in quel momento riduce errori e tocchi.

**FR-BOT-06 · Consegna al gestionale ed errori** (VOL-04). Prima di pubblicare il bot chiede al gestionale il consenso (FR-CON-01). Dopo la pubblicazione consegna il pacchetto; se il gestionale non risponde lo mette in coda, ritenta ogni 10 minuti e avvisa il volontario quando è arrivato. Un invio rifiutato viene spiegato al volontario e segnalato all’amministratore; un invio ripetuto non crea doppioni.

**FR-BOT-07 · Dati personali e ringraziamenti** (FR-COM-02, FR-RING-01; dopo la consegna, prima dell’apertura: M7). Il bot non raccoglie più dati personali dei sostenitori (nome, provincia, email del padrino) e non invia più ringraziamenti: li manda il gestionale. Il nome del padrino per un post arriva dal gestionale, solo con il suo consenso (fase 2, FR-COM-02). I dati già presenti nel bot entrano nel gestionale come indizi per l’abbinamento (FR-STO-01) e poi vengono cancellati dal bot.

**FR-BOT-08 · Report e riepilogo mensile** (fase 2, cap. 17.2). I report `/report-mese` e `/report-anno` restano nel bot come report dell’attività social. Il riepilogo mensile pubblicato su Instagram prende i numeri dal gestionale (interventi realizzati e rendicontati nel mese, per categoria).

### Recupero dei dati esistenti

**FR-STO-01 · Importazione iniziale e censimento progressivo** (AMM-09; fase 1). Prima dell’avvio si importano da VERIF!CO le anagrafiche e i movimenti **dal 2025** (il 2024 usa un piano dei conti diverso). È padrino storico chi ha almeno un versamento di 180 € o multipli nel conto delle adozioni scolastiche: le adozioni non si pagano a rate, e gli importi minori sono altre donazioni; un multiplo (es. 360 €) indica forse più bambini, da confermare. I padrini entrano con anagrafica e storico delle donazioni, come “padrini storici” senza account; gli IBAN si imparano dai bonifici successivi, perché VERIF!CO non li conserva. I nomi brevi nel campo Note delle anagrafiche (oggi 248) e quelli nelle storie del bot diventano indizi, non bambini. (SOS-07 AC-07 per ciò che vede il padrino storico non abbinato.) I bambini entrano poco alla volta, dalle foto di ogni giorno e dagli elenchi per villaggio compilati dalla referente; l’amministratore abbina padrini e bambini con la conferma della referente, usando le liste “padrini senza bambino” e “bambini senza padrino”. Finché l’abbinamento non è confermato, l’adozione resta “storica, bambino da identificare” e il padrino non riceve foto. L’avvio è graduale: si parte con un primo gruppo di famiglie, un villaggio o 30–50 famiglie, con i moduli di consenso già raccolti. Durante il passaggio il gruppo WhatsApp dei sostenitori resta attivo.

### Fase 2

**FR-SOC-01 · Quota associativa** (SOC-01). La quota associativa si paga come una donazione (carta o bonifico con quietanza) ma è registrata come quota associativa, non come erogazione liberale: non compare nel riepilogo per la detrazione e nel file per VERIF!CO ha la sua causale. Avviso prima della scadenza e promemoria nei tre mesi successivi. Il trattamento contabile va verificato con il commercialista (Allegato F).

**FR-STO-02/03 · Inviti ai padrini storici e ritorno verso VERIF!CO.** Inviti personali monouso via email o WhatsApp ai padrini storici per registrarsi, collegarsi al proprio storico (FR-REG-03) e completare dati e consensi; ritorno delle anagrafiche complete verso VERIF!CO.

**FR-DASH-03 · Avanzamento e impatto in vetrina** (fase 2; intervista 5, cap. 6.2). L’amministratore sceglie quali obiettivi annuali (FR-DASH-02) mostrare in vetrina, con una barra di avanzamento (es. “Opere della casa famiglia: 12.000 € su 20.000 €”). La vetrina mostra anche contatori di impatto dell’anno, calcolati dagli interventi rendicontati: famiglie aiutate, bambini a scuola, consegne per tipo. Solo totali, nessun dato personale. **Motivazione:** chi dona vuole vedere a che punto è un progetto e quanto ha fatto l’associazione nell’anno.

**FR-INF-01 · Notizie e newsletter nella vetrina** (fase 1). La vetrina ha una sezione “Notizie”, visibile a tutti dall’ospite in poi: avvisi brevi pubblicati dall’amministratore (titolo, testo, una foto pubblica, data di fine; per esempio una campagna di Natale, un evento, il 5×1000) e i collegamenti alle ultime newsletter e ai contenuti pubblicati sul sito dell’associazione (informative, volantini). La foto è generale (viaggio, villaggio, scuola, casa famiglia): chi la carica conferma che non ci sono minori riconoscibili senza consenso (FR-CON-01). La newsletter continua a essere creata e inviata da VERIF!CO: il gestionale mostra solo il collegamento. Nell’area riservata il sostenitore ritrova le stesse notizie insieme ai propri contenuti. **Motivazione:** chi arriva dal link della referente scopre anche la vita dell’associazione, non solo le richieste; il gestionale non duplica il sistema di pubblicazione del sito.

# 6. Requisiti non funzionali

## 6.1 Requisiti con soglia

Ogni requisito ha una soglia misurabile, la condizione in cui vale, il modo in cui si verifica e le storie a cui si collega. Le soglie partono dai numeri del capitolo 3.1: circa 1.000 donatori e circa 760 anagrafiche con email (71% di 1.067), con il picco dopo l’invio della newsletter: circa 50 persone nei primi 10 minuti, considerate per prudenza nello stesso minuto (cap. 8.1). I requisiti trasversali della traccia sono NFR-06, NFR-12, NFR-13b, NFR-14 e NFR-15.

| ID | Famiglia | Requisito | Soglia e condizione | Come si verifica | Storie |
| --- | --- | --- | --- | --- | --- |
| NFR-01 | Prestazioni | Velocità della vetrina e dell’area sostenitore | Meno di 2 s per il 95% delle pagine, con 50 utenti nello stesso minuto | Test di carico | SOS-03, SOS-07 |
| NFR-02 | Prestazioni | Importazione dell’estratto conto | Un mese di movimenti (fino a 300 righe) importato in meno di 30 s | Test con un file di prova | AMM-04 |
| NFR-03 | Disponibilità | Disponibilità del servizio | 99% al mese (al massimo circa 7 ore di fermo); manutenzione di notte, annunciata | Monitoraggio esterno con avviso via email all’amministratore e allo sviluppatore | Tutte |
| NFR-04 | Disponibilità | Backup e ripristino | Database e file ogni notte (copia incrementale dei file), copie conservate 30 giorni, una copia fuori dal server. Al massimo un giorno di dati perso; ripristino entro 4 ore | Prova di ripristino completa prima del collaudo, poi una volta l’anno | Tutte |
| NFR-05 | Scalabilità | Crescita di sostenitori, bambini e foto | Il sistema regge il triplo dei numeri attuali (3.000 sostenitori, 4.000 bambini, 50.000 foto) senza cambiare architettura; le foto sono ridotte e hanno una miniatura | Test con dati generati | AMM-02, VOL-01, VOL-02 |
| NFR-06 | Sicurezza | Tutto il traffico su HTTPS (trasversale) | Nessuna pagina né API raggiungibile in chiaro: http rediretto su https; certificato rinnovato in automatico | Test SSL Labs con voto A | Tutte |
| NFR-07 | Sicurezza | Controllo di ruoli e proprietà nel backend | Ogni endpoint controlla ruolo e proprietà del dato, anche per le richieste del bot; ogni endpoint protetto ha un test che verifica l’accesso negato | Test automatici nel CI | Tutte, FR-VIS-01, FR-RUO-01 |
| NFR-08 | Conformità | GDPR e dati di minori | Foto dei minori mai pubbliche: servite con link firmati che scadono dopo 10 minuti; dati sensibili solo all’amministratore, con registro degli accessi (chi, quando, cosa); dati su server nell’Unione europea | Revisione del codice e test | AMM-02, VOL-02, SOS-07, FR-CON-01, FR-RUO-02 |
| NFR-09 | Conformità | Conservazione dei dati | Donazioni e dati fiscali: 10 anni. Storico e foto dei bambini usciti dal programma: 10 anni, poi anonimizzati. Famiglia: quando nessun figlio è più nel programma e sono passati 10 anni sia dall’uscita dell’ultimo sia dall’ultimo aiuto alla famiglia, senza richieste in corso, si cancellano genitore o tutore, villaggio e modulo di consenso; restano codice, distretto e aiuti. Email degli ospiti mai registrati: cancellata dopo 6 mesi. Log tecnici: 12 mesi | Procedura automatica di pulizia, con test | SOS-09, AMM-02, FR-REG-05 |
| NFR-10 | Usabilità | Accessibilità per i sostenitori meno pratici | Pagine dei sostenitori conformi a WCAG 2.1 livello AA, testo di almeno 16 px; dal carrello al pagamento al massimo 4 passaggi | Controllo automatico dell’accessibilità; durante il collaudo 3 sostenitori sopra i 60 anni, scelti con l’associazione, completano da soli una donazione di prova | SOS-01, SOS-03, SOS-04 |
| NFR-11 | Ambientale | Rete lenta | Prima pagina caricata in meno di 3 s su un telefono con rete 3G simulata (1,6 Mbit/s); vale anche per il futuro accesso dall’Uganda | Test con rete simulata | SOS-03, SOS-07 |
| NFR-12 | Supporto | Documentazione delle API (trasversale) | Tutti gli endpoint documentati in OpenAPI, generata dal codice; collezione Postman per le chiamate principali | Controllo automatico nel CI | Tutte |
| NFR-13 | Interazione | Lingua: solo italiano in questa versione; testi in file di traduzione separati per aggiungere l’inglese con l’accesso dall’Uganda | Nessun testo dell’interfaccia scritto nel codice | Revisione del codice | Tutte |
| NFR-13b | Interazione | Errori in formato uniforme (trasversale) | Tutti gli errori con lo stesso formato (codice, messaggio, campi non validi), secondo lo standard RFC 9457 (Problem Details) | Test sugli endpoint | Tutte |
| NFR-14 | Interazione | Elenchi paginati (trasversale) | Tutti gli elenchi paginati: 20 righe se non indicato, al massimo 100 | Test sugli endpoint | AMM-07, VOL-03, SOS-08 |
| NFR-15 | Supporto | Ambienti Development e Production senza segreti nel codice (trasversale) | Ambienti separati, con dati di prova in Development; segreti solo in variabili d’ambiente, con il file `.env.example`; scansione dei segreti a ogni push (GitHub Actions) | Scansione automatica nel CI | Tutte |
| NFR-16 | Supporto | Passaggio di consegne: il sistema può essere affidato a un altro sviluppatore | Seguendo solo il README, un nuovo sviluppatore avvia il progetto in locale ed esegue i test in mezza giornata; tutti gli account di servizio (hosting, dominio, email, pagamenti, repository) sono intestati all’associazione | Prova con uno sviluppatore esterno; verifica degli intestatari degli account | Tutte |
| NFR-17 | Affidabilità | Affidabilità dei dati economici: un numero mostrato è sempre verificabile, altrimenti compare un’anomalia | Differenza zero fra donazioni confermate del mese, imputazioni e totali dei file per VERIF!CO; nessuna donazione cancellata (solo annullata con motivo); ogni modifica di un dato economico registrata con chi e quando | Test automatici di quadratura su dati di prova; collaudo su un mese di dati reali anonimizzati confrontato con VERIF!CO | AMM-04, AMM-05, AMM-06, AMM-07 |
| NFR-18 | Prestazioni | Tempestività: le donazioni sono visibili all’associazione appena dichiarate, senza aspettare l’estratto conto | Donazione con carta nella vista d’insieme entro 1 minuto dalla conferma del fornitore; donazione con bonifico visibile come “dichiarata” subito dopo il caricamento della quietanza | Test end-to-end con il fornitore in modalità di prova | SOS-04, SOS-05, AMM-07 |
| NFR-19 | Usabilità | Caricamento di più foto insieme, anche dal telefono | Fino a 20 foto in una sola selezione, con avanzamento visibile; un file non riuscito si ricarica da solo, senza ripetere gli altri | Prova d’uso con un volontario reale | VOL-01, VOL-02 |
| NFR-20 | Interazione | Risposte del gestionale al bot | Meno di 1 s per il 95% delle richieste del bot (candidati, consenso, voci della checklist), perché il volontario aspetta nella chat | Test di carico sulle API del bot | VOL-01, VOL-02, VOL-04, FR-BOT-05 |

## 6.2 Requisiti impliciti

I requisiti impliciti sono ciò che un utente dà per scontato e quindi non dice. Sono stati raccolti con una sola domanda: “Cosa daresti per scontato che un’app di questo tipo faccia sempre, o non faccia mai?”

Interviste: quattro membri dell’associazione il 01/10/2026 (ruoli da indicare, Allegato F) e una sostenitrice il 04/10/2026, con due messaggi vocali.

| Chi avete intervistato | Cosa ha detto | Requisito che ne avete ricavato |
| --- | --- | --- |
| Intervista 1 – associazione | “Un buon gestionale deve essere sempre in grado di fornirti il dato che ti serve, rispetto al previsionale: un quadro aggiornato, e anche il trend.” | FR-DASH-02 (obiettivi per capitolo, andamento mese per mese e confronto con l’anno precedente); AMM-07 |
| Intervista 2 – associazione | “L’errore che proprio non vorrei mai vedere è che non sia attendibile: che si crei un bug logico o statistico.” | NFR-17; AMM-06 AC-05 (esportazione bloccata se i totali non tornano); AMM-07 AC-04 (anomalia al posto di un totale sbagliato) |
| Intervista 3 – associazione | “Raccogliere i dati necessari dai vari canali, usufruibili nel più breve tempo possibile. Esempio: una signora offre per il calendario solidale, ma noi non vediamo niente.” | NFR-18; FR-CAN-03 (importazione giornaliera del calendario solidale); FR-CAN-01; donazioni visibili come “dichiarate” prima dell’estratto conto (FR-DON-01) |
| Intervista 4 – associazione | “Filtrare le informazioni: anagrafiche donatori, anagrafica fornitori, entrate e uscite, storicità, report, scadenze.” | FR-REP-01 (filtri, esportazione in Excel, sezione Scadenze); FR-REP-02 (ricerca); storico mai cancellato (AMM-02, FR-DON-02); fornitori e uscite restano in VERIF!CO (cap. 1.4) |
| Intervista 5 – sostenitrice, 35 anni | “Hai comprato il buono galline, ed ecco le foto delle galline comprate con quei soldi.” “Quest’anno hai donato tot, e si aggiorna se uno fa altre donazioni.” “Contatori, tipo un grafico a cerchio: abbiamo raccolto tot sull’obiettivo di tot.” “Quante famiglie abbiamo aiutato quest’anno.” Apprezza gli esempi concreti di quanto costano un animale o un materasso | Conferma la rendicontazione delle voci fisse con le foto della consegna (FR-INT-08, SOS-07 AC-08) e le voci fisse con il prezzo (FR-CAT-01); totale dell’anno in corso nell’area riservata (SOS-08 AC-07); avanzamento degli obiettivi e contatori di impatto in vetrina, in fase 2 (FR-DASH-03) |

# 7. Assunzioni, vincoli e dipendenze

Le **assunzioni** sono ciò che diamo per vero senza poterlo garantire; i **vincoli** sono i limiti che non possiamo cambiare; le **dipendenze** sono le cose esterne senza cui il lavoro non può andare avanti.

## 7.1 Assunzioni

| ID | Assunzione | Cosa succede se è falsa |
| --- | --- | --- |
| ASS-01 | L’associazione ha circa 700 padrini, oltre 1.000 donatori e ~1.200 bambini adottati (cap. 3.1) | Il dimensionamento va rifatto |
| ASS-02 | L’estratto conto UniCredit contiene data, importo, causale completa e nome o IBAN dell’ordinante | Quasi tutti gli abbinamenti diventano manuali |
| ASS-03 | La referente continua a mandare foto e testi nel gruppo WhatsApp, e almeno un volontario li carica nel bot ogni giorno | Le prove arrivano in ritardo e la rendicontazione rallenta |
| ASS-04 | La maggior parte dei sostenitori ha un’email valida (oggi il 71% delle anagrafiche) | Chi non ha email non accede all’area riservata: resta padrino storico, contattato tramite la referente |
| ASS-05 | Il costo dichiarato di un intervento corrisponde alla spesa effettiva (FR-INT-04) | La rendicontazione economica va rivista |
| ASS-06 | La referente può compilare dal telefono gli elenchi dei bambini per villaggio e confermare gli abbinamenti con i padrini (AMM-09) | Il recupero delle adozioni storiche rallenta; restano più adozioni “da identificare” |
| ASS-07 | I volontari hanno un account Telegram personale da collegare al gestionale (FR-BOT-02) | Serve un’alternativa: il caricamento dalle schermate del gestionale |
| ASS-08 | In VERIF!CO ogni anagrafica ha un’email propria, uguale a quella usata nei pagamenti con carta (FR-VER-01) | Il tracciato Stripe collega il pagamento alla persona sbagliata o crea anagrafiche nuove: serve un controllo prima del caricamento |
| ASS-09 | Stripe resta l’unico fornitore per carta e Satispay, sia per il gestionale sia per il calendario solidale | Le quadrature dei versamenti vanno riprogettate |

## 7.2 Vincoli

| ID | Vincolo | Da dove viene |
| --- | --- | --- |
| VIN-01 | Budget limitato di un’ODV: costi nuovi di hosting e servizi entro 30 € al mese | Associazione |
| VIN-02 | Trattamento di dati di minori e dati fiscali | GDPR |
| VIN-03 | Formato di importazione imposto da VERIF!CO | VERIF!CO |
| VIN-04 | Sviluppatore singolo e tempi del corso ITS | Progetto didattico |
| VIN-05 | Requisiti trasversali della traccia (HTTPS, OpenAPI, Postman, Dev/Prod, deploy pubblico) | Traccia del progetto |
| VIN-06 | Il bot social resta un sistema separato, con il proprio database: parla con il gestionale solo tramite API | Scelta di progetto (FR-BOT) |
| VIN-07 | Hosting sul server Hostinger dell’associazione, lo stesso del bot e del calendario solidale, con un sottodominio di effataitalia.it | Associazione |

## 7.3 Dipendenze

| ID | Dipendenza | Serve entro | Chi se ne occupa |
| --- | --- | --- | --- |
| DIP-01 | Un estratto conto reale anonimizzato (nomi e IBAN sostituiti con dati inventati), anche di un solo mese | Inizio dello sviluppo dell’importazione | Andrea Pavan |
| DIP-02 | Tracciati di importazione di VERIF!CO | Disponibili dal 01/10/2026 (master e Stripe); manca quello delle anagrafiche (DIP-12) | Andrea Pavan |
| DIP-03 | Token del bot dedicato al collegamento con il gestionale, diverso da quello attuale | Prima del collaudo della fase 1 | Andrea Pavan |
| DIP-04 | Account Anthropic intestato all’associazione, con chiavi separate per Development e Production | Inizio dello sviluppo delle modifiche al bot | Presidente / Andrea Pavan |
| DIP-05 | Account Brevo (probabilmente già usato come relay SMTP da VERIF!CO, da verificare, Allegato F): chiave dedicata per le email del gestionale; verificare i limiti del piano | Prima del collaudo | Andrea Pavan |
| DIP-06 | Sottodominio di effataitalia.it per il gestionale (es. gestionale.effataitalia.it) sul server Hostinger | Primo deploy | Andrea Pavan |
| DIP-07 | Consenso dell’associazione a usare dati e foto reali nel collaudo | Prima della prova interna a porta chiusa (FR-REG-07, cap. 16): dato il 31/12/2026 per i soli amministratori; per i volontari di fiducia serve il suo sì prima degli inviti. Il collaudo per la consegna usa dati di fantasia | Presidente |
| DIP-08 | Modifiche al bot social per il collegamento con il gestionale (FR-BOT-01…06 entro M4; FR-BOT-07 prima dell’apertura; FR-BOT-08 in fase 2) | Prima del collaudo della fase 1 | Andrea Pavan |
| DIP-09 | API di Meta (Facebook, Instagram) per la pubblicazione | Già in uso nel bot: nessuna azione per il gestionale | Andrea Pavan |
| DIP-10 | API di Anthropic (Claude) per i testi social | Già in uso nel bot | Andrea Pavan |
| DIP-11 | Google Perspective e OpenAI Moderation (solo nel bot, per i commenti) | Nessuna azione per il gestionale | — |
| DIP-12 | Risposta dell’assistenza VERIF!CO: tracciato per importare le anagrafiche da file; esportazione in blocco dei PDF delle ricevute; API disponibili | Tracciato anagrafiche: inizio dell’extra finale (cap. 17.2); PDF e API: prima della fase 2 | Andrea Pavan |
| DIP-13 | Account del fornitore di pagamenti (Stripe) intestato all’associazione, con modalità di prova per il collaudo | Inizio di M3 (pagamenti) | Presidente / Andrea Pavan |
| DIP-14 | Modulo di consenso della famiglia in italiano e inglese, con una casella per ogni scopo (bozza nell’Allegato I), confrontato con la referente e verificato dal referente privacy dell’associazione | Prima dell’apertura (M7), per ogni famiglia che rientra. La prova interna usa moduli segnati “DI PROVA” (cap. 16) e il collaudo moduli finti | Presidente / referente in Uganda |
| DIP-15 | Progetti di VERIF!CO corrispondenti ai quattro conti (Adozioni scolastiche, Casa struttura, Aiuto famiglie in difficoltà, Cure ospedaliere), progetto e conto della gestione della casa famiglia e della Cassa sostegno, e conferma dell’assistenza che il progetto porti il movimento sul conto giusto (FR-INT-02) | Prima del collaudo della fase 1 | Amministratore |
| DIP-16 | Esportazione da VERIF!CO delle anagrafiche dei padrini e delle donazioni, per l’importazione iniziale (AMM-09) | Prima dell’apertura (M7) | Amministratore |
| DIP-17 | Elenchi dei bambini del primo villaggio compilati dalla referente, con i moduli di consenso delle famiglie | Prima dell’apertura (M7): il collaudo usa dati di fantasia | Referente in Uganda |
| DIP-18 | Accesso del gestionale alle donazioni del calendario solidale tramite token (modifica al sito del calendario) | Fase 2 (import automatico, FR-CAN-03); in fase 1 basta l’esportazione CSV del calendario | Andrea Pavan |
| DIP-19 | Conto finanziario STRIPE in VERIF!CO, per registrare i pagamenti con carta alla data del pagamento e i versamenti come giroconto (FR-VER-02) | Prima del caricamento delle donazioni Stripe del 2026 | Amministratore |
| DIP-20 | Parere del commercialista sulle donazioni del calendario (erogazione liberale o raccolta fondi) e sullo schema di registrazione di Stripe | Prima del caricamento delle donazioni Stripe del 2026 | Amministratore |

# Seconda parte · Il come

Come viene costruito il Gestionale Effatà: carico, tecnologie, architettura, API, dati, sicurezza, qualità, costi e rilascio.


# 8. Stima del carico

Tutti i numeri discendono dal capitolo 3.1: circa 1.000 donatori, circa 760 anagrafiche con email (71% di 1.067; iscritti alla newsletter da verificare), 2 amministratori, circa 12 volontari; i sostenitori entrano 1–2 volte al mese, soprattutto la sera e dopo la newsletter.

## 8.1 Utenti concorrenti

| Situazione | Utenti concorrenti | Da dove viene il numero |
| --- | --- | --- |
| Sera normale | 5–10 | Circa 1.000 donatori × 1–2 accessi al mese ≈ 70 visite al giorno, concentrate fra le 19 e le 23; più 1–2 amministratori e 1–3 volontari |
| Prima ora dopo la newsletter (picco) | 50 nello stesso minuto | 760 destinatari; apre circa il 40% (300 persone), metà nella prima ora, un terzo di queste nei primi 10 minuti (50), considerate per prudenza tutte nello stesso minuto |
| Gennaio–febbraio (riepilogo annuale, chiusura dell’anno) e campagna di Natale | Come il picco, per più giorni | Stesse persone, motivo diverso; in più l’amministratore lavora alla chiusura annuale |
| Margine di progetto | 100 | Il doppio del picco: è il carico con cui si prova NFR-01 |

## 8.2 Profilo di carico

| Operazione | Frequente? | Pesante? | Critica? | Note |
| --- | --- | --- | --- | --- |
| Vetrina e area sostenitore | Sì, nel picco | No | Sì | Soglia NFR-01; letture paginate (NFR-14) |
| Visualizzazione foto | Sì | Media | Sì, per la privacy | Miniature e link firmati a scadenza (NFR-08) |
| Invii dal bot (circa 20 foto la sera, ridotte e con miniatura) | Ogni giorno | Sì | Media | Elaborazione in background: il bot riceve subito la conferma (NFR-20) |
| Conferme di pagamento da Stripe | A ogni donazione | No | Sì | Registrate una sola volta anche se arrivano due volte (NFR-18) |
| Importazione dell’estratto conto | Una volta al mese | Media | Sì | Fino a 300 righe in meno di 30 s (NFR-02, NFR-17) |
| File per VERIF!CO | Una volta al mese | No | Sì | Bloccati se i totali non tornano (NFR-17) |
| Caricamento del file del calendario solidale | Una volta al mese (ogni notte con l’import automatico della fase 2) | No | Media | Elaborato in background |
| Riepilogo annuale in PDF (fase 2) | Gennaio–febbraio | Media | No | Generato in background e conservato |
| Vista d’insieme dell’amministratore | Ogni giorno | Media | No | Totali calcolati con query aggregate (cap. 12.5) |

Le operazioni pesanti (foto e PDF) girano in background, così chi carica non aspetta e le pagine dei sostenitori non rallentano nel picco.

## 8.3 Stima dello storage

| Voce | Calcolo | Ogni anno | In 5 anni |
| --- | --- | --- | --- |
| Foto | 20 al giorno × circa 0,5 MB dopo la riduzione (lato lungo 2.000 px), più la miniatura | circa 4 GB | circa 20 GB |
| Documenti | Quietanze, moduli di consenso, riepiloghi PDF | circa 0,5 GB | circa 2,5 GB |
| Database | Anagrafiche, donazioni, interventi, registri | meno di 1 GB | circa 3 GB |
| **Totale** | | **circa 5 GB** | **circa 25 GB** |

Il server dell’associazione (VPS Hostinger KVM 1: 1 CPU, 4 GB di RAM, 50 GB di disco) ha oggi 31 GB liberi e la memoria usata al 47% da bot e calendario. Basta per la fase 1 e i primi anni; si passa al piano superiore (KVM 2) quando disco o memoria superano stabilmente l’80%. I backup esterni (NFR-04) occupano circa lo stesso spazio, fuori dal server.

# 9. Scelte tecnologiche

Una scelta per riga, con l’alternativa scartata e il criterio: competenze, costi (VIN-01), requisiti non funzionali, ecosistema.

| Area | Scelta | Alternativa considerata | Perché avete scelto così |
| --- | --- | --- | --- |
| Backend | Node.js + NestJS, in TypeScript | Express | Livelli e dependency injection già integrati (cap. 14.2); stesso linguaggio del frontend, con definizioni dei dati condivisibili |
| Accesso ai dati | Prisma | TypeORM; Knex | Migrazioni generate dallo schema e tipi TypeScript ricavati in automatico; meno codice ripetitivo |
| Frontend | Ionic + React, pubblicato come PWA | Ionic + Angular; React Native; Flutter | Un solo codice per PC e telefono (i sostenitori usano soprattutto il telefono); React è oggetto del corso parallelo; la PWA evita costi e vincoli degli store. Capacitor resta possibile per un’app sugli store in futuro |
| Database | PostgreSQL 16, uguale in sviluppo, test e produzione (con Docker) | MySQL; SQLite nei test | Transazioni e vincoli robusti; un indice unico parziale impedisce due adozioni attive per lo stesso bambino (FR-ADO-01); test sullo stesso database della produzione, senza differenze nascoste |
| Provider cloud | VPS Hostinger dell’associazione (KVM 1) | Railway (PaaS) | Già pagato, ci girano il bot e il calendario solidale; Railway costa a consumo e aggiunge un account da gestire |
| Servizi cloud | Docker Compose sulla VPS (frontend, API, worker, database); Nginx già presente sul server come reverse proxy, con certificati Let’s Encrypt gestiti da Certbot | Database gestito; PaaS; Traefik, rinviato a dopo M1 (migrazione dei siti esistenti) | Nessun costo aggiuntivo (VIN-01); stesso schema e stesso proxy già usati per il bot, senza consumare altra memoria |
| Regione | Francia, Parigi (data center Hostinger nell’Unione europea) | Data center Hostinger fuori dall’UE (Stati Uniti, Asia) | I dati restano nell’UE (NFR-08, GDPR) |
| Storage media | Disco della VPS, foto servite con link firmati a scadenza; copia notturna cifrata su uno storage esterno nell’UE (es. Backblaze B2, regione europea) | Solo disco locale; foto su un servizio S3 | La copia fuori dal server è richiesta da NFR-04; costa pochi centesimi al mese per 25 GB |
| Elaborazione immagini | sharp | ImageMagick | Veloce, già usata nel bot |
| Servizio esterno: provider AI e modello | Anthropic Claude, solo nel bot: Claude Sonnet 5.5 per i testi social (oggi Sonnet 4.6, aggiornato con le modifiche al bot); Claude Haiku 4.5 per leggere il nome del beneficiario e proporre la voce della checklist. Nel gestionale nessuna chiamata AI in fase 1 | OpenAI; Google Gemini | Un solo fornitore, già usato; Haiku è rapido ed economico per le risposte brevi che il volontario aspetta in chat (NFR-20). La proposta di imputazione con l’AI è in fase 2 |
| Servizio esterno: email | Brevo | Gmail SMTP; SendGrid | Probabilmente già usato da VERIF!CO (da verificare); azienda europea; piano gratuito sufficiente per conferme e avvisi (DIP-05) |
| Servizio esterno: pagamenti | Stripe (carta, Apple Pay, Google Pay, Satispay) | PayPal (fase 2) | Modalità di prova per il collaudo; tracciato di importazione già previsto da VERIF!CO; stesso account del calendario solidale; i dati della carta restano al fornitore |
| Libreria bot Telegram | node-telegram-bot-api, nel bot | Telegraf; grammY | Già in uso nel bot; il gestionale non parla con Telegram, solo con le API del bot (VIN-06) |
| Generazione PDF | pdfmake | Puppeteer | Leggera, senza un browser sul server: con 4 GB di RAM condivisi conta |
| Autenticazione | Token di accesso brevi (15 minuti) e token di rinnovo in un cookie protetto (httpOnly); password con Argon2id; codice a tempo (TOTP) per amministratori e volontari; link magico per gli ospiti | Auth0; Keycloak | Nessun servizio esterno né costo; copre FR-SEC-01 e FR-REG-05 |
| Monitoraggio | UptimeRobot (piano gratuito) | Monitoraggio integrato di hPanel | Avviso via email se il servizio non risponde (NFR-03) |
| Coda dei lavori in background | pg-boss, dentro PostgreSQL | Redis con BullMQ | Nessun servizio in più da far girare su un server da 4 GB; i lavori sopravvivono a un riavvio |
| Integrazione continua | GitHub Actions: test, scansione dei segreti, generazione della specifica OpenAPI | GitLab CI; test lanciati solo a mano | NFR-07, NFR-12, NFR-15 |
| Internazionalizzazione | File di traduzione separati | Testi scritti nel codice | Deciso il 23/09: aggiungere l’inglese senza riscrivere l’interfaccia (NFR-13) |

# 10. Architettura

Il Gestionale Effatà è un sistema web con un’unica applicazione per tutti i ruoli, un backend a livelli e un database relazionale. Il bot social e il calendario solidale restano sistemi separati, che dialogano con il gestionale solo tramite API.

## 10.1 Diagramma dei componenti

```mermaid
flowchart LR
  subgraph Utenti
    S[Ospiti e sostenitori<br/>telefono o PC]
    A[Amministratori e volontari<br/>PC o telefono]
    V[Volontari su Telegram]
  end

  subgraph VPS["VPS Hostinger – Parigi (Docker Compose)"]
    T[Nginx<br/>HTTPS e smistamento]
    F[App web PWA<br/>Ionic + React]
    API[API<br/>NestJS]
    W[Worker<br/>foto, PDF, email, import]
    DB[(PostgreSQL<br/>dati e coda dei lavori)]
    FS[(Volume dei file<br/>foto e documenti)]
    BOT[Bot social<br/>sistema separato]
    CAL[Calendario solidale<br/>sistema separato]
  end

  subgraph Esterni["Servizi esterni"]
    STR[Stripe]
    BRE[Brevo]
    B2[Backblaze B2<br/>copia notturna]
    UP[UptimeRobot]
    META[Meta e Claude<br/>usati dal bot]
  end

  S --> T
  A --> T
  T --> F
  T --> API
  V --> BOT
  BOT -- API REST + token --> API
  W -- import giornaliero con token --> CAL
  API --> DB
  W --> DB
  API --> FS
  W --> FS
  API -- pagamento --> STR
  STR -- conferma firmata --> API
  W --> BRE
  W -- controllo conferme --> STR
  FS --> B2
  DB --> B2
  UP --> T
  BOT --> META
```

| Componente | Cosa fa |
| --- | --- |
| App web (PWA) | Un’unica applicazione Ionic + React per tutti i ruoli: vetrina, carrello e area riservata per ospiti e sostenitori; “Cose da fare” per i volontari; pannello per l’amministratore, con tabelle e filtri pensati per il PC. Le sezioni compaiono secondo il ruolo, ma i permessi li controlla sempre l’API (NFR-07) |
| Nginx | Il reverse proxy già presente sul server: certificati HTTPS con Certbot e smistamento per sottodominio (gestionale.effataitalia.it al gestionale, bot.effataitalia.it al bot). Traefik è rinviato a dopo M1 |
| API | Il backend NestJS: tutta la logica, i controlli dei permessi e le API per l’app, per il bot (cap. 11.5) e per le conferme di Stripe |
| Worker | Lo stesso codice dell’API in un processo separato: riduce le foto e crea le miniature, genera i PDF, invia le email, elabora il file del calendario solidale (in fase 2 lo importa ogni notte), ed esegue i lavori pianificati: controllo delle conferme Stripe mancanti ogni 15 minuti, promemoria e scadenze di FR-IMP-01 (ospite, bonifico, credito solidale, presa in carico, email riassuntiva), viste materializzate, backup notturno, pulizia di NFR-09, controllo di disco e memoria. Il lavoro pesante non rallenta le pagine nel picco (NFR-01) |
| PostgreSQL | I dati e la coda dei lavori in background (pg-boss) |
| Volume dei file | Foto e documenti, serviti solo dall’API con link firmati a scadenza (NFR-08) |
| Bot social e calendario solidale | Sistemi separati sullo stesso server, ognuno con il proprio database; parlano con il gestionale solo tramite API autenticate (VIN-06) |
| Servizi esterni | Stripe (pagamenti e conferme), Brevo (email), Backblaze B2 (copia notturna cifrata di database e file), UptimeRobot (controllo della disponibilità) |

UniCredit e VERIF!CO non sono collegati al sistema: l’amministratore carica l’estratto conto e scarica i file per VERIF!CO a mano (AMM-04, AMM-06).

**Fonte unica di verità.** Il gestionale è proprietario dei dati (beneficiari, sostenitori, donazioni, consensi, prove di rendicontazione); il bot è proprietario dei contenuti social (bozze, testi generati, pubblicazioni, moderazione dei commenti, promozioni). I due sistemi non condividono database né cartelle; il bot non conserva dati di bambini e sostenitori, ma solo i codici che il gestionale gli restituisce.

## 10.2 I livelli

| Livello | Cosa fa nel Gestionale Effatà | Esempio concreto |
| --- | --- | --- |
| Presentazione (API REST, conferme di Stripe, API per il bot) | Riceve le richieste, verifica identità e formato dei dati, risponde con codici ed errori uniformi (NFR-13b); non contiene regole | `POST /api/v1/bot/invii` controlla il token del bot e i campi obbligatori, poi passa l’invio al livello applicativo |
| Applicazione | Esegue i casi d’uso e applica le regole del capitolo 5.6, dentro una transazione | “Conferma donazione”: se la richiesta è ancora aperta passa a “Sostenuto ✓”, altrimenti nasce un credito solidale (FR-CAR-01/02); poi parte l’evento “donazione confermata” |
| Accesso ai dati | Legge e scrive nel database, senza regole di business | Il repository delle donazioni, scritto con Prisma |
| Infrastruttura | Parla con i servizi esterni attraverso adattatori | Gli adattatori per Stripe, Brevo, il volume dei file, i PDF e l’orologio di sistema |

Il caricamento dei dati non dipende dal bot: “carica foto”, “crea scheda beneficiario”, “registra prova” stanno nel livello applicativo e sono esposte dalle API. Il bot è uno dei canali che le usano, come l’app web; domani un’app per la referente in Uganda userà le stesse API senza riscrivere la logica.

Il codice è diviso in moduli per area, gli stessi del capitolo 5.6: accessi e ruoli; sostenitori; beneficiari e consensi; vetrina e carrello; donazioni e pagamenti; interventi e prove; contabilità e VERIF!CO; integrazioni (bot e calendario); vista d’insieme e report; impostazioni; notifiche.

## 10.3 Le dipendenze fra i livelli

- **Una sola direzione.** Presentazione → applicazione → interfacce. Il livello applicativo definisce le interfacce di ciò che gli serve (“gateway dei pagamenti”, “invio email”, “archivio file”, “repository delle donazioni”); accesso ai dati e infrastruttura le implementano. Il servizio che conferma una donazione conosce l’interfaccia del gateway dei pagamenti, non Stripe; il servizio che salva una foto conosce l’interfaccia dell’archivio, non il disco. La dependency injection di NestJS collega le implementazioni all’avvio (cap. 14.2).
- **Pochi legami fra i moduli.** I moduli si chiamano solo attraverso i propri servizi pubblici, mai leggendo le tabelle degli altri, e per le reazioni usano eventi: “donazione confermata” fa partire l’email e aggiorna la richiesta senza che il modulo delle donazioni conosca quello delle notifiche.
- **Pochi legami con l’esterno.** Il bot dipende solo dal contratto delle API (cap. 11.5): se cambia il codice del bot, il gestionale non cambia, e viceversa. Cambiare fornitore di email o di pagamenti significa scrivere un nuovo adattatore, senza toccare le regole.
- **Testabilità.** Nei test unitari le interfacce si sostituiscono con versioni finte: si prova “il secondo pagamento diventa credito solidale” senza Stripe e senza internet, e “il credito scade dopo un mese” spostando l’orologio finto. I test di integrazione usano un PostgreSQL vero avviato con Docker (cap. 9); i test end-to-end usano Stripe in modalità di prova (NFR-18). I controlli dei permessi hanno un test per ogni endpoint (NFR-07).

# 11. Le API

Le API seguono lo stile REST, rispondono in JSON su HTTPS e hanno un prefisso con la versione: `/api/v1`. I nomi delle risorse sono in italiano, al plurale, come quelli del dominio e del contratto con il bot. Tutte le route, salvo registrazione, accesso, accesso ospite, conferme di Stripe e controllo di salute, richiedono un token; ruolo e proprietà del dato si controllano nel backend (NFR-07).

## 11.1 Le risorse

| Risorsa / route | Verbi | Ruoli ammessi | Note |
| --- | --- | --- | --- |
| `/auth/…` (registrazione, accesso, rinnovo, uscita, password, ospite, link diretto, verifica in due passaggi) | POST | Tutti | Nessuna risposta rivela se un’email è registrata (FR-SEC-01). `GET /auth/apertura` dice solo se l’area è aperta a tutti (FR-REG-07) |
| `/me` e `/me/…` (profilo, preferenze, dati fiscali, donazioni, sostegni, crediti, carrello, preferiti) | GET, PATCH, POST, DELETE | Ogni utente, solo sui propri dati | DELETE su preferiti e righe del carrello; `POST /me/richiesta-cancellazione` per il diritto all’oblio (SOS-09) |
| `/sostenitori` | GET, POST, PATCH | Amministratore | Nessun DELETE: si archivia (`POST /sostenitori/{id}/archiviazione`), per la conservazione decennale dei dati fiscali (NFR-09) |
| `/famiglie` | GET, POST, PATCH | Solo Amministratore | Nessun DELETE. Il volontario trova i bambini di una famiglia cercando il codice FAM in `/bambini` |
| `/bambini` | GET, POST, PATCH | Amministratore; Volontario in lettura e, se abilitato ad aggiornare le schede, su scuola, classe e storia | Nessun DELETE: il bambino esce dal programma con data e motivo (AMM-02) |
| `/bambini/{codice}/contenuti` | GET, POST | Amministratore; Volontario abilitato; Sostenitore abbinato in lettura | Foto, pagelle e notizie, paginate |
| `/famiglie/{id}/contenuti` | GET, POST | Solo Amministratore | Foto della famiglia, per esempio la casa da costruire, paginate (FR-FOTO-01) |
| `/bambini/{codice}/dati-sanitari` | GET, POST, DELETE | Solo Amministratore | Serve il consenso alle informazioni sulla salute; ogni lettura è registrata (FR-RUO-02, NFR-08) |
| `/media/{id}` | GET, PATCH, DELETE | Chi può vedere il contenuto; PATCH (nascondi, data, dati della pagella) e DELETE solo Amministratore | Restituisce un link firmato che scade dopo 10 minuti (NFR-08) |
| `/media/{id}/approvazione` | POST | Solo Amministratore | Approva una letterina, un disegno o la foto di un regalo; fino ad allora il padrino non lo vede (FR-LET-01) |
| `/famiglie/{codice}/consenso` | GET, POST | Amministratore | Caricamento del modulo di consenso (FR-CON-01) |
| `/notizie` | GET, POST, PATCH, DELETE | Tutti in lettura, ospiti compresi; Amministratore in scrittura | Avvisi e collegamenti alle newsletter (FR-INF-01) |
| `/categorie` | GET, POST, PATCH | Tutti in lettura, ospiti compresi; Amministratore e Volontario abilitato in scrittura | Tipo, gruppo, costo di listino, capitolo e visibilità in vetrina (FR-CAT-01, FR-INT-04). Una categoria si nasconde (`in_vetrina`); si cancella solo se non è mai stata usata. Foto, frase e “In evidenza” (FR-CAT-02); la foto con `POST` e `DELETE /categorie/{id}/foto` |
| `/categorie/{id}/voci-checklist` | POST, PATCH, DELETE | Amministratore e Volontario abilitato | Le prove richieste per ogni tipo di intervento (FR-INT-03); una modifica vale solo per gli interventi nuovi |
| `/capitoli` | GET | Amministratore e Volontario abilitato | Elenco dei capitoli di imputazione (solo nome), per scegliere quello di una categoria (FR-INT-02, FR-CAT-01) |
| `/richieste`, `/voci-fisse` | GET, POST, PATCH, DELETE | Ospite, Simpatizzante e Sostenitore in lettura; Amministratore e Volontario abilitato in scrittura | DELETE solo sulle bozze; `POST /richieste/{id}/approvazione`. L’elenco di gestione si filtra anche per beneficiario (bambino o famiglia). `GET /richieste/{id}/percorso`, solo Amministratore: a che punto è (AMM-01 AC-07) |
| `/adozioni` | GET, POST | Amministratore | `POST /adozioni/{id}/chiusura`; `GET /adozioni/{id}/annualita` (anni pagati, in attesa, non rinnovati) |
| `/adozioni/{id}/letterine`, `/adozioni/{id}/pacchi` (fase 2) | GET, POST | Sostenitore titolare di un’adozione attiva; Amministratore in lettura | Il padrino scrive una letterina o dichiara un pacco spedito (FR-LET-02, FR-LET-04) |
| `/letterine/{id}`, `/pacchi/{id}` (fase 2) | PATCH, POST | PATCH il Sostenitore titolare, su una letterina rimandata indietro; il resto nelle note | `POST /letterine/{id}/approvazione` e `POST /letterine/{id}/rinvio`, con il motivo (solo Amministratore); `POST /letterine/{id}/consegna` e `POST /pacchi/{id}/consegna` (Amministratore, Volontario abilitato, anche dal bot) |
| `/checkout` | GET, POST | Simpatizzante e Sostenitore | GET dice quali metodi di pagamento sono attivi; POST crea il pagamento su Stripe (carta o Satispay) o l’impegno con bonifico |
| `/donazioni` | GET | Amministratore | `POST /donazioni/{id}/quietanza` e `POST /me/donazioni/{id}/annullamento` (Sostenitore titolare); `POST /donazioni/{id}/pagamento-ricevuto`, `POST /donazioni/{id}/conferma` e `POST /donazioni/{id}/annullamento` (Amministratore) |
| `/crediti` | GET | Amministratore | Il sostenitore usa il proprio credito da `/me/crediti/{id}/utilizzo` |
| `/interventi` | GET, PATCH | Amministratore; Volontario abilitato | `…/prove` per le prove di realizzazione, `…/presa-in-carico` |
| `/cose-da-fare` | GET | Volontario; Amministratore (tutte le voci e riassegnazione) | Solo le voci consentite dai permessi (VOL-03) |
| `/estratti-conto` | POST, GET, PATCH | Amministratore | Caricamento del file, righe importate, abbinamenti |
| `/esportazioni-verifico` | POST, GET | Amministratore | Genera e scarica i tre file; `POST /esportazioni-verifico/{mese}/caricato` |
| `/flusso` | GET | Solo Amministratore | I sette passi del lavoro: per ogni voce quante cose aspettano, a chi tocca e le prime da aprire (AMM-07 AC-07) |
| `/vista-insieme`, `/report`, `/scadenze` | GET | Amministratore; Volontario solo numeri operativi | Elenchi esportabili in Excel |
| `/impostazioni`, `/utenti` | GET, PATCH | Amministratore | Ogni modifica registrata (FR-IMP-01) |
| `/impostazioni/link-vetrina` | GET, POST, DELETE | Amministratore | Stato, creazione e spegnimento del link diretto; l’indirizzo si vede solo alla creazione (FR-REG-08) |
| `/storico/importazioni`, `/abbinamenti` | GET, POST | Amministratore | Importazione da VERIF!CO e degli elenchi per villaggio; abbinamento padrino–bambino (AMM-09) |
| `/me/riepiloghi/{anno}`, `/me/segnalazioni`, `/me/richieste-certificazione` | GET, POST | Sostenitore, sui propri dati | Riepilogo annuale in PDF (fase 2), “Segnala un errore”, “Richiedi copia della certificazione” (SOS-08) |
| `/me/telegram` | POST, DELETE | Volontario | Codice “Collega Telegram” e scollegamento (VOL-04, cap. 13.1) |
| `/modifiche-in-attesa` | GET, POST | Amministratore | Approvazione dei cambi di IBAN (FR-SEC-02) |
| `/salute` | GET | Pubblica | Controllo di salute usato dal rilascio e dal monitoraggio (cap. 16) |
| `/salute/lavori` | GET | Pubblica | Dice se il worker (email, promemoria, copie) è attivo: 503 se non dà segni di vita da più di due ore e mezza. Solo per il monitoraggio, non ferma un rilascio (cap. 16) |
| `/webhook/stripe` | POST | Stripe | Firma verificata; conferma registrata una sola volta |
| `/bot/…` | GET, POST | Bot, con token e identificativo Telegram | Contratto nel capitolo 11.5 |

**Regole di forma.**
- **PATCH, non PUT.** Le modifiche sono parziali: si inviano solo i campi da cambiare. PUT non si usa.
- **Azioni con regole su un endpoint proprio.** Chiudere un’adozione, approvare una richiesta, annullare una donazione, archiviare un sostenitore sono `POST` su un’azione (es. `POST /adozioni/{id}/chiusura`), non un `PATCH` sullo stato: ogni passaggio ha i suoi controlli, i suoi effetti (email, eventi) e la sua traccia.
- **DELETE solo dove si cancella davvero:** preferiti, righe del carrello, bozze, foto. Persone, bambini e donazioni si archiviano o si annullano, mai si cancellano (FR-DON-02, NFR-17).
- **CRUD completo sulle entità principali** (sostenitori, famiglie, bambini, richieste, interventi): la “D” è l’archiviazione, per gli obblighi fiscali e per lo storico dei bambini.

## 11.2 Il contratto delle API principali

| Verbo | Route | Chi può chiamarla | Payload di esempio | Risposte previste |
| --- | --- | --- | --- | --- |
| POST | `/api/v1/auth/ospite` | Chiunque | `{ "email": "laura@example.org", "presaVisioneInformativa": true }` | 202 sempre, anche se l’email è già registrata; 400 dati non validi; 429 troppi tentativi |
| GET | `/api/v1/richieste?tipo=adozione-scolastica&costoMax=200&page=1&pageSize=20` | Ospite, Simpatizzante, Sostenitore | — | 200 elenco paginato; 400 filtro non valido; 401 |
| POST | `/api/v1/checkout` | Simpatizzante, Sostenitore | `{ "voci": [ { "richiesta": "RIC-0042" }, { "voceFissa": "materassi", "importo": 30 } ], "metodo": "carta", "regolaAccettata": true }` | 201 `{ "urlPagamento": "…" }`; 400; 401; 403 ospite non registrato; 409 richiesta già sostenuta |
| POST | `/api/v1/webhook/stripe` | Stripe | Evento firmato da Stripe | 200 registrato (anche se già ricevuto); 400 firma non valida |
| POST | `/api/v1/donazioni/{id}/quietanza` | Sostenitore titolare | multipart: file, importo, data | 201 donazione “dichiarata”; 400 file o importo non validi; 403 ruolo non ammesso; 404 impegno inesistente o di un altro; 409 quietanza già caricata |
| PATCH | `/api/v1/bambini/{codice}` | Amministratore | `{ "scuola": "St. Mary Kasana", "classe": "P3" }` | 200; 400; 403 se il volontario modifica nome, data di nascita o famiglia (VOL-02 AC-02); 404 |
| POST | `/api/v1/adozioni/{id}/chiusura` | Amministratore | `{ "data": "2026-12-31", "motivo": "Il sostenitore ha interrotto" }` | 200; 400; 403; 404; 409 adozione già chiusa |
| POST | `/api/v1/estratti-conto` | Amministratore | multipart: file CSV o Excel | 201 riepilogo (confermate, da abbinare, anomalie, righe già presenti); 400 formato non riconosciuto; 403 |
| DELETE | `/api/v1/me/preferiti/{richiesta}` | Sostenitore | — | 204; 401; 404 |
| GET | `/api/v1/bambini/{codice}/contenuti?page=1&pageSize=20` | Amministratore; Volontario abilitato; Sostenitore abbinato | — | 200 elenco paginato; 401; 403 ruolo o permesso mancante; 404 bambino inesistente o non abbinato |

Esempio di risposta paginata:

```json
{
  "items": [ { "id": "c-981", "tipo": "foto", "testo": "È felicissima, l’ha indossata subito", "creatoIl": "2026-11-12T18:40:00Z" } ],
  "page": 1, "pageSize": 20, "totalItems": 57
}
```

## 11.3 Errori, validazione e paginazione

**Formato uniforme degli errori.** Tutti gli errori seguono lo standard **RFC 9457 (Problem Details)**, con un elenco dei campi non validi: un client, il bot o Postman li leggono tutti allo stesso modo (NFR-13b). Il messaggio è in italiano e comprensibile per l’utente; i dettagli tecnici restano nei log.

```json
{
  "type": "https://gestionale.effataitalia.it/errori/validazione",
  "title": "Dati non validi",
  "status": 400,
  "detail": "Alcuni campi non sono corretti.",
  "instance": "/api/v1/me/dati-fiscali",
  "errors": [
    { "campo": "codiceFiscale", "messaggio": "Il codice fiscale non è coerente con nome e cognome." }
  ]
}
```

**Validazione degli input.** Su due livelli. All’ingresso, nel livello di presentazione, ogni richiesta è descritta da una classe con le sue regole (class-validator e il ValidationPipe di NestJS): tipi, campi obbligatori, lunghezze, formati di email, date e importi; i campi sconosciuti vengono rifiutati. Le regole di business (codice fiscale coerente con nome e cognome, una sola adozione attiva per bambino, costo congelato dopo il primo pagamento) le controlla il livello applicativo e producono un 409 o un 422 con il loro messaggio. I file caricati sono controllati per tipo reale e dimensione massima (VOL-01 AC-05).

**Paginazione.** Con pagina e dimensione: `page` (da 1) e `pageSize` (20 se non indicato, al massimo 100), più `sort` per l’ordinamento. La risposta riporta `totalItems`, perché all’amministratore serve sapere quante pagine ci sono. La paginazione con cursore non serve: gli elenchi hanno al massimo qualche migliaio di righe (cap. 8).

**Richieste ripetute.** Il checkout e gli invii del bot portano un’intestazione `Idempotency-Key`: se la stessa richiesta arriva due volte (doppio tocco, nuovo tentativo dopo un errore di rete), il gestionale restituisce la prima risposta senza creare doppioni. Le conferme di Stripe sono riconosciute dal loro identificativo.

## 11.4 Documentazione e verifica

- **OpenAPI generata dal codice** (decoratori di @nestjs/swagger): la specifica non può divergere dalle API reali (NFR-12). La pagina della documentazione è libera in Development e visibile solo agli amministratori in Production.
- **Collezione Postman** ricavata dalla specifica, con almeno un test per ogni acceptance criteria negativo del capitolo 5 (accesso negato, dati non validi, conflitti); viene eseguita in automatico a ogni push (GitHub Actions, NFR-07).
- **Versioni.** Una modifica che rompe la compatibilità, per esempio con il bot, richiede `/api/v2`; la versione precedente resta attiva finché il bot non è aggiornato.

## 11.5 Contratto di integrazione con il bot (fase 1)

```text
IL BOT CHIEDE AL GESTIONALE (HTTPS, token del bot + identificativo Telegram del volontario)
  POST /api/v1/bot/collegamenti                     → collega l'account Telegram (codice usa e getta)
  GET  /api/v1/bot/volontari/{telegramId}/permessi  → cosa può fare il volontario
  GET  /api/v1/bot/categorie                        → lista delle categorie con tipo e prezzo
  GET  /api/v1/bot/beneficiari?nome=…&tipo=…        → candidati filtrati per tipo di invio (codice, nome, età, villaggio, miniatura)
  GET  /api/v1/bot/beneficiari/{codice}/consenso    → quali consensi ha dato la famiglia? (foto al padrino, pubblicazione)
  GET  /api/v1/bot/interventi?beneficiario=…        → interventi pagati e voci mancanti della checklist
  GET  /api/v1/bot/sostenitori-pubblicabili?intervento=… → nome del padrino, solo con il suo consenso
  GET  /api/v1/bot/riepilogo-mensile?mese=…         → numeri per il riepilogo pubblicato su Instagram

IL BOT CONSEGNA AL GESTIONALE (dopo la pubblicazione)
  POST /api/v1/bot/invii                            → foto originali, visibilità, ordine, testi agganciati,
                                                      tipo (anche Letterina o regalo, FR-LET-01),
                                                      categoria, codice, costo proposto, nota sanitaria,
                                                      voce della checklist, testo per la vetrina, autore,
                                                      identificativo dell'invio (per evitare doppioni)

TUTTO IL RESTO RESTA NEL BOT
  testi social generati, bozze, pubblicazioni, moderazione dei commenti, promozioni, report social
```

Il token del bot è diverso da quello di oggi (DIP-03) e identifica il bot, non il volontario: i permessi arrivano dall’identificativo Telegram collegato (FR-BOT-02). Ogni invio porta una chiave univoca, quindi un invio ripetuto non crea doppioni. Il dettaglio dei campi, degli errori e dei codici di risposta è nella specifica OpenAPI. Il bot conserva in coda gli invii non riusciti e li ripete ogni 10 minuti (FR-BOT-06).

# 12. Persistenza e modello dei dati

Il modello è relazionale, su PostgreSQL 16, e nasce dalle schede dell’Allegato B e dalle decisioni del capitolo 5.6. Le tabelle hanno nomi italiani al singolare; ogni tabella ha `id`, `creato_il` e `aggiornato_il`.

## 12.1 Entità

| Gruppo | Tabella | Cosa contiene |
| --- | --- | --- |
| Persone e accessi | `utente` | Nome e cognome (anche di volontari e amministratori), email con la data di conferma, password cifrata (Argon2id), stato, verifica in due passaggi (segreto e data di attivazione), tentativi di accesso falliti e blocco temporaneo (FR-SEC-01), identificativo Telegram collegato |
| | `sessione` | Le sessioni aperte di un utente oppure di un ospite: impronta del token di rinnovo, famiglia di token per riconoscere il riuso di uno vecchio, scadenza, uso e revoca (cap. 13.1) |
| | `token_monouso` | I link inviati per email a un utente oppure a un ospite: scopo (conferma dell’email, recupero della password, accesso ospite, cambio dell’email), impronta del token, scadenza, data di uso; per il cambio dell’email anche il nuovo indirizzo (FR-SEC-01, FR-SEC-02, FR-REG-05) |
| | `ruolo_utente` | I ruoli di ogni utente (ospite, simpatizzante, sostenitore, volontario, amministratore, socio): una persona può averne più di uno (FR-REG-04) |
| | `permesso_volontario` | Le azioni abilitate per ogni volontario (FR-RUO-01) |
| | `ospite` | Email, presa visione dell’informativa, scadenza dei 7 giorni (FR-REG-05). Per chi entra con il link diretto, al posto di email e presa visione c’è il link usato (FR-REG-08) |
| | `link_vetrina` | Il link diretto alla vetrina: impronta del token, scadenza, chi l’ha creato e quando; spento, scade subito (FR-REG-08) |
| | `sostenitore` | Anagrafica: tipo (persona o ente), nome, cognome o ragione sociale, codice fiscale, email di contatto (anche per i padrini storici senza account e per il tracciato Stripe; unica fra le anagrafiche), telefono, provincia, avente diritto se diverso, opposizione all’invio all’Agenzia delle Entrate, ID dell’anagrafica VERIF!CO, origine del dato, padrino storico, indizi dal recupero |
| | `iban_sostenitore` | Gli IBAN da cui dona, imparati dagli abbinamenti (AMM-04) |
| | `consenso` | Ogni presa visione e ogni consenso facoltativo, con tipo, versione dell’informativa, data e revoca: la prova richiesta dal GDPR |
| Beneficiari | `famiglia` | Codice FAM, genitore o tutore, villaggio e distretto |
| | `modulo_consenso` | Il modulo della famiglia, con data, chi l’ha raccolto, file, le quattro caselle (padrino, pubblicazione, compleanno, salute) ed eventuali revoche per scopo (FR-CON-01) |
| | `bambino` | Codice BAM, famiglia, nome, cognome, data di nascita, villaggio, scuola e classe, stato (attivo o uscito dal programma) |
| | `dato_sanitario` | Informazioni sanitarie, in una tabella separata leggibile solo dall’amministratore (FR-RUO-02) |
| | `contenuto` | Foto, pagelle e notizie di un bambino oppure di una famiglia (sempre uno solo dei due); per un bambino anche letterine, disegni e regali consegnati, con lo stato “in attesa” finché l’amministratore non li approva (FR-LET-01); con testo della referente, visibilità (pubblica o riservata al padrino), autore, invio del bot di provenienza, file e data a cui si riferisce (FR-FOTO-02) |
| | `pagella` | I dati di una pagella: anno, trimestre, classe, posizione, numero di alunni, commento della scuola (FR-FOTO-02) |
| | `voto_pagella` | I voti di una pagella, uno per materia: voto, massimo e ordine (FR-FOTO-02) |
| | `letterina` (fase 2) | Le letterine del padrino: adozione, autore, testo o file, stato (in attesa, approvata, rimandata indietro, da consegnare, consegnata), motivo, date, contenuto della consegna (FR-LET-02) |
| | `pacco` (fase 2) | I pacchi spediti dal padrino: adozione, data di spedizione, descrizione, stato (spedito, consegnato), contenuto della consegna; nessun valore economico (FR-LET-04) |
| Vetrina e soldi | `capitolo` | I capitoli di imputazione con il loro progetto VERIF!CO (ID_PROGETTO) e l’obiettivo annuale (FR-INT-02, FR-DASH-02) |
| | `raccolta_fondi` | Campagne e iniziative esterne con il loro ID_RACCOLTAFONDI (FR-CAN-01) |
| | `categoria` | Tipo (richiesta personale, voce fissa, solo social), gruppo (es. “Animali” per le specie), costo di listino, capitolo (FR-INT-02, FR-CAT-01); frase, foto e ultimo giorno in evidenza (FR-CAT-02) |
| | `voce_checklist` | Le prove richieste per ogni categoria (FR-INT-03) |
| | `richiesta` | Codice RIC, categoria, beneficiario (bambino o famiglia), storia, costo, stato (bozza, aperta, sostenuta, chiusa) |
| | `foto_richiesta` | Le foto del beneficiario mostrate nella vetrina per una richiesta, con il loro ordine (FR-CAT-01) |
| | `adozione` | Sostenitore, bambino, richiesta di origine, importo annuale, data di inizio, data e motivo di chiusura, stato (FR-ADO-04) |
| | `annualita_adozione` | Anno coperto, importo, stato (in attesa, pagata, non rinnovata), promemoria inviati (FR-ADO-04) |
| | `intervento` | Categoria, beneficiario (bambino o famiglia, obbligatorio anche per le consegne delle voci fisse), costo congelato, stato, presa in carico |
| | `prova` | Una voce della checklist completata per un intervento, con uno o più contenuti (FR-INT-03) |
| | `notizia` | Avvisi dell’associazione e collegamenti alle newsletter, con data di pubblicazione e di fine (FR-INF-01) |
| | `carrello`, `preferito` | Le voci scelte da utenti e ospiti (una richiesta personale, oppure una voce fissa con l’importo), salvate sul server per ritrovarle dopo la registrazione e su ogni dispositivo |
| | `donazione` | Sostenitore, importo, metodo, stato (dichiarata, confermata, annullata con motivo), date, identificativo di Stripe, causale, copia dei dati dell’avente diritto, esportazione VERIF!CO in cui è entrata |
| | `quota_donazione` | Come una donazione si divide: capitolo sempre, richiesta, intervento, annualità di un’adozione, voce fissa (categoria) o raccolta fondi quando ci sono (FR-INT-01, FR-INT-06, FR-INT-08, FR-ADO-04) |
| | `quietanza` | Il file caricato dal sostenitore per un bonifico |
| | `credito_solidale` | Donazione di origine, tipologia (categoria), importo, scadenza, stato, richiesta su cui è stato usato (FR-CAR-02/03) |
| Contabilità e sistema | `estratto_conto`, `riga_estratto` | Il file caricato e le sue righe grezze, con impronta per non duplicarle e stato dell’abbinamento: i dati grezzi restano separati dalle donazioni |
| | `esportazione_verifico` | Mese, file generati, totali, stato “caricato” |
| | `invio_bot` | Chiave dell’invio, volontario, tipo, esito: impedisce i doppioni (FR-BOT-06) |
| | `registro_modifiche` | Chi, quando, quale dato, valore precedente e nuovo, per i dati economici, le impostazioni e gli accessi ai dati sensibili (NFR-17, NFR-08) |
| | `impostazione`, `email_inviata`, `segnalazione` | Impostazioni configurabili (FR-IMP-01), registro delle email con il destinatario, anomalie e segnalazioni con il dato coinvolto |

## 12.2 Diagramma ER

Le relazioni, divise per gruppo. Dove c’è “o” (per esempio “bambino o famiglia”) la tabella ha due chiavi esterne facoltative e un vincolo che ne ammette una e una sola.

| Relazione | Cardinalità | Motivazione |
| --- | --- | --- |
| **Persone e accessi** | | |
| utente – ruolo_utente | 1 – 0..N | Una persona può avere più ruoli (FR-REG-04) |
| utente – permesso_volontario | 1 – 0..N | Le azioni abilitate per ogni volontario (FR-RUO-01) |
| utente – sostenitore | 0..1 – 0..1 | Un padrino storico può non avere un account; un amministratore può non essere sostenitore |
| utente o sostenitore o ospite – consenso | 0..1 – 0..N | Ogni consenso ha uno e un solo titolare |
| sostenitore – iban_sostenitore | 1 – 0..N | Gli IBAN imparati dagli abbinamenti (AMM-04) |
| ospite – utente | 0..1 – 0..1 | Alla registrazione carrello, preferiti e consensi dell’ospite passano all’utente (FR-REG-05) |
| utente – link_vetrina – ospite | 1 – 0..N – 0..N | L’amministratore crea il link; ogni apertura è un ospite a sé (FR-REG-08) |
| utente o ospite – sessione | 0..1 – 0..N | Una persona può essere collegata da più dispositivi; l’uscita, il cambio della password o la disattivazione revocano le sessioni (cap. 13.1) |
| utente o ospite – token_monouso | 0..1 – 0..N | Ogni link monouso ha uno e un solo titolare: l’ospite riceve il link per entrare, l’utente quelli di conferma e di recupero |
| **Beneficiari e adozioni** | | |
| famiglia – bambino | 1 – 1..N | Ogni bambino appartiene a una famiglia; la casa famiglia è una famiglia con la referente come tutore |
| famiglia – modulo_consenso | 1 – 0..N | Lo storico dei moduli; vale l’ultimo non revocato |
| bambino – dato_sanitario | 1 – 0..N | In una tabella separata, leggibile solo dall’amministratore (FR-RUO-02) |
| bambino o famiglia – contenuto | 0..1 – 0..N | Ogni contenuto appartiene a un bambino oppure a una famiglia, mai a entrambi; lo storico resta con il bambino anche dopo un riaffido (FR-ADO-02) |
| sostenitore – adozione – bambino | 1 – 0..N – 1 | Un sostenitore adotta più bambini; un bambino ha nel tempo più adozioni ma **al massimo una attiva**, garantita da un indice unico parziale (FR-ADO-01) |
| adozione – annualita_adozione | 1 – 1..N | Un’annualità per ogni anno coperto; la prima nasce all’apertura dell’adozione (FR-ADO-04). L’adozione non ha interventi (FR-ADO-06) |
| adozione – letterina, pacco (fase 2) | 1 – 0..N | Letterine e pacchi appartengono all’adozione, non al bambino: con un riaffido restano del padrino precedente (FR-LET-03) |
| letterina, pacco – contenuto (fase 2) | 0..1 – 0..1 | La foto della consegna (FR-LET-02, FR-LET-04) |
| richiesta – adozione | 0..1 – 0..1 | Il pagamento di una richiesta di adozione apre l’adozione; i padrini storici importati non hanno una richiesta (AMM-09) |
| **Vetrina e rendicontazione** | | |
| capitolo – categoria | 1 – 0..N | La categoria porta il capitolo e il progetto VERIF!CO (FR-INT-02) |
| capitolo – raccolta_fondi | 1 – 0..N | Anche le campagne esterne hanno il loro capitolo (FR-CAN-01) |
| categoria – voce_checklist | 1 – 0..N | Le prove richieste per ogni tipo (FR-INT-03) |
| categoria – richiesta, intervento | 1 – 0..N | Il tipo di ogni richiesta e di ogni intervento |
| bambino o famiglia – richiesta, intervento | 0..1 – 0..N | Il beneficiario; per le voci fisse l’intervento nasce alla consegna, con la famiglia obbligatoria (FR-CAT-01, FR-INT-08) |
| richiesta – intervento | 0..1 – 0..1 | Una richiesta personale pagata diventa un intervento |
| richiesta – foto_richiesta – contenuto | 1 – 0..N – 1 | Quali foto del beneficiario mostrare in vetrina e in che ordine |
| intervento – prova | 1 – 0..N | Una prova per ogni voce della checklist |
| voce_checklist – prova | 1 – 0..N | Una sola prova per coppia intervento–voce (indice unico) |
| contenuto – pagella – voto_pagella | 1 – 0..1 – 0..N | I dati di una pagella e i suoi voti; si eliminano con il contenuto (FR-FOTO-02) |
| prova – contenuto | 1 – 1..N | Una voce si completa con una o più foto; così un intervento vede le sue foto senza un collegamento diretto (FR-INT-03) |
| utente o ospite – carrello, preferito | 0..1 – 0..N | Il proprietario è un utente oppure un ospite |
| richiesta o categoria – carrello, preferito | 0..1 – 0..N | Una richiesta personale oppure una voce fissa con l’importo |
| **Soldi** | | |
| sostenitore – donazione | 1 – 0..N | Ogni donazione ha il suo sostenitore, anche senza account |
| donazione – quota_donazione | 1 – 1..N | Un carrello con più voci è una sola donazione divisa in quote |
| capitolo – quota_donazione | 1 – 0..N | Ogni quota è imputata a un capitolo, anche quando non c’è ancora un intervento (voci fisse in attesa, Cassa sostegno, raccolte fondi) |
| intervento – quota_donazione | 0..1 – 0..N | Un intervento può avere più finanziatori (FR-INT-01); una consegna raccoglie molte donazioni (FR-INT-08) |
| annualita_adozione – quota_donazione | 0..1 – 0..N | Il pagamento di un anno di adozione, anche diviso fra più donazioni (FR-ADO-04) |
| categoria – quota_donazione | 0..1 – 0..N | Le donazioni per una voce fissa restano legate alla categoria finché la consegna non le collega a un intervento (FR-INT-08) |
| raccolta_fondi – quota_donazione | 0..1 – 0..N | Le entrate delle campagne esterne (FR-CAN-01) |
| donazione – quietanza | 1 – 0..1 | Il file del bonifico caricato dal sostenitore (FR-DON-01) |
| donazione – credito_solidale | 1 – 0..N | Un credito per ogni richiesta della donazione già sostenuta da altri (FR-CAR-02) |
| categoria – credito_solidale | 1 – 0..N | La tipologia con cui il credito si può usare (FR-CAR-02) |
| credito_solidale – richiesta | 0..1 – 0..1 | La richiesta su cui il credito viene usato |
| **Contabilità e sistema** | | |
| estratto_conto – riga_estratto | 1 – 1..N | Le righe restano anche dopo l’abbinamento, come prova di cosa è stato importato |
| riga_estratto – donazione | 0..1 – 0..1 | Una riga conferma una donazione dichiarata, oppure ne crea una nuova all’abbinamento |
| riga_estratto – donazione (versamento Stripe) | 0..1 – 0..N | Un versamento cumulativo di Stripe quadra con molti pagamenti con carta e Satispay (AMM-04 AC-04) |
| esportazione_verifico – donazione | 0..1 – 0..N | In quale file è entrata ogni donazione; un credito solidale entra solo quando viene usato o scade (FR-CAR-02, FR-VER-02) |
| utente – contenuto, notizia, invio_bot, registro_modifiche | 1 – 0..N | Chi ha caricato, pubblicato, inviato o modificato (NFR-17) |
| invio_bot – contenuto | 0..1 – 0..N | Da quale invio arriva ogni foto: tracciabilità e nessun doppione (FR-BOT-06) |
| utente o sostenitore o ospite – email_inviata | 0..1 – 0..N | A chi è stata mandata l’email; l’utente per le email degli accessi a chi non è sostenitore (conferma, recupero della password) |
| registro_modifiche, segnalazione – dato coinvolto | — | Tabella e id del dato, senza chiave esterna: un registro riguarda qualunque tabella e resta anche se il dato viene archiviato |

**Diagramma completo**

Tutte le 44 tabelle (due, `letterina` e `pacco`, nascono in fase 2) e le loro relazioni, senza attributi; i diagrammi per gruppo che seguono mostrano i campi principali. `impostazione` e `segnalazione` non hanno chiavi esterne.

```mermaid
erDiagram
  utente ||--o{ ruolo_utente : ha
  utente ||--o{ permesso_volontario : riceve
  utente |o--o| sostenitore : "corrisponde a"
  ospite |o--o| utente : "si registra come"
  utente ||--o{ link_vetrina : crea
  link_vetrina |o--o{ ospite : "fa entrare"
  utente |o--o{ consenso : esprime
  sostenitore |o--o{ consenso : esprime
  ospite |o--o{ consenso : esprime
  sostenitore ||--o{ iban_sostenitore : usa
  utente |o--o{ sessione : apre
  ospite |o--o{ sessione : apre
  utente |o--o{ token_monouso : riceve
  ospite |o--o{ token_monouso : riceve

  famiglia ||--|{ bambino : comprende
  famiglia ||--o{ modulo_consenso : firma
  bambino ||--o{ dato_sanitario : ha
  bambino |o--o{ contenuto : riceve
  famiglia |o--o{ contenuto : riceve
  sostenitore ||--o{ adozione : sottoscrive
  bambino ||--o{ adozione : "è adottato con"
  adozione ||--|{ annualita_adozione : "si rinnova con"
  adozione ||--o{ letterina : "scambia (fase 2)"
  adozione ||--o{ pacco : "spedisce (fase 2)"
  letterina |o--o| contenuto : "è consegnata con"
  pacco |o--o| contenuto : "è consegnato con"
  richiesta |o--o| adozione : apre

  capitolo ||--o{ categoria : raggruppa
  capitolo ||--o{ raccolta_fondi : raggruppa
  categoria ||--o{ voce_checklist : richiede
  categoria ||--o{ richiesta : classifica
  categoria ||--o{ intervento : classifica
  bambino |o--o{ richiesta : beneficiario
  famiglia |o--o{ richiesta : beneficiario
  bambino |o--o{ intervento : beneficiario
  famiglia |o--o{ intervento : beneficiario
  richiesta |o--o| intervento : diventa
  richiesta ||--o{ foto_richiesta : mostra
  contenuto ||--o{ foto_richiesta : "è mostrato in"
  contenuto ||--o| pagella : "porta i dati"
  pagella ||--o{ voto_pagella : contiene
  intervento ||--o{ prova : documenta
  voce_checklist ||--o{ prova : "è completata da"
  prova |o--|{ contenuto : "si compone di"
  utente |o--o{ carrello : riempie
  ospite |o--o{ carrello : riempie
  richiesta |o--o{ carrello : contiene
  categoria |o--o{ carrello : contiene
  utente |o--o{ preferito : salva
  ospite |o--o{ preferito : salva
  richiesta |o--o{ preferito : contiene
  categoria |o--o{ preferito : contiene
  utente ||--o{ notizia : pubblica

  sostenitore ||--o{ donazione : fa
  donazione ||--|{ quota_donazione : "si divide in"
  capitolo ||--o{ quota_donazione : imputa
  intervento |o--o{ quota_donazione : riceve
  annualita_adozione |o--o{ quota_donazione : riceve
  categoria |o--o{ quota_donazione : "attende la consegna"
  raccolta_fondi |o--o{ quota_donazione : riceve
  donazione ||--o| quietanza : ha
  donazione ||--o{ credito_solidale : genera
  categoria ||--o{ credito_solidale : tipologia
  credito_solidale |o--o| richiesta : "usato per"

  estratto_conto ||--|{ riga_estratto : contiene
  riga_estratto |o--o| donazione : conferma
  riga_estratto |o--o{ donazione : "quadra (Stripe)"
  esportazione_verifico |o--o{ donazione : include
  utente ||--o{ invio_bot : invia
  invio_bot |o--o{ contenuto : porta
  utente ||--o{ contenuto : carica
  utente ||--o{ registro_modifiche : modifica
  utente |o--o{ email_inviata : riceve
  sostenitore |o--o{ email_inviata : riceve
  ospite |o--o{ email_inviata : riceve
  impostazione {
    uuid id PK
    string chiave
  }
  segnalazione {
    uuid id PK
    string tabella
    uuid record_id
  }
```

**Persone e accessi**

```mermaid
erDiagram
  utente ||--o{ ruolo_utente : ha
  utente ||--o{ permesso_volontario : riceve
  utente |o--o| sostenitore : "corrisponde a"
  utente ||--o{ consenso : esprime
  sostenitore ||--o{ iban_sostenitore : usa
  sostenitore ||--o{ consenso : esprime
  ospite ||--o{ consenso : esprime
  ospite |o--o| utente : "si registra come"
  utente ||--o{ link_vetrina : crea
  link_vetrina |o--o{ ospite : "fa entrare"
  utente |o--o{ sessione : apre
  ospite |o--o{ sessione : apre
  utente |o--o{ token_monouso : riceve
  ospite |o--o{ token_monouso : riceve
  utente {
    uuid id PK
    string nome
    string cognome
    string email
    datetime email_confermata_il
    string hash_password
    datetime totp_attivato_il
    datetime bloccato_fino_al
    string telegram_id
  }
  sessione {
    uuid id PK
    uuid utente_id FK
    uuid ospite_id FK
    string hash_token
    uuid famiglia
    datetime scade_il
  }
  token_monouso {
    uuid id PK
    uuid utente_id FK
    uuid ospite_id FK
    string scopo
    string hash_token
    datetime scade_il
  }
  sostenitore {
    uuid id PK
    uuid utente_id FK
    string codice_fiscale
    string id_verifico
    boolean padrino_storico
  }
```

**Beneficiari**

```mermaid
erDiagram
  famiglia ||--|{ bambino : comprende
  famiglia ||--o{ modulo_consenso : firma
  bambino |o--o{ contenuto : riceve
  famiglia |o--o{ contenuto : riceve
  bambino ||--o{ dato_sanitario : ha
  bambino ||--o{ adozione : "è adottato con"
  sostenitore ||--o{ adozione : sottoscrive
  adozione ||--|{ annualita_adozione : "si rinnova con"
  adozione ||--o{ letterina : "scambia (fase 2)"
  adozione ||--o{ pacco : "spedisce (fase 2)"
  letterina |o--o| contenuto : "è consegnata con"
  pacco |o--o| contenuto : "è consegnato con"
  letterina {
    uuid id PK
    uuid adozione_id FK
    uuid contenuto_id FK
    string testo
    string stato
    string motivo
  }
  pacco {
    uuid id PK
    uuid adozione_id FK
    uuid contenuto_id FK
    date spedito_il
    string descrizione
    string stato
  }
  famiglia {
    uuid id PK
    string codice "FAM-0045"
    string villaggio
  }
  bambino {
    uuid id PK
    string codice "BAM-0215"
    uuid famiglia_id FK
    date data_nascita
    string stato
  }
  adozione {
    uuid id PK
    uuid bambino_id FK
    uuid sostenitore_id FK
    date inizio
    date fine
    string stato
  }
  annualita_adozione {
    uuid id PK
    uuid adozione_id FK
    int anno
    int importo_centesimi
    string stato
  }
```

**Vetrina e soldi**

```mermaid
erDiagram
  categoria ||--o{ voce_checklist : richiede
  categoria ||--o{ richiesta : classifica
  categoria ||--o{ intervento : classifica
  richiesta |o--o| intervento : "diventa"
  richiesta |o--o| adozione : "apre"
  bambino |o--o{ richiesta : beneficiario
  famiglia |o--o{ richiesta : beneficiario
  bambino |o--o{ intervento : beneficiario
  famiglia |o--o{ intervento : beneficiario
  capitolo ||--o{ categoria : raggruppa
  capitolo ||--o{ raccolta_fondi : raggruppa
  richiesta ||--o{ foto_richiesta : mostra
  contenuto ||--o{ foto_richiesta : "è mostrato in"
  contenuto ||--o| pagella : "porta i dati"
  pagella ||--o{ voto_pagella : contiene
  intervento ||--o{ prova : documenta
  voce_checklist ||--o{ prova : "è completata da"
  prova ||--|{ contenuto : "si compone di"
  categoria |o--o{ quota_donazione : "attende la consegna"
  categoria ||--o{ credito_solidale : tipologia
  credito_solidale |o--o| richiesta : "usato per"
  sostenitore ||--o{ donazione : fa
  donazione ||--|{ quota_donazione : "si divide in"
  intervento |o--o{ quota_donazione : riceve
  annualita_adozione |o--o{ quota_donazione : riceve
  capitolo ||--o{ quota_donazione : imputa
  donazione |o--o| quietanza : "ha"
  donazione |o--o{ credito_solidale : genera
  estratto_conto ||--|{ riga_estratto : contiene
  riga_estratto |o--o| donazione : conferma
  utente |o--o{ carrello : riempie
  ospite |o--o{ carrello : riempie
  richiesta |o--o{ carrello : contiene
  categoria |o--o{ carrello : contiene
  utente |o--o{ preferito : salva
  ospite |o--o{ preferito : salva
  donazione {
    uuid id PK
    uuid sostenitore_id FK
    int importo_centesimi
    string metodo
    string stato
    string stripe_id
  }
  quota_donazione {
    uuid id PK
    uuid donazione_id FK
    uuid capitolo_id FK
    uuid intervento_id FK
    uuid annualita_adozione_id FK
    uuid categoria_id FK
    int importo_centesimi
  }
```

**Contabilità e sistema**

```mermaid
erDiagram
  esportazione_verifico |o--o{ donazione : "include"
  utente ||--o{ invio_bot : invia
  invio_bot |o--o{ contenuto : porta
  utente ||--o{ contenuto : carica
  utente ||--o{ notizia : pubblica
  utente ||--o{ registro_modifiche : modifica
  sostenitore |o--o{ email_inviata : riceve
  ospite |o--o{ email_inviata : riceve
  contenuto {
    uuid id PK
    uuid bambino_id FK
    uuid famiglia_id FK
    uuid prova_id FK
    uuid invio_bot_id FK
    string visibilita
    date data
  }
  registro_modifiche {
    uuid id PK
    uuid utente_id FK
    string tabella
    uuid record_id
    string valore_precedente
    string valore_nuovo
  }
```

## 12.3 Identificatori

- **Chiave interna:** un UUID versione 7 per ogni tabella. Non si indovina (a differenza di un numero progressivo) e resta ordinato nel tempo, quindi gli indici restano efficienti. Non compare mai nei testi per le persone.
- **Codici di business:** BAM, FAM e RIC sono attributi unici, generati da una sequenza del database alla conferma della scheda o all’approvazione della richiesta (FR-COD-01); non cambiano e non vengono mai riusati, anche se il bambino esce dal programma. Compaiono nelle causali, nelle schermate e nelle route (`/bambini/BAM-0215`).
- **I codici si indovinano**, perché sono progressivi: la difesa vera è il controllo di ruolo e proprietà su ogni richiesta (NFR-07, FR-VIS-01), che un test verifica per ogni endpoint.
- **Identificativi esterni** (Stripe, ID dell’anagrafica VERIF!CO, Telegram) sono campi unici a parte, mai usati come chiave.

## 12.4 Tre modelli diversi

| Entità | Nel database | Nel dominio | Esposta dall’API | Dove differiscono e perché |
| --- | --- | --- | --- | --- |
| Bambino | Data di nascita, villaggio esatto, cognome; dati sanitari in una tabella a parte | Età calcolata; stato; adozione attiva | Al sostenitore: nome, età, distretto, foto e contenuti con il consenso, compleanno senza anno solo con il consenso; scuola, classe e storia secondo la configurazione (FR-RUO-04); mai cognome né villaggio | Minimizzazione GDPR sui dati di minori (FR-RUO-04) |
| Utente | Email, hash della password, segreto TOTP, ruoli | Ruoli e permessi effettivi | Email, nome, ruoli; mai hash né segreti | Sicurezza: i segreti non escono mai dal database |
| Sostenitore | Anagrafica completa, codice fiscale, IBAN, indizi | Simpatizzante o sostenitore secondo le donazioni; padrino storico | Al sostenitore i propri dati; al volontario solo il nome se abilitato; mai codice fiscale e IBAN al volontario | Dati fiscali e bancari solo all’amministratore e al titolare (FR-RUO-02) |
| Donazione | Importo intero in centesimi, stato, quote, copia dei dati dell’avente diritto al momento del pagamento | Regole: chi paga per primo, credito solidale, conferma con l’estratto | Importo in euro, stato, destinazione; al sostenitore solo le proprie | Centesimi contro gli errori di arrotondamento; la copia dell’avente diritto impedisce che una modifica successiva cambi le donazioni passate |
| Contenuto | Percorso del file, visibilità, autore | Visibile solo con il consenso corrispondente (padrino o pubblicazione) | Un link firmato che scade dopo 10 minuti, mai il percorso | Le foto dei minori non sono mai pubbliche (NFR-08) |

## 12.5 Normalizzazione e letture aggregate

Il modello è in terza forma normale: ogni dato sta in un solo posto, e le relazioni molti-a-molti (ruoli, quote delle donazioni) hanno la loro tabella. Le eccezioni sono volute: la donazione conserva una copia dei dati dell’avente diritto e il costo congelato dell’intervento (FR-INT-04), perché sono fatti storici che non devono cambiare.

Le letture aggregate seguono due strade:
- **in tempo reale**, con query aggregate nel repository: i numeri della vista d’insieme del giorno, le donazioni da confermare, le anomalie aperte (NFR-18 chiede di vedere una donazione entro un minuto);
- **precalcolate**, con viste materializzate aggiornate ogni notte dal worker: l’andamento mese per mese e il confronto con l’anno precedente (FR-DASH-02), lo storico per anno di ogni sostenitore e il riepilogo annuale.

Indici sui campi più cercati: codici, codice fiscale, email, IBAN, stato e data delle donazioni.

## 12.6 Accesso ai dati

- **Query parametrizzate sempre.** Prisma costruisce query parametrizzate per ogni operazione: i valori inviati dagli utenti non diventano mai parte del testo SQL. Per i report aggregati si scrive SQL a mano solo con la forma parametrizzata di Prisma (`$queryRaw` con i parametri); la variante non sicura (`$queryRawUnsafe`) è vietata da una regola del linter nel CI.
- **Transazioni.** Le operazioni che toccano più tabelle avvengono in una transazione: conferma di una donazione, uso di un credito, importazione di un estratto conto, generazione dei file per VERIF!CO.
- **Concorrenza su “chi paga per primo”** (FR-CAR-01). Se due pagamenti per la stessa richiesta arrivano nello stesso istante, la conferma blocca la riga della richiesta (`SELECT … FOR UPDATE`) dentro la transazione: il primo la porta a “Sostenuto ✓”, il secondo trova la richiesta già sostenuta e diventa credito solidale.
- **Migrazioni.** Lo schema cambia solo con le migrazioni di Prisma, versionate nel repository e applicate in automatico al deploy (cap. 16).
- **Accesso per livelli.** Solo i repository del livello di accesso ai dati usano Prisma; i servizi applicativi conoscono le loro interfacce (cap. 10.3).

# 13. Sicurezza e integrazione

Il gestionale tratta dati di minori, dati fiscali e pagamenti: la sicurezza è applicata nel backend, a ogni richiesta, e mai affidata al solo frontend. Tutto il traffico viaggia su HTTPS (NFR-06).

## 13.1 Autenticazione e token

- **Accesso.** Email e password (Argon2id, FR-SEC-01). Amministratori e volontari inseriscono anche il codice a tempo della verifica in due passaggi; per i sostenitori è facoltativa. L’ospite entra con un link magico monouso ricevuto per email (FR-REG-05).
- **Token di accesso.** Firmato dal server, dura 15 minuti e contiene solo l’ID dell’utente, i ruoli e la scadenza. Non contiene email, codice fiscale né permessi dettagliati: i permessi del volontario si leggono dal database a ogni richiesta, così una revoca vale subito.
- **Token di rinnovo.** Conservato in un cookie protetto (httpOnly, Secure, SameSite=Strict), che il codice della pagina non può leggere; il token di accesso sta solo nella memoria dell’app, mai nella memoria del browser. Il token di rinnovo è monouso: a ogni rinnovo ne nasce uno nuovo, e il riuso di uno vecchio chiude tutte le sessioni di quell’utente.
- **Durata delle sessioni.** 30 giorni per simpatizzanti, sostenitori e ospiti (entro i 7 giorni dell’accesso ospite), così chi entra dal telefono non rifà l’accesso ogni volta; 12 ore per amministratori e volontari.
- **Uscita e revoche.** Con l’uscita il token di rinnovo viene annullato sul server. Il cambio della password, la disattivazione di un account o la revoca di un ruolo annullano tutte le sessioni.
- **Profilo.** L’app ottiene il profilo (nome, ruoli, permessi) da `GET /api/v1/me`, non dal token.
- **Bot.** Il bot non ha un login: si identifica con il proprio token, e il volontario con l’account Telegram collegato (FR-BOT-02). Se un volontario perde il telefono, lui stesso dal profilo o l’amministratore scollega l’account Telegram: da quel momento il bot non può più fare nulla a suo nome. Il token del bot si può rigenerare dall’amministratore in caso di furto.
- **Stripe.** Ogni conferma di pagamento è firmata da Stripe; il gestionale verifica la firma con il segreto del webhook e rifiuta le conferme senza firma valida.
- **Calendario solidale.** In fase 1 l’amministratore carica il file mensile delle donazioni. In fase 2 il worker le leggerà con un token dedicato in sola lettura, mai con la password dell’amministratore del sito (FR-CAN-03).
- **Limiti ai tentativi.** Accesso, registrazione, accesso ospite e recupero della password hanno un limite di tentativi per indirizzo IP e per email, con blocco temporaneo.

## 13.2 Chi può fare cosa

| Operazione | Amministratore | Volontario | Simpatizzante e sostenitore | Ospite | Socio (fase 2) |
| --- | --- | --- | --- | --- | --- |
| Vedere la vetrina (foto pubbliche) | ✅ | ✅ | ✅ | ✅ per 7 giorni | come sostenitore |
| Vedere notizie e newsletter | ✅ (pubblica) | ✅ | ✅ | ✅ per 7 giorni | come sostenitore |
| Mettere nel carrello e salvare preferiti | ✅ | ❌ | ✅ | ✅ | come sostenitore |
| Donare | — | — | ✅ (con la prima donazione il simpatizzante diventa sostenitore) | ❌ (prima si registra) | come sostenitore |
| Vedere e modificare i propri dati | ✅ | ✅ | ✅ | solo email | ✅ |
| Creare o modificare sostenitori | ✅ | ❌ | solo sé stesso | ❌ | ❌ |
| Creare o modificare famiglie e bambini | ✅ | ❌ | ❌ | ❌ | ❌ |
| Preparare una richiesta in bozza | ✅ | se abilitato | ❌ | ❌ | ❌ |
| Approvare e pubblicare una richiesta | ✅ | ❌ | ❌ | ❌ | ❌ |
| Caricare prove | ✅ | se abilitato | ❌ | ❌ | ❌ |
| Aggiornare le schede (foto, pagelle, notizie, scuola) | ✅ | se abilitato | ❌ | ❌ | ❌ |
| Pubblicare sui social dal bot | ✅ | se abilitato | ❌ | ❌ | ❌ |
| Caricare la quietanza, usare il credito solidale | — | — | solo i propri | ❌ | come sostenitore |
| Vedere scheda e foto di un bambino | ✅ | ✅ (dati non sensibili) | solo i propri (fino alla chiusura) | ❌ | come sostenitore |
| Approvare letterine, disegni e foto dei regali | ✅ | ❌ | ❌ | ❌ | ❌ |
| Scrivere una letterina o dichiarare un pacco (fase 2) | ❌ | ❌ | solo il padrino di un’adozione attiva | ❌ | come sostenitore |
| Registrare la consegna di una letterina o di un pacco (fase 2) | ✅ | se abilitato, anche dal bot con il materiale della referente | ❌ | ❌ | ❌ |
| Vedere dati bancari e fiscali | ✅ | ❌ | solo i propri | ❌ | solo i propri |
| Vedere dati sanitari e moduli di consenso | ✅ | ❌ | ❌ | ❌ | ❌ |
| Chiudere e riaffidare un’adozione | ✅ | ❌ | ❌ | ❌ | ❌ |
| Confermare un bonifico arrivato sul conto | ✅ | ❌ | ❌ | ❌ | ❌ |
| Caricare l’estratto conto, abbinare e imputare le entrate | ✅ | ❌ | ❌ | ❌ | ❌ |
| Importare e abbinare i padrini storici | ✅ | ❌ | ❌ | ❌ | ❌ |
| Generare i file per VERIF!CO | ✅ | ❌ | ❌ | ❌ | ❌ |
| Vista d’insieme | ✅ | solo numeri operativi | ❌ | ❌ | ❌ |
| Configurare impostazioni e permessi | ✅ | ❌ | ❌ | ❌ | ❌ |
| Area soci (quote, convocazioni, bilanci) | ✅ | ❌ | ❌ | ❌ | ✅ |

*Il simpatizzante entra nell’area riservata con profilo, carrello, preferiti, notizie e newsletter; le sezioni donazioni, rendicontazione, foto riservate, credito solidale e riepilogo annuale si riempiono con la prima donazione, quando diventa sostenitore.*

**Dove si applica il controllo.** Sempre nel backend, in due passaggi:
1. **ruolo e permesso**: una guardia di NestJS controlla, prima di eseguire l’endpoint, che il ruolo sia ammesso e, per il volontario, che l’azione sia abilitata (FR-RUO-01);
2. **proprietà del dato**: il livello applicativo carica il dato solo se appartiene a chi lo chiede. Per esempio, la query dei contenuti di un bambino per un sostenitore include la condizione “esiste un’adozione attiva, o chiusa dopo la data del contenuto, fra questo sostenitore e questo bambino” (FR-VIS-01, FR-ADO-03). Per letterine, disegni e regali la condizione è più stretta: li vede solo chi aveva l’adozione attiva il giorno del caricamento, e solo dopo l’approvazione (FR-LET-01, FR-LET-03). Se la condizione non è soddisfatta la risposta è 404, la stessa di un dato che non esiste: chi prova non scopre se il dato c’è.

Il frontend nasconde i pulsanti non consentiti solo per comodità. Ogni ❌ della matrice ha un test automatico (NFR-07); i dinieghi principali hanno anche un acceptance criteria negativo nel capitolo 5.

## 13.3 L’API esterna

| Servizio esterno | Uso | Se fallisce o è lento… | Timeout / retry |
| --- | --- | --- | --- |
| Stripe | Pagamenti con carta e Satispay; conferme firmate | Il sostenitore vede “Il pagamento non è disponibile, riprova tra poco” e il carrello resta intatto. Se Stripe ha incassato ma la conferma non arriva, il controllo periodico la recupera e la registra una sola volta (SOS-04 AC-04) | 10 s; controllo delle conferme mancanti ogni 15 minuti |
| Brevo | Conferme, ringraziamenti, link di accesso, promemoria | L’operazione va comunque a buon fine; l’email resta in coda nel worker e viene ritentata; dopo 3 tentativi falliti compare una segnalazione nella vista d’insieme (FR-RING-01) | 10 s; nuovi tentativi dopo 1, 5 e 30 minuti |
| Calendario solidale | Fase 1: file CSV caricato ogni mese dall’amministratore. Fase 2: importazione giornaliera delle donazioni | Fase 1: un file non valido viene rifiutato con l’elenco delle righe da correggere, e ricaricarlo non crea doppioni (ogni donazione ha il suo identificativo). Fase 2: l’importazione si ripete la notte successiva senza doppioni; dopo due notti consecutive fallite compare una segnalazione | Fase 2: 10 s; un nuovo tentativo dopo 1 ora |
| Backblaze B2 | Copia notturna cifrata di database e file | Un nuovo tentativo; se fallisce ancora, email all’amministratore e allo sviluppatore, perché senza copia esterna NFR-04 non è rispettato | 30 s per file; un nuovo tentativo dopo 1 ora |
| Bot social (chiama il gestionale) | Invii di foto e testi, domande sui beneficiari | Se il gestionale non risponde, il bot mette l’invio in coda e ritenta ogni 10 minuti (FR-BOT-06); la chiave dell’invio evita i doppioni | Lato bot |

Ogni adattatore verso un servizio esterno ha un tempo massimo, registra l’errore nei log senza dati personali e restituisce al livello applicativo un esito chiaro (riuscito, da ritentare, fallito), così le regole non dipendono dai dettagli del fornitore (cap. 10.3).

## 13.4 Privacy e dati di minori

**Dati che escono verso servizi esterni**

| Servizio | Cosa riceve | Perché | Dove |
| --- | --- | --- | --- |
| Stripe | Nome, email, importo, descrizione della donazione; i dati della carta li raccoglie Stripe e non passano dal gestionale | Pagamento | Stripe Payments Europe (Irlanda) per i clienti europei |
| Brevo | Email, nome, testo del messaggio | Invio delle email | UE (Francia) |
| Backblaze B2 | Solo copie cifrate prima dell’invio: il fornitore non può leggerle | Backup esterno (NFR-04) | Regione europea |
| Anthropic (Claude), tramite il bot | Foto e testi delle storie; nessun dato dei sostenitori | Testi social, lettura del nome del beneficiario, proposta della voce della checklist | Stati Uniti: da coprire con il modulo di consenso e le condizioni contrattuali del fornitore (Allegato F) |
| Meta, tramite il bot | Foto pubbliche e testi pubblicati | Pubblicazione su Facebook e Instagram, solo con il consenso della famiglia alla pubblicazione (FR-CON-01) | UE (Meta Platforms Ireland), con trasferimenti negli Stati Uniti |

**Regole per i dati dei minori**
- Nessuna foto di un bambino è visibile o pubblicabile senza il modulo di consenso della famiglia; il controllo è automatico, anche per il bot (FR-CON-01).
- Le foto non sono mai pubbliche: sono servite solo dall’API, con link firmati che scadono dopo 10 minuti (NFR-08). All’ospite arrivano solo le foto pubbliche, senza possibilità di scaricarle.
- Al sostenitore non arrivano mai cognome né villaggio esatto del bambino; i dati sanitari stanno in una tabella separata, leggibile solo dall’amministratore, e non escono mai dal gestionale (FR-RUO-02).
- Ogni accesso dell’amministratore ai dati sensibili (dati sanitari, moduli, quietanze) è registrato con chi, quando e cosa (NFR-08).
- Nessuna letterina arriva al padrino o al bambino senza l’approvazione dell’amministratore; letterine, disegni e foto dei regali non vanno mai sui social e non passano al nuovo padrino (FR-LET-01, FR-LET-03).

**Base giuridica e conservazione.** Le donazioni e i dati fiscali si trattano per gestire la donazione e per obbligo di legge; newsletter e, in fase 2, comparsa nei post social solo con consenso facoltativo, revocabile dal profilo (FR-REG-01, SOS-09). La prova di ogni consenso è nella tabella `consenso` (cap. 12.1). Tempi di conservazione: NFR-09. Database, file e backup restano nell’Unione europea (VPS a Parigi, cap. 9). La richiesta di cancellazione di un sostenitore cancella o anonimizza i dati non soggetti a obblighi fiscali (SOS-09).

## 13.5 Configurazione e segreti

Configurazioni e segreti vivono in variabili d’ambiente, lette all’avvio e controllate da uno schema (l’applicazione non parte se ne manca una). Nel repository c’è solo `.env.example`, con i nomi delle variabili e valori finti; una scansione dei segreti a ogni push (GitHub Actions) blocca le chiavi finite per sbaglio nel codice (NFR-15).

| Segreto / configurazione | Development | Production |
| --- | --- | --- |
| Connessione al database | PostgreSQL locale in Docker, utente di prova | Database nel container, raggiungibile solo dalla rete interna di Docker; password lunga generata |
| Chiave di firma dei token | Valore di prova nel file `.env` locale | Chiave casuale lunga, solo nel file `.env` del server (permessi 600) |
| Token del bot verso il gestionale | Token di prova, con un bot di prova su Telegram | Token dedicato (DIP-03), rigenerabile dall’amministratore |
| Chiavi di Stripe e segreto del webhook | Chiavi di test (nessun pagamento reale) | Chiavi live dell’account dell’associazione (DIP-13) |
| Chiave API di Brevo | Chiave di prova o invio disattivato (le email finiscono in un log) | Chiave dedicata al gestionale (DIP-05) |
| Token del calendario solidale (fase 2) | Calendario di prova in locale | Token in sola lettura (DIP-18) |
| Chiavi di Backblaze B2 e chiave di cifratura dei backup | Non usate | Solo sul server; la chiave di cifratura anche nel gestore di password dell’associazione |
| Chiave API di Anthropic | Solo nel bot (DIP-04) | Solo nel bot (DIP-04) |

Le credenziali di produzione sono intestate all’associazione e conservate anche nel suo gestore di password, per il passaggio di consegne (NFR-16).

# 14. Qualità architetturale

Deployment e migrazioni sono descritti nel capitolo 16, come nel template.

## 14.1 Organizzazione del codice

Un solo repository (quello di oggi, che contiene già il PRD), organizzato come monorepo con npm workspaces: frontend, backend e tipi condivisi cambiano insieme, con un solo CI e un solo storico.

```text
Gestionale-Effata/
├── apps/
│   ├── api/                      backend NestJS (API e worker, due punti di avvio)
│   │   ├── src/
│   │   │   ├── main.ts           avvio dell’API
│   │   │   ├── worker.ts         avvio del worker
│   │   │   ├── comune/           guardie, errori RFC 9457, paginazione, registro modifiche
│   │   │   └── moduli/
│   │   │       ├── accessi/
│   │   │       ├── sostenitori/
│   │   │       ├── beneficiari/          famiglie, bambini, consensi, contenuti
│   │   │       ├── vetrina/              richieste, voci fisse, carrello
│   │   │       ├── donazioni/            checkout, Stripe, quietanze, crediti
│   │   │       │   ├── presentazione/    controller e DTO
│   │   │       │   ├── applicazione/     servizi, casi d’uso, interfacce (porte)
│   │   │       │   ├── dati/             repository Prisma
│   │   │       │   └── infrastruttura/   adattatore Stripe
│   │   │       ├── interventi/
│   │   │       ├── contabilita/          estratto conto, file VERIF!CO
│   │   │       ├── integrazioni/         API per il bot, import del calendario
│   │   │       ├── report/
│   │   │       ├── impostazioni/
│   │   │       └── notifiche/            email con Brevo
│   │   ├── prisma/               schema e migrazioni
│   │   └── test/                 integrazione ed end-to-end
│   └── web/                      app Ionic + React (PWA)
│       └── src/
│           ├── pagine/           vetrina, area-riservata, cose-da-fare, amministrazione
│           ├── componenti/
│           ├── servizi/          client delle API generato dalla specifica OpenAPI
│           └── traduzioni/       file dei testi (NFR-13)
├── packages/
│   └── condivisi/                tipi e costanti comuni (stati, ruoli, categorie)
├── postman/                      collezione e ambienti
├── docs/                         PRD.md, PRD_allegati.md, DIARIO.md, bot/
├── docker-compose.yml            sviluppo locale
├── docker-compose.prod.yml       produzione
├── .env.example
└── .github/workflows/            CI
```

**Per funzionalità fuori, per livello dentro.** Il backend è diviso prima per modulo di business (gli stessi del capitolo 5.6), poi, dentro ogni modulo, nei quattro livelli del capitolo 10.2. Chi lavora sulle donazioni trova tutto in una cartella, e ogni cartella rispetta la direzione delle dipendenze. Il frontend è diviso per area d’uso, perché le sezioni dei diversi ruoli cambiano indipendentemente.

## 14.2 Dependency inversion e IoC

| Pattern / principio | Dove lo applico | Problema che risolve |
| --- | --- | --- |
| Dependency inversion | Il livello applicativo definisce le interfacce (porte) di ciò che gli serve: `GatewayPagamenti`, `InvioEmail`, `ArchivioFile`, `GeneratorePdf`, `Orologio`, i repository. Stripe, Brevo, il disco, pdfmake e Prisma le implementano | Le regole non dipendono dai fornitori: si cambia fornitore scrivendo un adattatore, e nei test si usano versioni finte |
| IoC / Dependency injection | Il container di NestJS: ogni modulo dichiara quale implementazione corrisponde a ogni interfaccia, e il framework la inietta nei costruttori. Nei test si sostituisce con `overrideProvider` | Nessun `new` sparso nel codice, un solo punto di composizione per modulo; scelto il container integrato di NestJS invece di librerie esterne (awilix, InversifyJS) perché è già parte del framework scelto (cap. 9) |
| Adapter | Un adattatore per ogni servizio esterno (Stripe, Brevo, Backblaze, calendario) | Traduce le risposte del fornitore in esiti del dominio (riuscito, da ritentare, fallito) (cap. 13.3) |
| Repository | Un repository per aggregato (donazioni, bambini, sostenitori…) | Le query stanno in un posto solo; i servizi non conoscono Prisma (cap. 12.6) |
| Guardie e interceptor (cross-cutting) | Guardie globali per autenticazione, ruolo e permesso; interceptor per il registro delle modifiche; filtro globale per gli errori RFC 9457 | Sicurezza ed errori applicati a tutte le route senza ripeterli; una route nuova è protetta per impostazione (NFR-07, NFR-13b) |
| Eventi di dominio | “Donazione confermata”, “credito scaduto”, “prova caricata”, “invio dal bot ricevuto” | I moduli reagiscono senza conoscersi: le notifiche ascoltano le donazioni, non il contrario (cap. 10.3) |
| Macchina a stati | Stati di richiesta, donazione, intervento e adozione, con le transizioni ammesse | Impedisce passaggi non validi (es. una donazione annullata che torna confermata); ogni transizione è un’azione dell’API (cap. 11.1) |
| Coda di lavori (outbox) | Email, elaborazione delle foto, PDF, import del calendario: messi in coda nella stessa transazione del dato che li genera, eseguiti dal worker | Nessuna email persa e nessuna email per un’operazione annullata; il lavoro pesante non rallenta le pagine (NFR-01) |

## 14.3 Testabilità

| Tipo di test | Cosa copre | Strumento |
| --- | --- | --- |
| Unitari | Regole pure e casi d’uso con le porte finte: validazione del codice fiscale, imputazione guidata dalla causale (FR-INT-06), chi paga per primo e credito solidale, scadenza del credito con l’orologio finto, quadrature (NFR-17), abbinamento dell’estratto conto, ricerca filtrata del bot (FR-BOT-05) | Jest |
| Integrazione (API + DB di test) | Endpoint reali su un PostgreSQL vero avviato in un container usa e getta: transazioni, vincoli (una sola adozione attiva), pagamenti simultanei, migrazioni | Jest + Supertest + Testcontainers |
| Autorizzazione (AC negativi) | Per ogni endpoint protetto: utente non autenticato (401), ruolo sbagliato (403), dato di un altro (404) | Jest + Supertest, test generati da una tabella ricavata dalla matrice del cap. 13.2 |
| Collezione Postman | I contratti del cap. 11.2 e un test per ogni AC negativo del capitolo 5 | Postman, eseguita nel CI con Newman |
| End-to-end | I percorsi principali del capitolo 4.2: ospite → registrazione → pagamento con Stripe in modalità test; caricamento di un estratto conto; invio dal bot | Playwright (Chromium) |
| Accessibilità | Pagine dei sostenitori (NFR-10) | axe-core dentro Playwright |
| Carico | Margine di progetto di 100 utenti nello stesso minuto, il doppio del picco, sulla vetrina e sull’area sostenitore (NFR-01, cap. 8.1) | k6, prima del collaudo |

**Sostituire database e servizi esterni.** Stripe, Brevo, Backblaze, calendario e orologio si sostituiscono con implementazioni finte grazie alla dependency injection; per Stripe, nei test end-to-end, si usa la modalità di prova con le carte di test. Il database non si simula: i test di integrazione usano PostgreSQL vero, perché vincoli, transazioni e blocchi sono parte delle regole.

**Soglie.** Il CI blocca la fusione se un test fallisce o se la copertura del livello applicativo scende sotto l’80%. Ogni difetto corretto riceve un test che lo riproduce.

## 14.4 Development e Production

| Aspetto | Development | Production |
| --- | --- | --- |
| Database | PostgreSQL in Docker sul computer dello sviluppatore, con dati di fantasia generati da uno script (mai dati reali, cap. 13.5) | PostgreSQL nel container sulla VPS, raggiungibile solo dalla rete interna di Docker; backup notturno cifrato (NFR-04) |
| Segreti | File `.env` locale con valori di prova | File `.env` solo sul server, permessi limitati; copia nel gestore di password dell’associazione (cap. 13.5) |
| Log e dettaglio errori | Log leggibili e dettagliati; errori con traccia completa | Log strutturati in JSON senza dati personali, conservati 12 mesi (NFR-09); l’utente vede solo il messaggio RFC 9457 |
| Provider AI | Solo nel bot, con un bot di prova | Solo nel bot (cap. 9) |
| Pagamenti | Stripe in modalità test | Stripe live |
| Invio email | Nessun invio reale: le email finiscono in una casella di prova locale (Mailpit) | Brevo |
| Bot Telegram | Bot di test separato, collegato al gestionale di sviluppo | Bot di produzione con il token dedicato (DIP-03) |
| Documentazione API (Swagger UI) | Libera | Visibile solo agli amministratori (cap. 11.4) |
| Calendario solidale | File CSV con dati di prova | File CSV caricato ogni mese; in fase 2 import notturno con token in sola lettura |

Un ambiente di staging separato non è previsto in fase 1, per i limiti del server (cap. 8.3) e del budget (VIN-01): il collaudo avviene in Production con Stripe in modalità test, prima dell’apertura ai sostenitori (cap. 16).

# 15. Dimensionamento e costi

Il dimensionamento parte dal carico del capitolo 8 (picco di 50 utenti nello stesso minuto, prova con 100; circa 5 GB di dati all’anno) e dal vincolo di budget VIN-01 (costi nuovi entro 30 € al mese). I costi sono a carico dell’associazione; gli importi sono stime da verificare sui listini al momento dell’attivazione.

| Componente | Servizio | Taglia (CPU, RAM, storage) | Istanze | Costo mensile stimato |
| --- | --- | --- | --- | --- |
| Frontend, API e worker | Container sulla VPS Hostinger KVM 1 già dell’associazione (cap. 9) | Condivisi: 1 CPU, 4 GB di RAM, 50 GB di disco; il gestionale usa circa 1 GB di RAM (API circa 300 MB, worker circa 150 MB, PostgreSQL circa 400 MB) | 1 per servizio | 0 € in più (la VPS è già pagata per bot e calendario) |
| Database | PostgreSQL 16 in un container sulla stessa VPS | Circa 1 GB il primo anno, circa 3 GB in 5 anni (cap. 8.3) | 1 | 0 € in più |
| Storage dei file (foto, PDF) | Volume sul disco della VPS | Circa 4,5 GB all’anno; 31 GB liberi oggi | 1 | 0 € in più |
| Backup | Backblaze B2, regione europea, copia cifrata e incrementale | Circa 5 GB il primo anno, circa 25 GB in 5 anni | 1 | 0 € entro i primi 10 GB gratuiti, poi pochi centesimi al mese |
| Backup aggiuntivo (facoltativo) | Backup giornalieri di Hostinger | Intera VPS | 1 | 2,99 € |
| API AI | Anthropic, solo nel bot: Haiku 4.5 per nome e checklist (circa 20 invii al giorno, richieste brevi); i testi social con Sonnet sono un costo che il bot ha già oggi | Pagamento a consumo | — | Meno di 5 € in più |
| Servizio email | Brevo, piano gratuito (300 email al giorno) | Conferme, ringraziamenti, link di accesso, promemoria: poche decine al giorno, qualche centinaio nei giorni di picco | 1 | 0 €, da verificare se l’account è condiviso con la newsletter di VERIF!CO (DIP-05) |
| Monitoraggio | UptimeRobot, piano gratuito | Controllo ogni 5 minuti | 1 | 0 € |
| Repository, CI e immagini Docker | GitHub (piano gratuito), GitHub Actions, GitHub Container Registry | Solo le ultime tre versioni delle immagini | — | 0 € |
| Dominio e certificato | effataitalia.it già dell’associazione; sottodominio gestionale; certificati Let’s Encrypt | — | — | 0 € in più |
| **Totale costi nuovi** | | | | **circa 0–8 € al mese**, entro VIN-01 |

I pagamenti con Stripe hanno commissioni per transazione (una percentuale più una quota fissa per pagamento), non un canone: riducono l’importo netto di ogni donazione e sono già oggi un costo dell’associazione per il calendario solidale; in contabilità vanno registrate come previsto in FR-VER-02.

**Strategia di scalabilità.** Verticale e manuale. Con il carico previsto un solo server basta: un’architettura su più server o con scalabilità automatica costerebbe di più senza benefici. Il worker scrive ogni ora disco e memoria occupati e segnala all’amministratore e allo sviluppatore quando superano l’80% per una settimana; a quel punto la VPS si porta al piano superiore (KVM 2: 2 CPU, 8 GB di RAM, 100 GB) da hPanel, con pochi minuti di interruzione di notte. Se a crescere sono solo le foto, l’alternativa è spostare i file su uno storage esterno compatibile S3, che l’archivio dei file permette di fare cambiando solo l’adattatore (cap. 14.2).

**Se la stima si rivela sbagliata.**
- **Il doppio degli utenti nel picco** (100 nello stesso minuto): è il carico già usato per il test di NFR-01, quindi il sistema regge. Se i tempi peggiorano, le risposte della vetrina, uguali per tutti, si mettono in cache per 60 secondi, e si sposta l’invio della newsletter fuori dagli orari di punta; poi si passa a KVM 2.
- **Molti più utenti** (dieci volte tanto): KVM 2 o superiore, e il gestionale su una VPS propria, separata da bot e calendario.
- **La metà degli utenti:** nessuna azione. I costi sono quasi tutti fissi e già sostenuti.
- **Più foto del previsto:** compressione più forte e passaggio dello storage dei file all’esterno, come sopra.

# 16. Piano di deployment

Il gestionale arriva sulla VPS Hostinger dell’associazione come insieme di container Docker, accanto al bot e al calendario e dietro lo stesso Nginx (cap. 9, cap. 10.1).

**Come arriva sul server**
1. Il codice è su GitHub; a ogni push GitHub Actions esegue test, controllo dei segreti e generazione della specifica OpenAPI (cap. 14.3).
2. Un rilascio parte solo quando Andrea crea un tag di versione (es. `v1.2.0`, secondo il versionamento semantico), mai a ogni push. GitHub Actions costruisce le immagini Docker (una per API e worker, una per l’app web) e le pubblica nel GitHub Container Registry.
3. GitHub Actions si collega alla VPS con una chiave SSH dedicata e un utente `deploy` senza privilegi di root, ed esegue lo script di rilascio:
   - backup immediato del database (`pg_dump`);
   - download delle nuove immagini;
   - applicazione delle migrazioni del database (`prisma migrate deploy`) in un container temporaneo;
   - avvio dei nuovi container con `docker compose up -d`;
   - controllo di salute su `GET /api/v1/salute` (API raggiungibile, database e coda dei lavori funzionanti).
4. Se il controllo di salute fallisce, lo script riavvia la versione precedente (le ultime tre immagini restano disponibili) e segnala il problema.

**Raggiungibilità pubblica.** Nel DNS Manager di Hostinger un record punta `gestionale.effataitalia.it` alla VPS; Nginx instrada il sottodominio verso il gestionale, e Certbot ottiene il certificato Let’s Encrypt (NFR-06). PostgreSQL non è mai esposto all’esterno: è raggiungibile solo dalla rete interna di Docker. Sul firewall della VPS restano aperte solo le porte 22, 80 e 443 (Allegato C). Il gestionale non riceve chiamate da Telegram: i webhook di Telegram e di Meta arrivano al bot, che è già dietro Nginx; al gestionale arrivano solo le chiamate dell’app, del bot e le conferme di Stripe.

**Migrazioni del database nel tempo.**
- Ogni modifica dello schema è una migrazione Prisma versionata nel repository, provata prima in sviluppo e nei test di integrazione (cap. 14.3).
- Le migrazioni sono additive in due tempi: prima si aggiunge (nuova colonna o tabella), si rilascia il codice che la usa, e solo in un rilascio successivo si toglie ciò che non serve più. Così la versione precedente funziona ancora in caso di ritorno indietro.
- Se una migrazione fallisce, il rilascio si ferma prima di avviare i nuovi container: resta attiva la versione precedente; se lo schema è rimasto a metà, si ripristina il backup fatto un minuto prima.

**Backup e ripristino** (NFR-04).
- Ogni notte il worker esegue `pg_dump` del database e una copia incrementale del volume dei file; entrambi sono cifrati prima di uscire dal server e inviati a Backblaze B2 (con restic), con 30 copie giornaliere conservate.
- La chiave di cifratura è anche nel gestore di password dell’associazione (cap. 13.5): senza di essa i backup non si leggono.
- Un ripristino completo su un server di prova si esegue prima del collaudo e poi una volta l’anno, misurando il tempo (soglia di 4 ore).

**Fasi di avvio.**
1. **Sviluppo** sul computer di Andrea, con dati di fantasia (cap. 14.4).
2. **Collaudo in Production con accesso limitato** (M6, consegna ITS): gestionale pubblicato ma riservato ad amministratori, volontari e ai collaudatori, con Stripe in modalità test; prova di ripristino, test di carico (NFR-01) e prova con i tre sostenitori sopra i 60 anni (NFR-10).
3. **Prova interna a porta chiusa** (FR-REG-07): con il sì della presidente (DIP-07) si possono usare foto e dati reali con un modulo segnato “DI PROVA”, che non vale come consenso della famiglia. Entrano gli amministratori e, dopo il sì della presidente, pochi volontari di fiducia, scelti per nome dall’amministratore, con l’accesso ospite (FR-REG-05) o con il link diretto (FR-REG-08); niente va sui social o ad altre persone esterne e non si inseriscono informazioni sulla salute. Prima dell’apertura si cancella tutto: schede, foto, moduli e copie di sicurezza. I codici ripartono da 1. Le famiglie rientrano poi con il modulo firmato (DIP-14).
4. **Importazione iniziale** (M7) dei padrini da VERIF!CO e del primo villaggio (FR-STO-01, DIP-16, DIP-17).
5. **Apertura graduale:** Stripe in modalità live, link promozionale e vetrina ai primi sostenitori; poi a tutti. Il gruppo WhatsApp resta attivo durante il passaggio.

**Monitoraggio dopo il rilascio.** UptimeRobot controlla ogni 5 minuti `GET /api/v1/salute` (il servizio risponde) e `GET /api/v1/salute/lavori` (il worker è attivo) e avvisa via email (NFR-03): con il worker fermo il gestionale non può spedire email da solo; il worker segnala disco e memoria oltre l’80% e i backup non riusciti; le anomalie di dati compaiono nella vista d’insieme (NFR-17).

# Terza parte · Tempi e valutazione

Quando sarà pronto e come si capirà che funziona.

# 17. Milestone

Il PRD è stato consegnato il 9 ottobre 2026 e validato il 28 ottobre (v3.0); lo sviluppo è partito subito dopo, come prevede la regola “il codice segue il PRD”. Con la v3.2 (21/12/2026) il piano tiene conto di due fatti: M1 è in ritardo di cinque settimane rispetto al 15/11/2026, e la **consegna del progetto ITS è il 15 aprile 2027**. I traguardi diventano due:

- **consegna ITS (M6):** il gestionale della fase 1 completo, online con accesso limitato e collaudato, con dati di fantasia e Stripe in modalità di prova;
- **apertura all’associazione (M7):** importazione iniziale, Stripe in modalità live e primi sostenitori, dopo la consegna e senza la scadenza d’esame.

Le date si basano su circa 12–15 ore di lavoro a settimana di una sola persona, con una settimana ridotta a Pasqua (28/03/2027). Il ritardo ha consumato il margine: per questo i tagli del capitolo 17.2 sono già applicati.

## 17.1 Milestone

| Milestone | Cosa è pronto (si può provare) | Data prevista | Responsabile |
| --- | --- | --- | --- |
| M0 · PRD consegnato e validato | Questo documento (v2.0), poi le correzioni del docente (v3.0) | Consegna 09/10/2026; validazione entro il 23/10/2026 | Andrea Pavan |
| M1 · Fondamenta | Repository e CI; Docker in sviluppo e sul server; registrazione, accesso, ruoli, permessi dei volontari, verifica in due passaggi, con le schermate dell’app; errori e paginazione uniformi; primo rilascio online con accesso limitato | 17/01/2027 (prima 15/11/2026) | Andrea Pavan |
| M2 · Beneficiari e vetrina | Famiglie, bambini e moduli di consenso; foto e contenuti con link firmati; categorie con listino e checklist, richieste e voci fisse; vetrina con notizie e newsletter, accesso ospite, carrello e preferiti | 07/02/2027 | Andrea Pavan |
| M3 · Donazioni | Pagamento con Stripe (carta e Satispay) e conferme; bonifico con quietanza; chi paga per primo e credito solidale; adozioni con annualità, promemoria del rinnovo e mancati rinnovi; conferme e ringraziamenti con Brevo; area del sostenitore con storico e totale dell’anno | 28/02/2027 | Andrea Pavan |
| M4 · Rendicontazione e bot | Interventi e checklist; prove; “Cose da fare”; API per il bot e collegamento del bot (FR-BOT-01…06) | 21/03/2027 | Andrea Pavan |
| M5 · Vista d’insieme e impostazioni | Conferma a mano dei bonifici; vista d’insieme con numeri e anomalie, ricerca, Scadenze, elenchi esportabili in CSV; impostazioni; email giornaliera delle bozze da approvare | 04/04/2027 | Andrea Pavan |
| M6 · Collaudo e consegna ITS | Test di carico (NFR-01) e prova di ripristino (NFR-04); collaudo con amministratore e volontari; prova con tre sostenitori sopra i 60 anni (NFR-10); letterine dal bambino al padrino (FR-LET-01); correzioni. Dati di fantasia e Stripe in modalità di prova | 15/04/2027 | Andrea Pavan, con l’associazione |
| Extra finale · Contabilità | Importazione dell’estratto conto e abbinamenti; caricamento mensile del file del calendario solidale; file per VERIF!CO (cap. 17.2) | Per ultimo, se resta tempo prima del 15/04/2027; altrimenti dopo la consegna | Andrea Pavan |
| M7 · Online per l’associazione | Importazione iniziale dei padrini da VERIF!CO e degli elenchi per villaggio (AMM-09); il bot smette di raccogliere dati personali (FR-BOT-07); Stripe in modalità live; apertura al primo villaggio e ai primi sostenitori (cap. 16) | Dopo la consegna, da concordare con la presidente (obiettivo: maggio 2027) | Andrea Pavan, presidente |
| Fase 2 | Funzionalità della fase 2, secondo le priorità dell’associazione | Dopo l’apertura | Andrea Pavan |

Prima del rilascio di M1 vanno risolte le dipendenze ancora aperte (cap. 7.3): sicurezza del server (Allegato C) e sottodominio (DIP-06). Prima di M3 serve l’account Stripe in modalità di prova (DIP-13); prima di M4 il token dedicato del bot, l’account Anthropic e le modifiche al bot (DIP-03, DIP-04, DIP-08); prima dell’extra finale l’estratto conto anonimizzato e il tracciato delle anagrafiche (DIP-01, DIP-12); prima di M7 l’esportazione da VERIF!CO, il consenso a usare dati reali e i moduli di consenso del primo villaggio (DIP-16, DIP-07, DIP-14, DIP-17).

## 17.2 Priorità e tagli

Il perimetro della fase 1 e della fase 2 è nel capitolo 1.3: la fase 1 copre tutte le storie del capitolo 5 salvo l’area soci (SOC-01…03) e le parti segnate “fase 2” nelle singole storie.

**Letterine, aggiunte con la v3.20.** La parte dal bambino al padrino (FR-LET-01) entra nella milestone in corso, M6, senza spostare la data di apertura. Le letterine del padrino e i pacchi (FR-LET-02, FR-LET-04) sono in fase 2, dopo l’apertura: toccano la tutela dei minori e si decidono prima con l’associazione (Allegato F).

**Tagli applicati con la v3.2.** Il ritardo di M1 ha superato il margine e la consegna è il 15/04/2027. Queste funzioni passano dalla fase 1 alla fase 2, senza toccare i requisiti obbligatori della traccia:
1. riepilogo mensile su Instagram con i numeri del gestionale (FR-BOT-08);
2. nome del padrino nei post (FR-COM-02): in fase 1 i post non nominano i sostenitori e la casella del consenso non viene mostrata;
3. riepilogo annuale in PDF (SOS-08 AC-02): il sostenitore consulta lo storico e il totale dell’anno a schermo;
4. import automatico del calendario solidale (FR-CAN-03): l’amministratore carica ogni mese il file CSV del calendario;
5. chiusura annuale per le certificazioni (FR-VER-03, AMM-06 AC-08): servirà la prima volta a gennaio 2028;
6. obiettivi annuali e andamento mese per mese (FR-DASH-02, AMM-07 AC-02 e AC-03): la vista d’insieme mostra numeri e anomalie (FR-DASH-01);
7. esportazione in formato Excel: gli elenchi si esportano in CSV, che Excel apre (FR-REP-01).

Restano in fase 1 ma passano a dopo la consegna, prima dell’apertura (M7): l’importazione iniziale da VERIF!CO e degli elenchi per villaggio (AMM-09, FR-STO-01) e la fine della raccolta di dati personali nel bot (FR-BOT-07).

**Extra finale, deciso con la v3.9.** Importazione dell’estratto conto (AMM-04), file mensile del calendario solidale (FR-CAN-03), imputazione delle entrate importate (AMM-05 AC-02, AC-03 e AC-04) e file per VERIF!CO (AMM-06) si sviluppano per ultimi. **Perché:** per un periodo l’associazione continua a registrare le entrate a mano, e questa parte dipende da file che mancano ancora (DIP-01, DIP-12). Nel frattempo l’amministratore conferma a mano i bonifici (AMM-04 AC-10). Le misure che dipendono da questi file (NFR-02, la quadratura con VERIF!CO di NFR-17 e le metriche contabili del capitolo 18) si verificano quando l’extra è pronto.

**Taglio se il nuovo piano slitta ancora.** Nessuna funzione è indicata adesso. I tagli si decidono alla revisione di ogni milestone, sempre senza toccare i requisiti obbligatori della traccia.

# 18. Piano di valutazione

Il gestionale funziona se rispetta i requisiti del capitolo 6 e se riduce davvero il lavoro dell’associazione. Gli obiettivi misurabili confrontano la situazione di oggi con quella dopo l’apertura; il valore di oggi delle ore di inserimento in VERIF!CO si rileva con l’amministratore prima del collaudo, cronometrando l’inserimento di un mese.

| Metrica | Obiettivo | Come la misurate | Quando |
| --- | --- | --- | --- |
| Ore al mese per registrare le entrate in VERIF!CO | –80% rispetto a oggi (valore di oggi rilevato prima del collaudo) | Tempo dell’amministratore, prima e dopo | Primi tre mesi dopo l’apertura |
| Tempo per preparare e caricare i file per VERIF!CO | Meno di 15 minuti al mese | Cronometrato | Primo caricamento reale |
| Donazioni perse o duplicate | 0 | Quadratura fra estratto conto, donazioni confermate e movimenti in VERIF!CO (NFR-17) | Ogni mese |
| Entrate da abbinare a mano | Meno del 10% delle entrate del mese | Riepilogo dell’importazione dell’estratto conto (AMM-04) | Dal terzo mese |
| Nuovi donatori con codice fiscale valido | Almeno il 95% | Vista d’insieme (donatori senza codice fiscale) | Alla chiusura annuale |
| Interventi rendicontati entro 60 giorni dal pagamento; bambini adottati con un aggiornamento negli ultimi 6 mesi | 80% | Vista d’insieme (interventi per stato, aggiornamenti delle schede) | Dopo tre mesi |
| Sostenitori che completano il primo accesso e una donazione senza aiuto | 90% durante il collaudo; i tre sostenitori sopra i 60 anni tutti | Osservazione durante il collaudo (NFR-10) | M6 |
| Ospiti che diventano sostenitori | Nessun obiettivo fisso: il primo anno fa da riferimento | Vista d’insieme (FR-DASH-01) | Ogni mese |
| Requisiti non funzionali | Tutti rispettati | Prove del capitolo 14.3: carico, ripristino, accessibilità, autorizzazioni | Prima della consegna (M6) |
| Soddisfazione di amministratore e volontari | Giudizio di almeno 4 su 5 | Breve questionario dopo un mese d’uso | Un mese dopo l’apertura |

# 19. Acceptance Criteria di questa PRD

Checklist finale del template, verificata sulla versione consegnata.

- [x] Ogni parte rappresentata dal template ha tutte le sezioni richieste, nello stesso ordine, senza saltare nessun punto. Le sezioni aggiunte da noi (gestione delle modifiche, schede informative, rischi, domande di verifica, storico completo, domande all’associazione, fonti, brain dump, modulo di consenso) sono nel file degli allegati.
- [x] Avete deciso tutti i punti che la traccia e gli esempi lasciano aperti: cap. 5.6, con un identificativo FR per ogni decisione. Le domande che dipendono da terzi (commercialista, assistenza VERIF!CO, referente privacy) sono elencate nell’Allegato F; nel PRD c’è una scelta provvisoria oppure il punto è segnato come da definire.
- [x] Ogni requisito non funzionale ha una soglia e una condizione (cap. 6.1).
- [x] Ogni NFR è collegato ad almeno una user story (colonna Storie del cap. 6.1).
- [x] Avete inserito i requisiti impliciti emersi da interviste che avete fatto: quattro interviste all’associazione del 01/10/2026 e una sostenitrice del 04/10/2026 (cap. 6.2).
- [x] Assunzioni, vincoli e dipendenze sono separati e scritti (cap. 7).
- [x] I numeri della stima del carico sono coerenti con l’associazione descritta (cap. 3.1) e con il dimensionamento (cap. 15).
- [x] Ogni scelta tecnica ha almeno un’alternativa scartata e una motivazione (cap. 9).
- [x] La prima parte non contiene scelte tecniche: le tecnologie sono solo nella seconda parte; nella prima restano i fornitori che sono vincoli o dipendenze dell’associazione (VERIF!CO, UniCredit, Stripe, Brevo, Hostinger, Telegram, Anthropic, Meta) e i requisiti trasversali chiesti dalla traccia (NFR-06, 12, 13b, 14, 15).
- [x] Lo storico delle versioni è aggiornato.
- [ ] Aggiuntivo: i riquadri di guida e le note di revisione sono stati cancellati (fatto); il documento sta fra 15 e 25 pagine (non rispettato: il PRD è di circa 67 pagine (A4, corpo 10,5), indice compreso, più 33 pagine di allegati, perché copre tutte le sezioni del template per un cliente reale con pagamenti, contabilità, un sistema esterno e dati di minori; il dettaglio non richiesto dal template è già spostato negli allegati).
