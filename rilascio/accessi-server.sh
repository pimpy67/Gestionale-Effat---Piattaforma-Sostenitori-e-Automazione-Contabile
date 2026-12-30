#!/usr/bin/env bash
# Chi ha spento il server e chi è entrato: sola lettura (PRD cap. 16).
# Il risultato è pubblico come la repository: mai indirizzi IP, nomi di altri utenti o righe intere dei registri.
set -uo pipefail
export LC_ALL=C TZ=Europe/Rome

echo "Acceso dal: $(uptime -s)"
echo
echo "Accensioni, spegnimenti e accessi con terminale (ultimi 30, ora italiana):"
if [ -r /var/log/wtmp ] && command -v last >/dev/null; then
  last -x -w --time-format iso 2>/dev/null | awk '
    $1 ~ /^(runlevel|wtmp)/ || NF < 4 { next }
    {
      t = ""; for (i = 1; i <= NF; i++) if ($i ~ /^20[0-9][0-9]-[0-9][0-9]-[0-9][0-9]T/) { t = $i; break }
      if (t == "") next
      chi = $1 == "reboot" ? "accensione" : $1 == "shutdown" ? "spegnimento" : $1 == "root" ? "accesso di root" : $1 == "deploy" ? "accesso di deploy" : "accesso di un altro utente"
      dove = ($1 == "reboot" || $1 == "shutdown") ? "" : ($2 ~ /^tty/ ? " (console)" : " (da rete)")
      print "  " substr(t, 1, 16) "  " chi dove
      if (++n == 30) exit
    }'
else
  echo "  registro non leggibile"
fi

echo
echo "Tracce di chi ha chiesto lo spegnimento (accensione precedente):"
registro=$(journalctl -b -1 --no-pager -o short-iso 2>/dev/null)
if [ -z "$registro" ]; then
  echo "  registro di sistema non leggibile da questo utente"
else
  cerca() { # etichetta, espressione
    local righe; righe=$(grep -Ei "$2" <<<"$registro")
    if [ -n "$righe" ]; then echo "  SÌ  $1: $(wc -l <<<"$righe") volte, l'ultima $(tail -1 <<<"$righe" | cut -c1-16)"; else echo "  no  $1"; fi
  }
  cerca "tasto di accensione (di solito il fornitore)" 'power key pressed'
  cerca "richiesta del fornitore attraverso QEMU" 'guest-shutdown|hypervisor initiated'
  cerca "comando dato con sudo" 'sudo.*COMMAND=.*(poweroff|shutdown|reboot|halt|init [06])'
  cerca "accesso SSH di root accettato" 'sshd.*Accepted [a-z/-]+ for root '
  cerca "accesso SSH di altri utenti accettato" 'sshd.*Accepted [a-z/-]+ for ([^r]|r[^o])'
fi

echo
echo "Ultima modifica della configurazione SSH:"
for f in /etc/ssh/sshd_config /etc/ssh/sshd_config.d /etc/ssh/sshd_config.d/*.conf; do
  [ -e "$f" ] && echo "  $(stat -c %y "$f" | cut -c1-16)  $f"
done
exit 0
