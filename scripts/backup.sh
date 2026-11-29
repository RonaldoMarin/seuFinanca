#!/usr/bin/env bash
# Backup completo do SQLite. Use com a aplicação parada ou sem escritas.
set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
RAW="${DATABASE_URL:-file:./dev.db}"

case "$RAW" in
  file:/*) DB="${RAW#file:}" ;;
  file:*) DB="$ROOT/${RAW#file:}" ;;
  *) echo "DATABASE_URL precisa ser SQLite (file:...)." >&2; exit 1 ;;
esac

if [ ! -f "$DB" ]; then
  echo "Banco não encontrado: $DB" >&2
  exit 1
fi

mkdir -p "$ROOT/backups"
DEST="$ROOT/backups/$(date +%Y-%m-%d-%H%M%S).db"

if command -v sqlite3 >/dev/null 2>&1; then
  sqlite3 "$DB" ".backup '$DEST'"
else
  cp "$DB" "$DEST"
  echo "Aviso: sqlite3 não encontrado; cópia direta do arquivo." >&2
fi

echo "Backup criado: $DEST"
