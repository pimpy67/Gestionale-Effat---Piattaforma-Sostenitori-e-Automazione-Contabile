-- AMM-01 AC-06: l'amministratore può rimandare una bozza al volontario con una nota.
ALTER TABLE "richiesta" ADD COLUMN "nota_rimando" TEXT;

-- Solo una bozza può essere rimandata, e la nota non è vuota.
ALTER TABLE "richiesta" ADD CONSTRAINT "richiesta_nota_rimando_bozza" CHECK ("nota_rimando" IS NULL OR ("stato" = 'bozza' AND "nota_rimando" ~ '\S'));
