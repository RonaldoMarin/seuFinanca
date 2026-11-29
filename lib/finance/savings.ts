import { addMonths } from "@/lib/utils/date";
import { expenseOccurrencesForMonth, sumOccurrences } from "./expenses";
import { computeIncomeSummary } from "./income";
import type { FinanceExpense, FinanceIncome } from "./types";

export interface SavingsPlan {
  freeIncomeCents: number;
  essentialCents: number;
  wantsCents: number;
  savingsCents: number;
  savingsRate: number;
  targetPercent: number;
  suggestedCents: number;
  differenceCents: number;
  hasData: boolean;
}

/** Regra 50/30/20 ajustada aos gastos reais. targetPercent é editável (0–100). */
export function computeSavingsPlan(
  expenses: readonly FinanceExpense[],
  incomes: readonly FinanceIncome[],
  month: string,
  targetPercent = 20,
): SavingsPlan {
  const safeTarget = Math.max(0, Math.min(100, Math.round(targetPercent) || 0));
  const freeIncomeCents = computeIncomeSummary(incomes, month).freeCents;
  const empty: SavingsPlan = {
    freeIncomeCents,
    essentialCents: 0,
    wantsCents: 0,
    savingsCents: 0,
    savingsRate: 0,
    targetPercent: safeTarget,
    suggestedCents: 0,
    differenceCents: 0,
    hasData: freeIncomeCents > 0,
  };
  if (freeIncomeCents <= 0) return empty;

  const occurrences = expenseOccurrencesForMonth(expenses, month);
  const essentialCents = sumOccurrences(occurrences, (e) => e.categoryEssential === true);
  const wantsCents = sumOccurrences(occurrences, (e) => e.categoryEssential !== true);
  const savingsCents = freeIncomeCents - essentialCents - wantsCents;
  const suggestedCents = Math.round((freeIncomeCents * safeTarget) / 100);
  return {
    freeIncomeCents,
    essentialCents,
    wantsCents,
    savingsCents,
    savingsRate: savingsCents / freeIncomeCents,
    targetPercent: safeTarget,
    suggestedCents,
    differenceCents: savingsCents - suggestedCents,
    hasData: true,
  };
}

export interface EmergencyReserve {
  monthlyEssentialCents: number;
  months: number;
  targetCents: number;
  currentCents: number;
  missingCents: number;
  progress: number;
  monthsToGoal: number | null;
  hasData: boolean;
}

/**
 * Alvo = custo essencial mensal médio (até 3 meses) x N meses (3–12).
 * monthsToGoal usa o ritmo mensal de poupança informado.
 */
export function computeEmergencyReserve({
  expenses,
  month,
  historyMonths = 3,
  months = 6,
  currentCents,
  monthlySavingsCents,
}: {
  expenses: readonly FinanceExpense[];
  month: string;
  historyMonths?: number;
  months?: number;
  currentCents: number;
  monthlySavingsCents: number;
}): EmergencyReserve {
  const safeMonths = Math.max(3, Math.min(12, Math.round(months) || 6));
  const safeHistory = Math.max(1, Math.min(3, Math.round(historyMonths) || 3));
  const current = Number.isFinite(currentCents) ? Math.max(0, Math.round(currentCents)) : 0;
  const monthlyCosts = Array.from({ length: safeHistory }, (_, index) => {
    const targetMonth = addMonths(month, -index);
    return sumOccurrences(
      expenseOccurrencesForMonth(expenses, targetMonth),
      (e) => e.categoryEssential === true,
    );
  });
  const withData = monthlyCosts.filter((value) => value > 0);
  const monthlyEssentialCents = withData.length
    ? Math.round(monthlyCosts.reduce((sum, value) => sum + value, 0) / withData.length)
    : 0;
  const targetCents = monthlyEssentialCents * safeMonths;
  const missingCents = Math.max(0, targetCents - current);
  const progress = targetCents > 0 ? Math.min(1, current / targetCents) : 0;
  const savings = Number.isFinite(monthlySavingsCents) ? monthlySavingsCents : 0;
  const monthsToGoal = missingCents > 0 && savings > 0 ? Math.ceil(missingCents / savings) : null;

  return {
    monthlyEssentialCents,
    months: safeMonths,
    targetCents,
    currentCents: current,
    missingCents,
    progress,
    monthsToGoal,
    hasData: monthlyEssentialCents > 0,
  };
}
