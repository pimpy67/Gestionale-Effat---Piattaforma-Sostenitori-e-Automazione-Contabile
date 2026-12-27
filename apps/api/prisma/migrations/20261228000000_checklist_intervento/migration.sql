-- La checklist si copia nell'intervento quando nasce (FR-CAT-01): ogni riga di "prova" è una voce richiesta,
-- con il suo nome, ed è completata quando ha almeno un contenuto non nascosto.
ALTER TABLE "prova" ADD COLUMN "nome" TEXT, ADD COLUMN "ordine" INTEGER NOT NULL DEFAULT 0;
UPDATE "prova" p SET "nome" = v."nome", "ordine" = v."ordine" FROM "voce_checklist" v WHERE v."id" = p."voce_checklist_id";
ALTER TABLE "prova" ALTER COLUMN "nome" SET NOT NULL, ALTER COLUMN "voce_checklist_id" DROP NOT NULL;

-- Tolta una voce dalla categoria, la copia negli interventi già pagati resta.
ALTER TABLE "prova" DROP CONSTRAINT "prova_voce_checklist_id_fkey";
ALTER TABLE "prova" ADD CONSTRAINT "prova_voce_checklist_id_fkey" FOREIGN KEY ("voce_checklist_id") REFERENCES "voce_checklist"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- Gli interventi già aperti ricevono la checklist di oggi; senza checklist, la foto della consegna.
INSERT INTO "prova" ("id", "intervento_id", "voce_checklist_id", "nome", "ordine", "aggiornato_il")
SELECT gen_random_uuid(), i."id", v."id", v."nome", v."ordine", now()
FROM "intervento" i JOIN "voce_checklist" v ON v."categoria_id" = i."categoria_id"
WHERE i."stato" <> 'rendicontato'
ON CONFLICT DO NOTHING;
INSERT INTO "prova" ("id", "intervento_id", "nome", "ordine", "aggiornato_il")
SELECT gen_random_uuid(), i."id", 'Foto della consegna', 1, now()
FROM "intervento" i
WHERE i."stato" <> 'rendicontato' AND NOT EXISTS (SELECT 1 FROM "prova" p WHERE p."intervento_id" = i."id");

CREATE UNIQUE INDEX "prova_intervento_id_nome_key" ON "prova"("intervento_id", "nome");
