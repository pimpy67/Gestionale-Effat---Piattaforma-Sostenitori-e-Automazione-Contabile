# Immagine dell'app web (PRD cap. 9 e 16).
# Si costruisce dalla radice della repository, perché il monorepo ha un solo package-lock.json:
#   docker build -f apps/web/Dockerfile -t effata-web .

# ── Compilazione: controllo dei tipi e file definitivi per il browser ──
FROM node:24-bookworm-slim AS compilazione
WORKDIR /app
# Solo gli elenchi delle dipendenze: finché non cambiano, Docker riusa l'installazione già fatta.
COPY package.json package-lock.json ./
COPY apps/api/package.json apps/api/
COPY apps/web/package.json apps/web/
RUN --mount=type=cache,target=/root/.npm npm ci --workspace apps/web --no-audit --no-fund
COPY apps/web apps/web
RUN npm run build --workspace apps/web

# ── Immagine finale: solo nginx e i file pronti, senza Node e senza codice sorgente ──
# Versione "unprivileged": nginx non gira mai come root e ascolta sulla porta 8080.
FROM nginxinc/nginx-unprivileged:stable-alpine AS finale
COPY apps/web/nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=compilazione /app/apps/web/dist /usr/share/nginx/html
EXPOSE 8080
