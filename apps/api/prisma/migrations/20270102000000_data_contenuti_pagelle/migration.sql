-- Data vera di foto, notizie e pagelle, e dati della pagella (FR-FOTO-02).
-- I contenuti già presenti partono dal giorno in cui sono stati caricati, in Italia.
ALTER TABLE "contenuto" ADD COLUMN "data" DATE;
UPDATE "contenuto" SET "data" = ("creato_il" AT TIME ZONE 'Europe/Rome')::date;
ALTER TABLE "contenuto" ALTER COLUMN "data" SET NOT NULL,
ALTER COLUMN "data" SET DEFAULT (now() AT TIME ZONE 'Europe/Rome')::date;

CREATE TABLE "pagella" (
    "id" UUID NOT NULL,
    "contenuto_id" UUID NOT NULL,
    "anno" INTEGER NOT NULL,
    "trimestre" INTEGER NOT NULL,
    "classe" TEXT,
    "posizione" INTEGER,
    "alunni" INTEGER,
    "commento" TEXT,
    "creato_il" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "aggiornato_il" TIMESTAMPTZ(6) NOT NULL,
    CONSTRAINT "pagella_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "pagella_trimestre" CHECK ("trimestre" BETWEEN 1 AND 3)
);
CREATE UNIQUE INDEX "pagella_contenuto_id_key" ON "pagella"("contenuto_id");
ALTER TABLE "pagella" ADD CONSTRAINT "pagella_contenuto_id_fkey" FOREIGN KEY ("contenuto_id") REFERENCES "contenuto"("id") ON DELETE CASCADE ON UPDATE CASCADE;

CREATE TABLE "voto_pagella" (
    "id" UUID NOT NULL,
    "pagella_id" UUID NOT NULL,
    "materia" TEXT NOT NULL,
    "voto" INTEGER NOT NULL,
    "massimo" INTEGER NOT NULL,
    "ordine" INTEGER NOT NULL,
    "creato_il" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "aggiornato_il" TIMESTAMPTZ(6) NOT NULL,
    CONSTRAINT "voto_pagella_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "voto_pagella_voto" CHECK ("voto" BETWEEN 0 AND "massimo")
);
CREATE UNIQUE INDEX "voto_pagella_pagella_id_ordine_key" ON "voto_pagella"("pagella_id", "ordine");
ALTER TABLE "voto_pagella" ADD CONSTRAINT "voto_pagella_pagella_id_fkey" FOREIGN KEY ("pagella_id") REFERENCES "pagella"("id") ON DELETE CASCADE ON UPDATE CASCADE;
