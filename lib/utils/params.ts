import { currentMonthKey } from "@/lib/utils/date";

export type ViewMode = "eu" | "outro" | "nos";

export function parseView(value: string | string[] | undefined): ViewMode {
  const raw = Array.isArray(value) ? value[0] : value;
  return raw === "outro" || raw === "nos" ? raw : "eu";
}

export function parseMonth(value: string | string[] | undefined): string {
  const raw = Array.isArray(value) ? value[0] : value;
  return raw && /^\d{4}-\d{2}$/.test(raw) && Number(raw.slice(5)) >= 1 && Number(raw.slice(5)) <= 12
    ? raw
    : currentMonthKey();
}
