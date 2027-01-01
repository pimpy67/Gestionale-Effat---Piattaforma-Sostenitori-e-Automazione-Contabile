-- Foto, frase e "in evidenza" delle categorie (FR-CAT-02).
ALTER TABLE "categoria" ADD COLUMN "frase" TEXT,
ADD COLUMN "percorso_foto" TEXT,
ADD COLUMN "in_evidenza_fino_al" DATE;
