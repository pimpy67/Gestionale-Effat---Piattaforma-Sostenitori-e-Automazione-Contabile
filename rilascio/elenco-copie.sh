#!/usr/bin/env bash
# Elenca le copie di sicurezza esterne (NFR-04), in sola lettura: date e numero, nessun dato.
# Lo avvia GitHub (Actions > Controllo server > copie).
set -Eeuo pipefail
cd "${CARTELLA:-/opt/gestionale-effata}"
VERSIONE="$(<versione-attiva)"
export VERSIONE
echo "Ora del server: $(date '+%Y-%m-%d %H:%M %Z')"
docker compose --env-file .env -f "versioni/$VERSIONE/docker-compose.prod.yml" exec -T worker node dist/copie.js elenco </dev/null
