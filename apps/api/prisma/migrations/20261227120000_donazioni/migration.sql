-- Donazioni con bonifico, credito solidale e adozioni (M3). Solo colonne nuove: nessun dato si perde.
ALTER TABLE "categoria" ADD COLUMN "adozione" BOOLEAN NOT NULL DEFAULT false;
-- Le adozioni già in elenco si riconoscono dal nome, questa volta sola; poi vale la casella nella scheda.
UPDATE "categoria" SET "adozione" = true WHERE "tipo" = 'richiesta_personale' AND "nome" ILIKE 'adozione%';

ALTER TABLE "donazione" ADD COLUMN "chiave_checkout" TEXT,
ADD COLUMN "regola_accettata_il" TIMESTAMPTZ(6),
ADD COLUMN "promemoria_il" TIMESTAMPTZ(6);
CREATE UNIQUE INDEX "donazione_chiave_checkout_key" ON "donazione"("chiave_checkout");

ALTER TABLE "credito_solidale" ADD COLUMN "ultimo_avviso_il" TIMESTAMPTZ(6);
