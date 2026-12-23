#!/usr/bin/env bash
# Fotografia del server prima del primo rilascio (PRD cap. 16, RIS-15). SOLA LETTURA: non installa,
# non modifica e non riavvia niente. Non stampa variabili d'ambiente, chiavi, password o email.
#   ssh root@SERVER bash -s < rilascio/controlla-server.sh > risultato.txt
set -u
export LC_ALL=C
titolo() { printf '\n=== %s ===\n' "$1"; }
senza_segreti() { sed -E 's/[[:alnum:]._%+-]+@[[:alnum:].-]+/[email]/g; s/((token|secret|password|passwd|apikey|api_key|users)[^=: ]*[=:] *).*/\1[nascosto]/I'; }

titolo "Sistema"
(. /etc/os-release && echo "$PRETTY_NAME"); uname -r; uptime
echo "CPU: $(nproc)"; free -m; df -h /; timedatectl show -p Timezone -p NTPSynchronized 2>/dev/null
[ -f /var/run/reboot-required ] && echo "Serve un riavvio per gli aggiornamenti"
echo "Aggiornamenti in attesa: $(apt list --upgradable 2>/dev/null | grep -c upgradable)"
echo "Aggiornamenti automatici: $(systemctl is-enabled unattended-upgrades 2>/dev/null || echo no)"

titolo "Porte in ascolto"
ss -tulnH 2>/dev/null | awk '{print $1, $5}' | sort -u

titolo "Firewall"
if command -v ufw >/dev/null; then ufw status verbose; else echo "ufw non installato"; fi
# Le porte pubblicate da Docker passano davanti a ufw: contano queste regole.
iptables -S DOCKER-USER 2>/dev/null
echo "fail2ban: $(systemctl is-active fail2ban 2>/dev/null || true)"

titolo "Accesso SSH"
sshd -T 2>/dev/null | grep -E '^(port|permitrootlogin|passwordauthentication|kbdinteractiveauthentication|pubkeyauthentication|allowusers|allowgroups) '
echo "Utenti che possono entrare:"; awk -F: '($3==0||$3>=1000)&&$7!~/(nologin|false)$/{print "  "$1" (uid "$3")"}' /etc/passwd
for casa in /root /home/*; do
  [ -f "$casa/.ssh/authorized_keys" ] && echo "  chiavi in $casa: $(grep -cE '^[^#]*(ssh-|ecdsa-|sk-)' "$casa/.ssh/authorized_keys")"
done
echo "Gruppo docker: $(getent group docker | cut -d: -f4)"

titolo "Docker"
docker --version 2>/dev/null || { echo "Docker assente o non accessibile"; exit 0; }
docker compose version 2>/dev/null
docker ps -a --format 'table {{.Names}}\t{{.Image}}\t{{.Status}}\t{{.Ports}}'
docker compose ls 2>/dev/null
docker network ls --format '{{.Name}} ({{.Driver}})'
docker system df
docker stats --no-stream --format 'table {{.Name}}\t{{.CPUPerc}}\t{{.MemUsage}}'

titolo "Traefik"
for id in $(docker ps -q); do
  docker inspect -f '{{.Name}} {{.Config.Image}}' "$id" | grep -qi traefik || continue
  docker inspect -f 'container {{.Name}}  immagine {{.Config.Image}}  rete {{.HostConfig.NetworkMode}}' "$id"
  docker inspect -f '{{range $n, $_ := .NetworkSettings.Networks}}collegato a: {{$n}}{{"\n"}}{{end}}' "$id"
  echo "Opzioni di avvio:"; docker inspect -f '{{range .Args}}{{println .}}{{end}}' "$id" | senza_segreti
  echo "File montati:"; docker inspect -f '{{range .Mounts}}{{.Source}} -> {{.Destination}}{{"\n"}}{{end}}' "$id"
  docker inspect -f '{{range .Mounts}}{{println .Source}}{{end}}' "$id" | while read -r origine; do
    find "$origine" -maxdepth 2 -type f \( -name '*.yml' -o -name '*.yaml' -o -name '*.toml' \) 2>/dev/null | while read -r f; do
      echo "--- $f"; senza_segreti <"$f"
    done
  done
done
echo "Etichette Traefik degli altri container:"
for id in $(docker ps -q); do
  docker inspect -f '{{$n := .Name}}{{range $k, $v := .Config.Labels}}{{$n}} {{$k}}={{$v}}{{"\n"}}{{end}}' "$id" | grep ' traefik\.' | senza_segreti
done

titolo "Fine"
