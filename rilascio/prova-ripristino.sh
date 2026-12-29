#!/usr/bin/env bash
# Prova completa di copia e ripristino (NFR-04, cap. 14.3 e 16), con dati finti e senza toccare niente di vero:
# un server con i dati fa la copia su uno spazio S3 finto, il server si "perde", uno nuovo e vuoto la ripristina.
# Servono le due immagini:  rilascio/prova-ripristino.sh IMMAGINE_API IMMAGINE_WEB
set -Eeuo pipefail
IMMAGINE_API="${1:?immagine dell API}" IMMAGINE_WEB="${2:?immagine web}"
RADICE="$(cd "$(dirname "$0")/.." && pwd)"
export MSYS_NO_PATHCONV=1 REGISTRO=effata-prova-locale VERSIONE=0.0.1
VECCHIO=effata-prova-vecchio NUOVO=effata-prova-nuovo S3=effata-prova-s3
LAVORO="$(mktemp -d)"
if command -v cygpath >/dev/null; then RADICE="$(cygpath -m "$RADICE")" LAVORO="$(cygpath -m "$LAVORO")"; fi # Git Bash su Windows

passo() { printf '\n== %s\n' "$*"; }
compose() { docker compose --env-file "$LAVORO/.env" -f "$LAVORO/versioni/$VERSIONE/docker-compose.prod.yml" "$@"; }
pulisci() {
  for p in "$VECCHIO" "$NUOVO"; do docker network disconnect "${p}_default" "$S3" >/dev/null 2>&1 || true; COMPOSE_PROJECT_NAME="$p" compose --profile migrazioni down -v >/dev/null 2>&1 || true; done
  docker rm -fv "$S3" >/dev/null 2>&1 || true
  docker image rm "$REGISTRO/gestionale-effata-api:$VERSIONE" "$REGISTRO/gestionale-effata-web:$VERSIONE" >/dev/null 2>&1 || true
  rm -rf "$LAVORO"
}
trap pulisci EXIT
trap "exit 1" INT TERM

mkdir -p "$LAVORO/versioni/$VERSIONE"
cp "$RADICE/docker-compose.prod.yml" "$RADICE/rilascio/ripristina.sh" "$LAVORO/versioni/$VERSIONE/"
docker tag "$IMMAGINE_API" "$REGISTRO/gestionale-effata-api:$VERSIONE"
docker tag "$IMMAGINE_WEB" "$REGISTRO/gestionale-effata-web:$VERSIONE"
if ! command -v flock >/dev/null; then # manca su Windows: qui basta che esista
  mkdir "$LAVORO/bin"; printf "#!/bin/sh\n" >"$LAVORO/bin/flock"; chmod +x "$LAVORO/bin/flock"
  PATH="$(cd "$LAVORO/bin" && pwd):$PATH"
fi
caso() { od -An -N24 -tx1 /dev/urandom | tr -d ' \n'; }
cat >"$LAVORO/.env" <<FINE
POSTGRES_USER=effata
POSTGRES_PASSWORD=$(caso)
POSTGRES_DB=effata
DOMINIO=gestionale.esempio.invalid
JWT_SEGRETO=$(caso)
TOTP_CHIAVE=$(caso)
CHIAVE_LINK_FIRMATI=$(caso)
COPIE_DESTINAZIONE=s3:http://$S3:9000/copie
COPIE_PASSWORD=$(caso)
COPIE_CHIAVE_ID=prova
COPIE_CHIAVE=$(caso)
FINE
CHIAVE_S3="$(sed -n 's/^COPIE_CHIAVE=//p' "$LAVORO/.env")"
docker run -d --name "$S3" rclone/rclone:1.71.0 serve s3 /data --addr :9000 --auth-key "prova,$CHIAVE_S3" >/dev/null
docker exec "$S3" mkdir -p /data/copie # come su Backblaze, lo spazio si crea prima

prepara() { # un server con il database acceso e lo spazio S3 raggiungibile
  export COMPOSE_PROJECT_NAME="$1"
  compose up -d --wait db
  compose up --no-start worker
  docker network connect "$1_default" "$S3"
}
worker() { compose run --rm -T "$@" </dev/null; }
# I dati di tutte le tabelle e i file, in una forma che si può confrontare.
fotografia() {
  # shellcheck disable=SC2016
  compose exec -T db sh -c 'pg_dump -n public --no-owner -U "$POSTGRES_USER" "$POSTGRES_DB"' </dev/null | grep -vE '^\\(un)?restrict |sistema\.server' >"$LAVORO/$1.sql"
  worker worker sh -c 'cd /dati/file && find . -type f -exec sha256sum {} + | sort' >"$LAVORO/$1.file"
}

passo "Un server con i dati"
prepara "$VECCHIO"
worker migrazioni
worker -v "$RADICE/postman:/app/postman:ro" worker node /app/postman/dati-di-prova.cjs /tmp/ambiente.json
# shellcheck disable=SC2016
worker worker sh -c 'mkdir -p "/dati/file/foto/anno 2026" && for i in $(seq 40); do head -c 300000 /dev/urandom >"/dati/file/foto/anno 2026/perché-$i.jpg"; done; echo "contenuto-riconoscibile" >/dati/file/modulo.txt'

passo "Due copie: la seconda manda solo le novità"
worker worker node dist/copie.js adesso
worker worker sh -c 'echo nuova >/dati/file/arrivata-dopo.txt'
worker worker node dist/copie.js adesso
[[ "$(worker worker node dist/copie.js elenco | wc -l)" -ge 1 ]]
peso="$(docker exec "$S3" du -sk /data | cut -f1)"
echo "Archivio: $peso kB per circa 12.000 kB di foto"
[[ "$peso" -lt 18000 ]] || { echo "La seconda copia ha rimandato tutto."; exit 1; }
fotografia prima

passo "La copia è illeggibile per il fornitore"
if docker exec "$S3" grep -rqE 'contenuto-riconoscibile|esempio\.invalid|perché' /data; then echo "Dati in chiaro nell'archivio!"; exit 1; fi

passo "Con la password sbagliata non si legge e non si crea un altro archivio"
for comando in adesso elenco; do
  if worker -e COPIE_PASSWORD=sbagliata worker node dist/copie.js "$comando" 2>/dev/null; then echo "Doveva fallire: $comando"; exit 1; fi
done

passo "Il server si perde: ne parte uno nuovo e vuoto"
docker network disconnect "${VECCHIO}_default" "$S3"
compose --profile migrazioni down -v
prepara "$NUOVO"
CONFERMA=si bash "$LAVORO/versioni/$VERSIONE/ripristina.sh" latest
compose ps --services --status running | sort | tr '\n' ' '
curl -fsS http://127.0.0.1:3300/api/v1/salute
curl -fsS --retry 10 --retry-all-errors --retry-delay 2 http://127.0.0.1:3300/api/v1/salute/lavori # il worker lavora e misura il server
compose logs worker | grep -E 'Disco [0-9]+%, memoria [0-9]+%'

# La copia notturna è pianificata, e la coda le lascia due ore e un secondo tentativo dopo un'ora.
# shellcheck disable=SC2016
regole="$(compose exec -T db sh -c 'psql -At -U "$POSTGRES_USER" "$POSTGRES_DB" -c "select cron, expire_seconds, retry_limit, retry_delay from pgboss.schedule s join pgboss.queue q using (name) where name = \$\$copia-notturna\$\$"' </dev/null)"
[[ "$regole" == "30 1 * * *|7200|1|3600" ]] || { echo "Copia notturna non pianificata bene: $regole"; exit 1; }

passo "Confronto con il server perso"
fotografia dopo
diff "$LAVORO/prima.sql" "$LAVORO/dopo.sql"
diff "$LAVORO/prima.file" "$LAVORO/dopo.file"
grep -q 'Postman' "$LAVORO/dopo.sql"
echo "Database identico ($(wc -l <"$LAVORO/dopo.sql") righe), $(wc -l <"$LAVORO/dopo.file") file identici."

passo "Un ripristino che non riesce non tocca il database"
if CONFERMA=si bash "$LAVORO/versioni/$VERSIONE/ripristina.sh" 00000000 2>/dev/null; then echo "Doveva fallire."; exit 1; fi
fotografia ancora
diff "$LAVORO/dopo.sql" "$LAVORO/ancora.sql"
passo "Prova superata in $SECONDS secondi."
