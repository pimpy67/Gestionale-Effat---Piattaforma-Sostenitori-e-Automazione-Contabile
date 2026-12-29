#!/usr/bin/env bash
# Ripristino da una copia di sicurezza (NFR-04, PRD cap. 16). Sostituisce i dati del gestionale su questo server.
#   versioni/1.2.0/ripristina.sh elenco            le copie disponibili
#   versioni/1.2.0/ripristina.sh latest            l'ultima copia
#   versioni/1.2.0/ripristina.sh 3f2a91bc          una copia dell'elenco
#   versioni/1.2.0/ripristina.sh latest --prova    server di prova: il worker resta spento, così non manda
#                                                  email alle persone e non scrive copie nell'archivio vero
#
# Server nuovo: servono Docker, la cartella con versioni/<numero>/ e il file .env con gli stessi segreti di prima
# (sono nel gestore di password). Senza COPIE_PASSWORD la copia non si legge; con una TOTP_CHIAVE diversa
# gli amministratori non riescono più a entrare con il codice a tempo.
set -Eeuo pipefail
umask 077

COPIA="${1:?Indica elenco, latest o il codice di una copia}"
PROVA="${2:-}"
[[ -z "$PROVA" || "$PROVA" == "--prova" ]] || { echo "Opzione non valida: $PROVA" >&2; exit 2; }
cd "$(dirname "$0")"
VERSIONE="$(basename "$PWD")"
export VERSIONE
cd ../..

dice() { echo "[ripristino] $*"; }
compose() { docker compose --env-file .env -f "versioni/$VERSIONE/docker-compose.prod.yml" "$@"; }
copie() { compose run --rm -T worker node dist/copie.js "$@" </dev/null; }

[[ -f .env ]] || { dice "Manca il file .env." >&2; exit 2; }
if [[ "$COPIA" == "elenco" ]]; then copie elenco; exit; fi

# Lo stesso blocco del rilascio: mai le due cose insieme.
exec 9>.rilascio.lock
flock -n 9 || { dice "Un rilascio o un ripristino è in corso." >&2; exit 2; }

if [[ "${CONFERMA:-}" != "si" ]]; then
  read -rp "I dati di questo server saranno sostituiti con quelli della copia \"$COPIA\". Scrivi RIPRISTINA: " risposta
  [[ "$risposta" == "RIPRISTINA" ]] || { dice "Annullato: niente è cambiato."; exit 1; }
fi

INIZIO=$SECONDS
# Il database si sostituisce in un colpo solo: se qualcosa va storto resta quello di prima.
trap 'dice "Ripristino non riuscito: il gestionale resta spento. Il database è quello di prima se si è fermato durante la lettura della copia." >&2' ERR
compose stop api worker web
copie ripristina "$COPIA"
compose run --rm -T migrazioni </dev/null # la copia può essere di una versione precedente
if [[ "$PROVA" == "--prova" ]]; then compose up -d --wait --wait-timeout 180 api web; else compose up -d --wait --wait-timeout 180; fi
echo "$VERSIONE" >versione-attiva
dice "Riuscito in $(((SECONDS - INIZIO + 59) / 60)) minuti. Ora controlla dal sito che i dati ci siano."
