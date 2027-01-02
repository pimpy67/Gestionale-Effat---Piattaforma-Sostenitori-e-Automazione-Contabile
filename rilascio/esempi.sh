#!/usr/bin/env bash
# Mette o toglie gli esempi inventati della prova interna (apps/api/src/esempi.ts). Lo avvia GitHub (Actions > Controllo server).
# Prima fa una copia del database sul server, come un rilascio. Il risultato contiene solo numeri.
set -Eeuo pipefail
umask 077
cd "${CARTELLA:-/opt/gestionale-effata}"
case "${1:-}" in esempi) comando=inserisci ;; togli-esempi) comando=elimina ;; *) echo "Uso: esempi | togli-esempi" >&2; exit 2 ;; esac
VERSIONE="$(<versione-attiva)"
export VERSIONE
compose() { docker compose --env-file .env -f "versioni/$VERSIONE/docker-compose.prod.yml" "$@"; }
mkdir -p copie
COPIA="copie/$(date +%Y%m%d-%H%M%S)-prima-di-$1.dump"
# Le variabili le legge il container del database, non questo script.
# shellcheck disable=SC2016
compose exec -T db sh -c 'pg_dump -Fc -U "$POSTGRES_USER" "$POSTGRES_DB"' </dev/null >"$COPIA.parziale"
compose exec -T db pg_restore --list <"$COPIA.parziale" >/dev/null
mv "$COPIA.parziale" "$COPIA"
echo "Copia del database: $COPIA"
compose exec -T api node dist/esempi.js "$comando" </dev/null
