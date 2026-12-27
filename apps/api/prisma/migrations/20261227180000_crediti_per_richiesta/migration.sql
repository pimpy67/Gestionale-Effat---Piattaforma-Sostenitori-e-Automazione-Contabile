-- FR-CAR-02 (PRD 3.7): un credito per ogni richiesta già sostenuta da altri, non più uno solo per donazione.
DROP INDEX "credito_solidale_donazione_id_key";
CREATE INDEX "credito_solidale_donazione_id_idx" ON "credito_solidale"("donazione_id");

-- Ogni credito ricorda la sua quota: con due crediti dello stesso importo non ci si può sbagliare.
ALTER TABLE "credito_solidale" ADD COLUMN "quota_donazione_id" UUID;
UPDATE "credito_solidale" c SET "quota_donazione_id" = (
  SELECT q."id" FROM "quota_donazione" q
  WHERE q."donazione_id" = c."donazione_id" AND q."importo_centesimi" = c."importo_centesimi" AND q."categoria_id" IS NULL
    AND ((c."stato" = 'usato' AND q."richiesta_id" = c."richiesta_utilizzo_id")
      OR (c."stato" <> 'usato' AND q."richiesta_id" IS NULL AND q."intervento_id" IS NULL AND q."annualita_adozione_id" IS NULL))
  ORDER BY q."id" LIMIT 1
);
ALTER TABLE "credito_solidale" ALTER COLUMN "quota_donazione_id" SET NOT NULL;
CREATE UNIQUE INDEX "credito_solidale_quota_donazione_id_key" ON "credito_solidale"("quota_donazione_id");
ALTER TABLE "credito_solidale" ADD CONSTRAINT "credito_solidale_quota_donazione_id_fkey" FOREIGN KEY ("quota_donazione_id") REFERENCES "quota_donazione"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
