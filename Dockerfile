FROM node:22-bookworm-slim AS build
WORKDIR /app
RUN corepack enable
ARG VITE_APP_ID
ARG VITE_OAUTH_PORTAL_URL
ARG VITE_PUBLIC_URL
ENV VITE_APP_ID=$VITE_APP_ID \
    VITE_OAUTH_PORTAL_URL=$VITE_OAUTH_PORTAL_URL \
    VITE_PUBLIC_URL=$VITE_PUBLIC_URL
COPY package.json pnpm-lock.yaml ./
COPY patches ./patches
RUN pnpm install --frozen-lockfile
COPY . .
RUN pnpm run build

FROM node:22-bookworm-slim AS runtime
ENV NODE_ENV=production PORT=3000
WORKDIR /app
RUN corepack enable \
    && useradd --system --uid 10001 --home-dir /app --shell /usr/sbin/nologin appuser
COPY --from=build --chown=appuser:appuser /app/package.json /app/pnpm-lock.yaml ./
COPY --from=build --chown=appuser:appuser /app/patches ./patches
RUN pnpm install --frozen-lockfile --prod \
    && pnpm store prune
COPY --from=build --chown=appuser:appuser /app/dist ./dist
COPY --from=build --chown=appuser:appuser /app/drizzle ./drizzle
USER appuser
EXPOSE 3000
# /api/ready returns 503 when MySQL is down. /api/health stays 200 with degraded status.
HEALTHCHECK --interval=30s --timeout=5s --start-period=25s --retries=3 \
  CMD node -e "fetch('http://127.0.0.1:'+(process.env.PORT||3000)+'/api/ready').then(r=>process.exit(r.ok?0:1)).catch(()=>process.exit(1))"
CMD ["node", "dist/index.js"]
