#!/usr/bin/env bash
# Rilascio sul server (PRD cap. 16). Lo avvia GitHub Actions quando si crea un tag di versione:
#   versioni/1.2.0/rilascia.sh 1.2.0
#
# Cartella sul server:
#   .env                  configurazione e segreti (permessi 600)
#   versione-attiva       numero della versione in funzione
#   versioni/<numero>/    questo script e docker-compose.prod.yml di quella versione
#   copie/                copie del database fatte prima di ogni rilascio
set -Eeuo pipefail
umask 077

NUOVA="${1:?Indica la versione, per esempio: rilascia.sh 1.2.0}"
[[ "$NUOVA" =~ ^[0-9]+\.[0-9]+\.[0-9]+$ ]] || { echo "Versione non valida: $NUOVA" >&2; exit 2; }

cd "$(dirname "$0")/../.."
DA_TENERE=3 # versioni e copie conservate
ATTESA="${ATTESA_SALUTE:-180}"

dice() { echo "[rilascio $NUOVA] $*"; }
# Ogni versione usa il proprio file compose: tornando indietro torna anche la configurazione.
compose() {
  local versione="$1"; shift
  VERSIONE="$versione" docker compose --env-file .env -f "versioni/$versione/docker-compose.prod.yml" "$@"
}

[[ -f .env ]] || { dice "Manca il file .env." >&2; exit 2; }
exec 9>.rilascio.lock
flock -n 9 || { dice "Un altro rilascio è in corso." >&2; exit 2; }

PRECEDENTE=""
[[ -f versione-attiva ]] && PRECEDENTE="$(<versione-attiva)"
dice "Versione in funzione: ${PRECEDENTE:-nessuna}"

# 1. Copia del database. Si scrive in un file provvisorio: una copia a metà non sembra mai buona.
if [[ -n "$PRECEDENTE" ]]; then
  mkdir -p copie
  COPIA="copie/$(date +%Y%m%d-%H%M%S)-prima-di-$NUOVA.dump"
  # Le variabili le legge il container del database, non questo script.
  # shellcheck disable=SC2016
  compose "$PRECEDENTE" exec -T db sh -c 'pg_dump -Fc -U "$POSTGRES_USER" "$POSTGRES_DB"' </dev/null >"$COPIA.parziale"
  compose "$PRECEDENTE" exec -T db pg_restore --list <"$COPIA.parziale" >/dev/null
  mv "$COPIA.parziale" "$COPIA"
  dice "Copia del database: $COPIA"
fi

# 2. Immagini nuove.
compose "$NUOVA" --profile migrazioni pull --quiet

# 3. Migrazioni. Se falliscono ci si ferma qui: la versione precedente non è stata toccata.
if ! compose "$NUOVA" run --rm -T migrazioni </dev/null; then
  dice "Migrazioni fallite: resta attiva la versione ${PRECEDENTE:-nessuna}." >&2
  dice "Se lo schema è rimasto a metà, va ripristinata la copia ${COPIA:-(nessuna)}." >&2
  exit 1
fi

# 4 e 5. Avvio e controllo di salute: --wait aspetta che API, database e app web rispondano.
if ! compose "$NUOVA" up -d --wait --wait-timeout "$ATTESA"; then
  dice "La versione $NUOVA non risponde. Ultime righe del suo log:" >&2
  compose "$NUOVA" logs --tail 30 api web worker >&2 || true
  if [[ -z "$PRECEDENTE" ]]; then
    dice "È il primo rilascio: non c'è una versione a cui tornare." >&2
    exit 1
  fi
  if compose "$PRECEDENTE" up -d --wait --wait-timeout "$ATTESA"; then
    dice "Rimessa in funzione la versione $PRECEDENTE." >&2
  else
    dice "ATTENZIONE: anche la versione $PRECEDENTE non risponde. Serve un intervento." >&2
  fi
  exit 1
fi
echo "$NUOVA" >versione-attiva
dice "In funzione."

# 6. Pulizia: restano le ultime versioni, comprese sempre quella nuova e la precedente.
mapfile -t vecchie < <(find versioni -mindepth 1 -maxdepth 1 -type d -printf '%f\n' | sort -V | head -n "-$DA_TENERE")
for v in "${vecchie[@]}"; do
  [[ "$v" == "$NUOVA" || "$v" == "$PRECEDENTE" ]] && continue
  compose "$v" --profile migrazioni config --images 2>/dev/null | grep gestionale-effata | sort -u | xargs -r docker image rm >/dev/null 2>&1 || true
  rm -rf "versioni/${v:?}"
done
if [[ -d copie ]]; then
  find copie -name '*.dump' -printf '%f\n' | sort | head -n "-$DA_TENERE" | while read -r f; do rm -f "copie/$f"; done
  rm -f copie/*.parziale
fi
