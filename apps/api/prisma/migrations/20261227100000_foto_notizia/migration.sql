-- FR-INF-01: una notizia può avere una foto pubblica (viaggio, villaggio, scuola), che non appartiene a un bambino.
ALTER TABLE "notizia" ADD COLUMN "percorso_foto" TEXT;
