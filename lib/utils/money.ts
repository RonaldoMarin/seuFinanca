const brl = new Intl.NumberFormat("pt-BR", {
  style: "currency",
  currency: "BRL",
});

const brlCompact = new Intl.NumberFormat("pt-BR", {
  style: "currency",
  currency: "BRL",
  notation: "compact",
  maximumFractionDigits: 1,
});

/** Centavos -> reais para exibição. Nunca usar Float nos cálculos. */
export function formatBRL(cents: number): string {
  return brl.format((Number.isFinite(cents) ? cents : 0) / 100);
}

export function formatBRLCompact(cents: number): string {
  return brlCompact.format((Number.isFinite(cents) ? cents : 0) / 100);
}

/** Entrada do usuário ("1.234,56" ou "1234.56") -> centavos inteiros. */
export function parseBRLToCents(value: string): number | null {
  const cleaned = value.trim().replace(/[^\d,.-]/g, "");
  if (!cleaned) return null;
  const hasComma = cleaned.includes(",");
  const normalized = hasComma
    ? cleaned.replace(/\./g, "").replace(",", ".")
    : cleaned;
  const amount = Number(normalized);
  if (!Number.isFinite(amount)) return null;
  return Math.round(amount * 100);
}

export function safeCents(value: number | null | undefined): number {
  return typeof value === "number" && Number.isFinite(value) ? Math.round(value) : 0;
}

export function percent(value: number): string {
  if (!Number.isFinite(value)) return "0%";
  return new Intl.NumberFormat("pt-BR", {
    style: "percent",
    maximumFractionDigits: 0,
  }).format(value);
}
