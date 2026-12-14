# Production image for Railway (or any Docker host): one container that runs the
# API, the pg-boss workers, and serves the built frontend from the same origin.
# Build from the repo root: `docker build -t helpdesk .`
ARG BUN_VERSION=1.3.14

# ---- frontend: type-check and build the SPA ----
FROM oven/bun:${BUN_VERSION}-slim AS frontend
WORKDIR /app

# core goes in whole before the installs: bun resolves the `file:../core`
# dependency at install time, and an empty core leaves it with no source.
COPY core core
RUN cd core && bun install --frozen-lockfile
COPY frontend/package.json frontend/bun.lock* frontend/
RUN cd frontend && bun install --frozen-lockfile
COPY frontend frontend

# Vite inlines VITE_* at build time. Railway passes service variables to the
# build as args when they are declared here.
ARG VITE_SENTRY_DSN
ARG VITE_SENTRY_TRACES_SAMPLE_RATE
RUN cd frontend && bun run build

# ---- backend: install deps and generate the Prisma client ----
FROM oven/bun:${BUN_VERSION}-slim AS backend
WORKDIR /app

# Prisma's query engine links against OpenSSL; the slim image doesn't ship it,
# and Prisma would otherwise guess the wrong engine build.
RUN apt-get update \
  && apt-get install -y --no-install-recommends openssl ca-certificates \
  && rm -rf /var/lib/apt/lists/*

COPY core core
RUN cd core && bun install --frozen-lockfile --production
# Dev dependencies stay: `prisma` (a devDependency) runs `migrate deploy` in the
# pre-deploy step.
COPY backend/package.json backend/bun.lock* backend/
RUN cd backend && bun install --frozen-lockfile
COPY backend backend
# Generated inside the image so the engine matches this platform, not the
# developer's Windows machine. Never `--no-engine` (see CLAUDE.md).
RUN cd backend && bun run db:generate

COPY --from=frontend /app/frontend/dist frontend/dist

ENV NODE_ENV=production
WORKDIR /app/backend
EXPOSE 3001
# bun directly, not `bun run start`: no wrapper process between Railway's SIGTERM
# and the graceful-shutdown handler that drains in-flight jobs.
CMD ["bun", "--preload=./src/instrument.ts", "run", "src/index.ts"]
