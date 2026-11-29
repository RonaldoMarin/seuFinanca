import { monthKey } from "@/lib/utils/date";
import type { FinanceIncome, IncomeSummary } from "./types";

/** Renda recorrente acontece todo mês entre início e fim; pontual, apenas no mês inicial. */
export function incomeOccursInMonth(income: FinanceIncome, month: string): boolean {
  const start = monthKey(income.startDate);
  if (month < start) return false;
  if (income.endDate && month > monthKey(income.endDate)) return false;
  if (!income.recurring) return month === start;
  return true;
}

export function incomeForMonth(incomes: readonly FinanceIncome[], month: string): FinanceIncome[] {
  return incomes.filter((income) => incomeOccursInMonth(income, month));
}

/**
 * VA e VT nunca entram na renda livre. OUTRO é tratado como renda livre,
 * pois não possui restrição de uso.
 */
export function computeIncomeSummary(incomes: readonly FinanceIncome[], month: string): IncomeSummary {
  const result: IncomeSummary = {
    salaryCents: 0,
    extrasCents: 0,
    freeCents: 0,
    mealVoucherCents: 0,
    transportVoucherCents: 0,
    totalCents: 0,
  };

  for (const income of incomeForMonth(incomes, month)) {
    const amount = Number.isFinite(income.amountCents) ? Math.round(income.amountCents) : 0;
    result.totalCents += amount;
    switch (income.type) {
      case "SALARIO":
        result.salaryCents += amount;
        result.freeCents += amount;
        break;
      case "EXTRA":
      case "OUTRO":
        result.extrasCents += amount;
        result.freeCents += amount;
        break;
      case "VALE_ALIMENTACAO":
        result.mealVoucherCents += amount;
        break;
      case "VALE_TRANSPORTE":
        result.transportVoucherCents += amount;
        break;
    }
  }
  return result;
}
