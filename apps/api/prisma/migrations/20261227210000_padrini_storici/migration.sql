-- AMM-09: un padrino storico può non avere un'email (ASS-04). Resta unica fra quelle presenti.
ALTER TABLE "sostenitore" ALTER COLUMN "email" DROP NOT NULL;
