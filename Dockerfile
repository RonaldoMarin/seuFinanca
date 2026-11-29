FROM node:22-slim

WORKDIR /app

RUN apt-get update \
  && apt-get install -y --no-install-recommends ca-certificates openssl sqlite3 \
  && rm -rf /var/lib/apt/lists/*

COPY package.json package-lock.json ./
RUN npm ci

COPY . .

# Build com um banco vazio apenas para satisfazer a coleta de dados do Next.
ENV DATABASE_URL="file:/app/data/dev.db"
RUN mkdir -p /app/data && touch /app/data/dev.db && npm run build

ENV NODE_ENV="production"
ENV DATABASE_URL="file:/data/dev.db"
ENV AUTH_TRUST_HOST="true"
ENV PORT="3000"

RUN chmod +x docker-entrypoint.sh
VOLUME ["/data"]
EXPOSE 3000

ENTRYPOINT ["./docker-entrypoint.sh"]
