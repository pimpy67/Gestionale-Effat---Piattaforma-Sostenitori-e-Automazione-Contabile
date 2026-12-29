# Immagine dell'API e del worker (PRD cap. 14.1 e 16): stesso codice, due punti di avvio.
# Si costruisce dalla radice della repository, perché il monorepo ha un solo package-lock.json:
#   docker build -f apps/api/Dockerfile -t effata-api .
#
# Con la stessa immagine si avviano:
#   API         (predefinito)  node dist/main.js
#   worker                     node dist/worker.js
#   migrazioni                 npx prisma migrate deploy   (container temporaneo, cap. 16)

# ── Base: Node 24 come nella CI, OpenSSL per Prisma, tini per l'arresto pulito ──
FROM node:24-bookworm-slim AS base
RUN apt-get update \
  && apt-get install -y --no-install-recommends openssl tini \
  && rm -rf /var/lib/apt/lists/*
WORKDIR /app
# Solo gli elenchi delle dipendenze: finché non cambiano, Docker riusa l'installazione già fatta.
COPY package.json package-lock.json ./
COPY apps/api/package.json apps/api/
COPY apps/web/package.json apps/web/

# ── Compilazione: tutte le dipendenze, poi da TypeScript a JavaScript ──
FROM base AS compilazione
RUN --mount=type=cache,target=/root/.npm npm ci --workspace apps/api --no-audit --no-fund
COPY apps/api apps/api
WORKDIR /app/apps/api
RUN npx prisma generate && npm run build

# ── Dipendenze di produzione: senza strumenti di sviluppo e di test ──
FROM base AS dipendenze
RUN --mount=type=cache,target=/root/.npm npm ci --workspace apps/api --omit=dev --no-audit --no-fund
COPY apps/api/prisma apps/api/prisma
COPY apps/api/prisma.config.ts apps/api/
RUN cd apps/api && npx prisma generate

# ── Immagine finale: solo quello che serve per funzionare ──
FROM base AS finale
ENV NODE_ENV=production
# Copie di sicurezza (NFR-04): pg_dump della stessa versione del database, dai pacchetti ufficiali di PostgreSQL, e restic.
RUN apt-get update \
  && apt-get install -y --no-install-recommends ca-certificates postgresql-common \
  && /usr/share/postgresql-common/pgdg/apt.postgresql.org.sh -y \
  && apt-get install -y --no-install-recommends postgresql-client-16 \
  && rm -rf /var/lib/apt/lists/*
COPY --from=restic/restic:0.18.1 /usr/bin/restic /usr/local/bin/restic
COPY --from=dipendenze /app/node_modules ./node_modules
COPY --from=dipendenze /app/apps/api ./apps/api
COPY --from=compilazione /app/apps/api/dist ./apps/api/dist
WORKDIR /app/apps/api
# Il volume dei file nasce con il proprietario di questa cartella: senza, il programma non potrebbe scriverci.
RUN mkdir -p /dati/file && chown -R node:node /dati && chmod 700 /dati/file
# Mai come root: se qualcuno entrasse nel programma, non potrebbe modificarne i file.
USER node
EXPOSE 3000
# tini riceve lo "stop" di Docker e lo passa a Node, che chiude bene le connessioni.
ENTRYPOINT ["tini", "--"]
CMD ["node", "dist/main.js"]
