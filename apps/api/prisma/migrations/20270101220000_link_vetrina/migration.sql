-- Link diretto alla vetrina, senza email (FR-REG-08).
CREATE TABLE "link_vetrina" (
    "id" UUID NOT NULL,
    "hash_token" TEXT NOT NULL,
    "scade_il" TIMESTAMPTZ(6) NOT NULL,
    "creato_da_id" UUID NOT NULL,
    "creato_il" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "aggiornato_il" TIMESTAMPTZ(6) NOT NULL,
    CONSTRAINT "link_vetrina_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "link_vetrina_hash_token_key" ON "link_vetrina"("hash_token");
ALTER TABLE "link_vetrina" ADD CONSTRAINT "link_vetrina_creato_da_id_fkey" FOREIGN KEY ("creato_da_id") REFERENCES "utente"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "ospite" ADD COLUMN "link_vetrina_id" UUID,
ALTER COLUMN "email" DROP NOT NULL,
ALTER COLUMN "informativa_versione" DROP NOT NULL,
ALTER COLUMN "informativa_letta_il" DROP NOT NULL;
CREATE INDEX "ospite_link_vetrina_id_idx" ON "ospite"("link_vetrina_id");
ALTER TABLE "ospite" ADD CONSTRAINT "ospite_link_vetrina_id_fkey" FOREIGN KEY ("link_vetrina_id") REFERENCES "link_vetrina"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- Senza link servono email e presa visione dell'informativa, come prima (FR-REG-05).
ALTER TABLE "ospite" ADD CONSTRAINT "ospite_email_o_link" CHECK ("link_vetrina_id" IS NOT NULL OR num_nonnulls("email", "informativa_versione", "informativa_letta_il") = 3);
