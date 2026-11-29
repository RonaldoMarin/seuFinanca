#!/usr/bin/env bash
# Restaura um backup para o DATABASE_URL configurado. Pare o app antes.
set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
RAW="${DATABASE_URL:-file:./dev.db}"
SRC="${1:-}"

case "$RAW" in
  file:/*) DB="${RAW#file:}" ;;
  file:*) DB="$ROOT/${RAW#file:}" ;;
  *) echo "DATABASE_URL precisa ser SQLite (file:...)." >&2; exit 1 ;;
esac

if [ -z "$SRC" ] || [ ! -f "$SRC" ]; then
  echo "Uso: bash scripts/restore.sh <arquivo-de-backup.db>" >&2
  exit 1
fi

mkdir -p "$(dirname "$DB")"
if [ -f "$DB" ]; then
  SAFETY="$DB.before-restore-$(date +%Y%m%d-%H%M%S)"
  cp "$DB" "$SAFETY"
  echo "Cópia de segurança do atual: $SAFETY"
fi

cp "$SRC" "$DB"
echo "Banco restaurado: $DB"
