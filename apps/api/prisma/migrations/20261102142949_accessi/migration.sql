-- Modulo degli accessi (PRD v3.1, cap. 12.1 e 13.1): sessioni, link monouso,
-- nome e cognome dell'utente, conferma dell'email, verifica in due passaggi e blocco temporaneo.
-- CreateEnum
CREATE TYPE "ScopoToken" AS ENUM ('conferma_email', 'recupero_password', 'accesso_ospite', 'cambio_email');

-- AlterTable
ALTER TABLE "email_inviata" ADD COLUMN     "utente_id" UUID;

-- AlterTable
ALTER TABLE "utente" ADD COLUMN     "bloccato_fino_al" TIMESTAMPTZ(6),
ADD COLUMN     "cognome" TEXT NOT NULL DEFAULT '',
ADD COLUMN     "email_confermata_il" TIMESTAMPTZ(6),
ADD COLUMN     "nome" TEXT NOT NULL DEFAULT '',
ADD COLUMN     "tentativi_falliti" INTEGER NOT NULL DEFAULT 0,
ADD COLUMN     "totp_attivato_il" TIMESTAMPTZ(6);

-- CreateTable
CREATE TABLE "sessione" (
    "id" UUID NOT NULL,
    "utente_id" UUID,
    "ospite_id" UUID,
    "hash_token" TEXT NOT NULL,
    "famiglia" UUID NOT NULL,
    "scade_il" TIMESTAMPTZ(6) NOT NULL,
    "usato_il" TIMESTAMPTZ(6),
    "revocato_il" TIMESTAMPTZ(6),
    "creato_il" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "aggiornato_il" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "sessione_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "token_monouso" (
    "id" UUID NOT NULL,
    "utente_id" UUID,
    "ospite_id" UUID,
    "scopo" "ScopoToken" NOT NULL,
    "hash_token" TEXT NOT NULL,
    "nuova_email" TEXT,
    "scade_il" TIMESTAMPTZ(6) NOT NULL,
    "usato_il" TIMESTAMPTZ(6),
    "creato_il" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "aggiornato_il" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "token_monouso_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "sessione_hash_token_key" ON "sessione"("hash_token");

-- CreateIndex
CREATE INDEX "sessione_famiglia_idx" ON "sessione"("famiglia");

-- CreateIndex
CREATE INDEX "sessione_utente_id_idx" ON "sessione"("utente_id");

-- CreateIndex
CREATE UNIQUE INDEX "token_monouso_hash_token_key" ON "token_monouso"("hash_token");

-- AddForeignKey
ALTER TABLE "sessione" ADD CONSTRAINT "sessione_utente_id_fkey" FOREIGN KEY ("utente_id") REFERENCES "utente"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "sessione" ADD CONSTRAINT "sessione_ospite_id_fkey" FOREIGN KEY ("ospite_id") REFERENCES "ospite"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "token_monouso" ADD CONSTRAINT "token_monouso_utente_id_fkey" FOREIGN KEY ("utente_id") REFERENCES "utente"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "token_monouso" ADD CONSTRAINT "token_monouso_ospite_id_fkey" FOREIGN KEY ("ospite_id") REFERENCES "ospite"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "email_inviata" ADD CONSTRAINT "email_inviata_utente_id_fkey" FOREIGN KEY ("utente_id") REFERENCES "utente"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- =============================================================
-- Vincoli che Prisma non sa esprimere (PRD v3.1, cap. 12)
-- =============================================================

-- Nome e cognome sono obbligatori: il valore vuoto serve solo alle righe già presenti.
ALTER TABLE "utente" ALTER COLUMN "nome" DROP DEFAULT;
ALTER TABLE "utente" ALTER COLUMN "cognome" DROP DEFAULT;

-- L'email si confronta sempre in minuscolo, così non nascono doppioni (FR-SEC-01).
ALTER TABLE "utente" ADD CONSTRAINT "utente_email_minuscola" CHECK ("email" = lower("email"));
ALTER TABLE "utente" ADD CONSTRAINT "utente_tentativi_non_negativi" CHECK ("tentativi_falliti" >= 0);

-- Uno e un solo titolare
ALTER TABLE "sessione"      ADD CONSTRAINT "sessione_un_titolare"      CHECK (num_nonnulls("utente_id", "ospite_id") = 1);
ALTER TABLE "token_monouso" ADD CONSTRAINT "token_un_titolare"         CHECK (num_nonnulls("utente_id", "ospite_id") = 1);
ALTER TABLE "token_monouso" ADD CONSTRAINT "token_nuova_email"         CHECK (("scopo" = 'cambio_email') = ("nuova_email" IS NOT NULL));
ALTER TABLE "email_inviata" DROP CONSTRAINT "email_un_destinatario";
ALTER TABLE "email_inviata" ADD CONSTRAINT "email_un_destinatario"     CHECK (num_nonnulls("utente_id", "sostenitore_id", "ospite_id") = 1);
