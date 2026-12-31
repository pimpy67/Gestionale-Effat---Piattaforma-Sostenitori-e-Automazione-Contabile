-- I capitoli di imputazione del PRD (FR-INT-02): senza, in un'installazione nuova non si può creare
-- nessuna categoria. Un capitolo che esiste già resta com'è.
INSERT INTO "capitolo" ("id", "nome", "id_progetto_verifico", "aggiornato_il") VALUES
  (gen_random_uuid(), 'Adozioni scolastiche', '215.020.01', now()),
  (gen_random_uuid(), 'Casa struttura', '215.020.02', now()),
  (gen_random_uuid(), 'Aiuto famiglie in difficoltà', '215.020.03', now()),
  (gen_random_uuid(), 'Cure ospedaliere', '215.020.04', now()),
  (gen_random_uuid(), 'Gestione casa famiglia Effatà', NULL, now()), -- progetto da definire (Allegato F)
  (gen_random_uuid(), 'Cassa sostegno Effatà', NULL, now()) -- progetto da definire (Allegato F)
ON CONFLICT ("nome") DO NOTHING;
