/** Datas são tratadas como "dia civil" em UTC para não haver drift entre fusos. */
export type MonthKey = string; // YYYY-MM

export function dateOnly(year: number, month: number, day: number): Date {
  return new Date(Date.UTC(year, month - 1, day));
}

export function monthKey(date: Date): MonthKey {
  return `${date.getUTCFullYear()}-${String(date.getUTCMonth() + 1).padStart(2, "0")}`;
}

export function parseMonth(key: MonthKey): { year: number; month: number } {
  const match = /^(\d{4})-(\d{2})$/.exec(key ?? "");
  if (!match) throw new Error("Mês inválido");
  const year = Number(match[1]);
  const month = Number(match[2]);
  if (month < 1 || month > 12) throw new Error("Mês inválido");
  return { year, month };
}

export function currentMonthKey(now: Date = new Date()): MonthKey {
  return monthKey(now);
}

export function addMonths(key: MonthKey, amount: number): MonthKey {
  const { year, month } = parseMonth(key);
  const total = year * 12 + (month - 1) + amount;
  return `${Math.floor(total / 12)}-${String((total % 12) + 1).padStart(2, "0")}`;
}

export function daysInMonth(key: MonthKey): number {
  const { year, month } = parseMonth(key);
  return new Date(Date.UTC(year, month, 0)).getUTCDate();
}

export function clampDay(day: number, key: MonthKey): number {
  return Math.max(1, Math.min(Math.trunc(day), daysInMonth(key)));
}

export function monthStart(key: MonthKey): Date {
  const { year, month } = parseMonth(key);
  return dateOnly(year, month, 1);
}

export function monthEnd(key: MonthKey): Date {
  const { year, month } = parseMonth(key);
  return dateOnly(year, month, daysInMonth(key));
}

export function monthBounds(key: MonthKey): { start: Date; end: Date } {
  return { start: monthStart(key), end: monthEnd(key) };
}

export function eachMonthBack(key: MonthKey, count: number): MonthKey[] {
  return Array.from({ length: count }, (_, index) => addMonths(key, -index));
}

export function formatMonthBR(key: MonthKey): string {
  const { year, month } = parseMonth(key);
  return new Intl.DateTimeFormat("pt-BR", {
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  }).format(dateOnly(year, month, 1));
}

export function formatDateBR(date: Date): string {
  return new Intl.DateTimeFormat("pt-BR", {
    day: "2-digit",
    month: "short",
    timeZone: "UTC",
  }).format(date);
}

export function formatDateLongBR(date: Date): string {
  return new Intl.DateTimeFormat("pt-BR", {
    day: "2-digit",
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  }).format(date);
}

export function toDateInput(date: Date): string {
  return monthKey(date).length > 0
    ? `${date.getUTCFullYear()}-${String(date.getUTCMonth() + 1).padStart(2, "0")}-${String(date.getUTCDate()).padStart(2, "0")}`
    : "";
}

export function fromDateInput(value: string): Date | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value ?? "");
  if (!match) return null;
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  if (month < 1 || month > 12 || day < 1 || day > 31) return null;
  return dateOnly(year, month, day);
}
