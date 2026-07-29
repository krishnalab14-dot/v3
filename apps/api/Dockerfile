# ─── Base ──────────────────────────────────────────────────────────────
FROM oven/bun:1.3 AS base
WORKDIR /app

# ─── Install dependencies ──────────────────────────────────────────────
FROM base AS deps
COPY package.json bun.lock ./
COPY apps/api/package.json ./apps/api/package.json
COPY packages/db/package.json ./packages/db/package.json
COPY packages/shared/package.json ./packages/shared/package.json
RUN bun install --frozen-lockfile

# ─── Build ─────────────────────────────────────────────────────────────
FROM base AS build
WORKDIR /app
COPY --from=deps /app/node_modules ./node_modules
COPY . .
RUN bun run --cwd packages/db build 2>/dev/null || true
RUN bun run --cwd apps/api build

# ─── Production ────────────────────────────────────────────────────────
FROM base AS production
WORKDIR /app

RUN apt-get update && apt-get install -y --no-install-recommends \
    ca-certificates \
    && rm -rf /var/lib/apt/lists/*

ENV NODE_ENV=production
ENV API_PORT=3000
ENV API_HOST=0.0.0.0
ENV DATABASE_URL=/app/data/lims.db

COPY --from=build /app/node_modules ./node_modules
COPY --from=build /app/packages ./packages
COPY --from=build /app/apps/api ./apps/api

RUN mkdir -p /app/data

EXPOSE 3000

HEALTHCHECK --interval=30s --timeout=5s --start-period=10s --retries=3 \
  CMD bun -e "fetch('http://localhost:3000/health').then(r => r.json()).then(d => { if(d.status !== 'ok') process.exit(1) }).catch(() => process.exit(1))"

CMD ["bun", "run", "--cwd", "apps/api", "start"]
