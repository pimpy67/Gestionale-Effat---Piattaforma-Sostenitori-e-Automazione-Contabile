#!/usr/bin/env bash
# Accende le copie di sicurezza sul server (NFR-04, PRD cap. 16): scrive le voci COPIE_* nel file .env, riavvia il solo
# worker, fa subito una copia e controlla di poterla rileggere. Se qualcosa non va rimette la configurazione di prima.
# Lo avvia GitHub (Actions > Controllo server > accendi-copie). I valori arrivano dallo standard input, davanti a questo
# script: così non compaiono nell'elenco dei processi. Non li stampa mai.
set -Eeuo pipefail
umask 077
export LC_ALL=C
VOCI=(COPIE_DESTINAZIONE COPIE_PASSWORD COPIE_CHIAVE_ID COPIE_CHIAVE)
cd "${CARTELLA:-/opt/gestionale-effata}"

for v in "${VOCI[@]}"; do [[ -n "${!v:-}" ]] || { echo "Manca $v: non cambio niente." >&2; exit 2; }; done
# Solo caratteri che il file .env non può interpretare a modo suo.
[[ "$COPIE_PASSWORD" =~ ^[A-Za-z0-9_-]{24,}$ ]] || { echo "COPIE_PASSWORD: almeno 24 caratteri, solo lettere, numeri, - e _. Non cambio niente." >&2; exit 2; }
[[ "$COPIE_CHIAVE_ID" =~ ^[A-Za-z0-9]+$ && "$COPIE_CHIAVE" =~ ^[A-Za-z0-9/+=_-]+$ ]] || { echo "Le chiavi hanno caratteri inattesi, forse uno spazio copiato per sbaglio. Non cambio niente." >&2; exit 2; }
[[ "$COPIE_DESTINAZIONE" =~ ^s3:https?://[A-Za-z0-9.:/-]+$ ]] || { echo "COPIE_DESTINAZIONE non valida: non cambio niente." >&2; exit 2; }

exec 9>.rilascio.lock
flock -n 9 || { echo "Un rilascio o un ripristino è in corso." >&2; exit 2; }
VERSIONE="$(<versione-attiva)"
export VERSIONE
compose() { docker compose --env-file .env -f "versioni/$VERSIONE/docker-compose.prod.yml" "$@"; }

PRIMA=".env.prima-di-$(date +%Y%m%d-%H%M%S)"
cp -p .env "$PRIMA"
indietro() {
  trap - ERR
  cat "$PRIMA" >.env
  compose up -d --no-deps worker >/dev/null 2>&1 || true
  echo "Non riuscito: ho rimesso la configurazione di prima. Il gestionale continua a funzionare, le copie restano com'erano." >&3
  exit 1
}
exec 3>&2 # il messaggio di indietro si vede anche se il comando fallito aveva l'uscita chiusa
trap indietro ERR

# Si riscrive lo stesso file: proprietario e permessi restano quelli di prima.
{
  grep -vE '^COPIE_(DESTINAZIONE|PASSWORD|CHIAVE_ID|CHIAVE)=' "$PRIMA"
  for v in "${VOCI[@]}"; do echo "$v=${!v}"; done
} >.env
unset "${VOCI[@]}" # altrimenti Docker userebbe queste invece del file

# Con chiavi sbagliate restic ritenta per molti minuti: qui se ne concede uno. 0 = archivio già creato, 10 = spazio ancora vuoto.
# shellcheck disable=SC2016
compose run --rm -T --no-deps worker sh -c '
  export HOME=/tmp RESTIC_REPOSITORY="$COPIE_DESTINAZIONE" RESTIC_PASSWORD="$COPIE_PASSWORD" AWS_ACCESS_KEY_ID="$COPIE_CHIAVE_ID" AWS_SECRET_ACCESS_KEY="$COPIE_CHIAVE"
  timeout 60 restic cat config --quiet >/dev/null 2>&1; e=$?
  case $e in 0|10) exit 0 ;; 12) echo "La password non è quella di questo archivio." ;; *) echo "Lo spazio non risponde: chiavi, nome o indirizzo sbagliati (codice $e)." ;; esac
  exit 1
' </dev/null 2>/dev/null
echo "Lo spazio risponde e le chiavi sono giuste."
compose up -d --no-deps --wait --wait-timeout 60 worker >/dev/null 2>&1
echo "Voci scritte, worker riavviato."

echo "Prima copia:"
compose run --rm -T worker node dist/copie.js adesso </dev/null
echo "Copie nell'archivio:"
compose run --rm -T worker node dist/copie.js elenco </dev/null

# Si rilegge in una cartella temporanea del container: i dati veri non si toccano.
echo "Rilettura della copia:"
# shellcheck disable=SC2016
compose run --rm -T worker sh -ec '
  export HOME=/tmp RESTIC_REPOSITORY="$COPIE_DESTINAZIONE" RESTIC_PASSWORD="$COPIE_PASSWORD" AWS_ACCESS_KEY_ID="$COPIE_CHIAVE_ID" AWS_SECRET_ACCESS_KEY="$COPIE_CHIAVE"
  restic restore latest --quiet --host gestionale --target /tmp/verifica
  pg_restore --list /tmp/verifica/tmp/effata-copie/database.dump >/tmp/elenco
  tabelle=$(grep -c "TABLE DATA" /tmp/elenco); [ "$tabelle" -gt 0 ]
  cd "/tmp/verifica$CARTELLA_FILE"; find . -type f -exec sha256sum {} + >/tmp/somme
  cd "$CARTELLA_FILE"; [ ! -s /tmp/somme ] || sha256sum --quiet -c /tmp/somme >/dev/null
  echo "Database leggibile ($tabelle tabelle), $(wc -l </tmp/somme) file identici."
' </dev/null
trap - ERR
echo "Copie di sicurezza accese: ogni notte all'1:30. Configurazione di prima: $PRIMA"
