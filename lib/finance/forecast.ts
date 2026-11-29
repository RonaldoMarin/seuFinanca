import { addMonths, daysInMonth, monthKey } from "@/lib/utils/date";
import { expenseOccurrencesForMonth, monthDistance, sumOccurrences } from "./expenses";
import { computeIncomeSummary } from "./income";
import { isFreePayment } from "./payment";
import type { ExpenseOccurrence, FinanceExpense, FinanceIncome } from "./types";

const isFree = (expense: ExpenseOccurrence) => isFreePayment(expense.paymentMethod);

/**
 * Média de gastos variáveis por mês, extrapolando os dias já decorridos.
 * `today` é parâmetro para manter a função pura e testável.
 */
export function averageVariableMonthly(
  expenses: readonly FinanceExpense[],
  month: string,
  today: Date,
): number {
  const sameMonth = monthKey(today) === month;
  const elapsed = sameMonth ? Math.min(today.getUTCDate(), daysInMonth(month)) : monthKey(today) < month ? 0 : daysInMonth(month);
  if (elapsed <= 0) return 0;
  const variable = sumOccurrences(
    expenseOccurrencesForMonth(expenses, month).filter((e) => !e.generated && e.occurrenceDate <= today),
    (e) => e.type === "VARIAVEL" && isFree(e),
  );
  return Math.round((variable / elapsed) * daysInMonth(month));
}

export interface MonthForecast {
  month: string;
  spentCents: number;
  scheduledCents: number;
  variableProjectionCents: number;
  projectedExpenseCents: number;
  freeIncomeCents: number;
  projectedBalanceCents: number;
  alert: boolean;
  hasData: boolean;
}

/** Fechamento projetado = lançados + recorrentes/parcelas + média diária dos variáveis. */
export function forecastMonth({
  expenses,
  incomes,
  month,
  today,
}: {
  expenses: readonly FinanceExpense[];
  incomes: readonly FinanceIncome[];
  month: string;
  today: Date;
}): MonthForecast {
  const occurrences = expenseOccurrencesForMonth(expenses, month).filter(isFree);
  const freeIncomeCents = computeIncomeSummary(incomes, month).freeCents;
  const distance = monthDistance(monthKey(today), month);
  let spentCents = 0;
  let scheduledCents = 0;
  let variableProjectionCents = 0;

  if (distance > 0) {
    scheduledCents = sumOccurrences(occurrences);
    variableProjectionCents = averageVariableMonthly(expenses, monthKey(today), today);
  } else if (distance < 0) {
    spentCents = sumOccurrences(occurrences);
  } else {
    const elapsed = Math.min(today.getUTCDate(), daysInMonth(month));
    const remaining = Math.max(0, daysInMonth(month) - elapsed);
    // Recorrências geradas cuja data já passou são tratadas como gastas.
    const actual = occurrences.filter((e) => e.occurrenceDate <= today);
    const planned = occurrences.filter((e) => e.generated && e.occurrenceDate > today);
    spentCents = sumOccurrences(actual);
    scheduledCents = sumOccurrences(planned);
    const variableToDate = sumOccurrences(actual, (e) => e.type === "VARIAVEL");
    variableProjectionCents = elapsed > 0 ? Math.round((variableToDate / elapsed) * remaining) : 0;
  }

  const projectedExpenseCents = spentCents + scheduledCents + variableProjectionCents;
  const projectedBalanceCents = freeIncomeCents - projectedExpenseCents;
  return {
    month,
    spentCents,
    scheduledCents,
    variableProjectionCents,
    projectedExpenseCents,
    freeIncomeCents,
    projectedBalanceCents,
    alert: projectedBalanceCents < 0,
    hasData: freeIncomeCents > 0 || projectedExpenseCents > 0,
  };
}

export interface ForecastPoint {
  month: string;
  incomeCents: number;
  expenseCents: number;
  balanceCents: number;
  cumulativeCents: number;
}

/** Previsão de 6 meses: recorrentes + parcelas futuras + média de variáveis. */
export function forecastSixMonths({
  expenses,
  incomes,
  fromMonth,
  averageVariableCents,
}: {
  expenses: readonly FinanceExpense[];
  incomes: readonly FinanceIncome[];
  fromMonth: string;
  averageVariableCents: number;
}): ForecastPoint[] {
  const average = Number.isFinite(averageVariableCents) ? Math.max(0, Math.round(averageVariableCents)) : 0;
  let cumulative = 0;
  return Array.from({ length: 6 }, (_, index) => {
    const month = addMonths(fromMonth, index + 1);
    const scheduled = sumOccurrences(
      expenseOccurrencesForMonth(expenses, month),
      (e) => isFree(e) && (e.generated || e.type === "FIXO" || (e.installmentsTotal ?? 0) > 1),
    );
    const incomeCents = computeIncomeSummary(incomes, month).freeCents;
    const expenseCents = scheduled + average;
    const balanceCents = incomeCents - expenseCents;
    cumulative += balanceCents;
    return { month, incomeCents, expenseCents, balanceCents, cumulativeCents: cumulative };
  });
}
