#!/usr/bin/env bash
# Le voci del file .env sul server, prima di pubblicare una versione nuova (PRD cap. 16).
# Non stampa mai i valori. Senza argomenti è SOLA LETTURA; con "aggiungi" crea CHIAVE_LINK_FIRMATI se manca.
#   ssh root@SERVER bash -s < rilascio/configurazione-server.sh
#   ssh root@SERVER bash -s aggiungi < rilascio/configurazione-server.sh
set -euo pipefail
umask 077
export LC_ALL=C
AZIONE="${1:-controlla}"
CARTELLA="${CARTELLA:-/opt/gestionale-effata}"
[[ "$AZIONE" == controlla || "$AZIONE" == aggiungi ]] || { echo "Uso: controlla | aggiungi" >&2; exit 2; }
cd "$CARTELLA" 2>/dev/null || { echo "Non trovo o non posso aprire $CARTELLA" >&2; exit 2; }
[[ -r .env ]] || { echo "Il file .env manca o non è leggibile da questo utente." >&2; exit 2; }

piena() { grep -qE "^$1=[\"']?[^\"'[:space:]]" .env; }
voce() { if piena "$1"; then echo "  presente  $1"; else echo "  MANCA     $1"; fi; }

echo "Versione in funzione: $(cat versione-attiva 2>/dev/null || echo sconosciuta)"
echo "File .env: permessi $(stat -c '%a, di %U, modificato il %y' .env | cut -d. -f1)"
echo "Obbligatorie:"
for v in POSTGRES_USER POSTGRES_PASSWORD POSTGRES_DB DOMINIO JWT_SEGRETO TOTP_CHIAVE CHIAVE_LINK_FIRMATI; do voce "$v"; done
echo "Facoltative (senza, la funzione resta spenta):"
for v in BREVO_CHIAVE_API EMAIL_MITTENTE EMAIL_SVILUPPATORE ASSOCIAZIONE_IBAN ASSOCIAZIONE_INTESTATARIO STRIPE_CHIAVE_SEGRETA COPIE_DESTINAZIONE COPIE_PASSWORD; do voce "$v"; done

if [[ "$AZIONE" == controlla ]]; then
  if [[ $EUID -eq 0 ]]; then
    echo "Accesso SSH:"
    sshd -T 2>/dev/null | grep -E '^(permitrootlogin|passwordauthentication|allowusers) ' | sed 's/^/  /' || true
    for f in /etc/ssh/sshd_config /etc/ssh/sshd_config.d/*.conf /root/.ssh/authorized_keys /home/*/.ssh/authorized_keys; do
      [[ -f "$f" ]] && echo "  $(stat -c '%y' "$f" | cut -d. -f1)  $f"
    done
    echo "Chiavi accettate per root:"
    ssh-keygen -lf /root/.ssh/authorized_keys 2>/dev/null | awk '{print "  "$2" "$3}' || true
    echo "Ultimi avvii e spegnimenti:"
    last -x -n 8 reboot shutdown 2>/dev/null | sed '/^$/d; s/^/  /' || true
  fi
  echo "Solo controllo: non ho cambiato niente."
  exit 0
fi

if grep -q '^CHIAVE_LINK_FIRMATI=' .env; then
  piena CHIAVE_LINK_FIRMATI && { echo "CHIAVE_LINK_FIRMATI c'è già: non cambio niente."; exit 0; }
  echo "CHIAVE_LINK_FIRMATI c'è ma è vuota: va sistemata a mano, non cambio niente." >&2; exit 1
fi
CHIAVE="$(od -An -N32 -tx1 /dev/urandom | tr -d ' \n')"
[[ ${#CHIAVE} -eq 64 ]] || { echo "Non riesco a creare la chiave: non cambio niente." >&2; exit 1; }
COPIA=".env.prima-di-$(date +%Y%m%d-%H%M%S)"
cp -p .env "$COPIA"
# Si aggiunge in fondo allo stesso file: proprietario e permessi restano quelli di prima.
[[ -z "$(tail -c1 .env)" ]] || echo >> .env
echo "CHIAVE_LINK_FIRMATI=$CHIAVE" >> .env
piena CHIAVE_LINK_FIRMATI && echo "Aggiunta CHIAVE_LINK_FIRMATI. Copia di prima: $CARTELLA/$COPIA"
