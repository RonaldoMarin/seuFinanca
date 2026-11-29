#!/bin/sh
set -e

mkdir -p /data

echo "Aplicando migrations..."
npx prisma migrate deploy

echo "Garantindo seed obrigatório..."
npm run seed

if [ "${SEED_DEMO:-0}" = "1" ]; then
  echo "Carregando dados de demonstração..."
  npm run seed:demo
fi

echo "Iniciando seuFinança na porta ${PORT:-3000}..."
exec npm start
