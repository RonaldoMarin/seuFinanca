import { expenseOccurrencesForMonth, sumOccurrences } from "./expenses";
import type { ExpenseOccurrence, FinanceExpense, SplitSettings } from "./types";

function clampPercent(value: number): number {
  if (!Number.isFinite(value)) return 50;
  return Math.max(0, Math.min(100, Math.round(value)));
}

/** Divisão padrão, proporcional à renda livre, ou override do lançamento. */
export function resolveSplitPercent(
  settings: SplitSettings,
  freeIncomeByUser: Record<string, number>,
  firstUserId: string,
  secondUserId: string,
): number {
  if (!settings.proportionalSplit) return clampPercent(settings.splitPercentFirst);
  const first = freeIncomeByUser[firstUserId] ?? 0;
  const second = freeIncomeByUser[secondUserId] ?? 0;
  const total = first + second;
  if (total <= 0) return clampPercent(settings.splitPercentFirst);
  return clampPercent((first / total) * 100);
}

export function sharedOccurrences(expenses: readonly FinanceExpense[], month: string): ExpenseOccurrence[] {
  return expenseOccurrencesForMonth(expenses, month).filter((e) => e.scope === "COMPARTILHADO");
}

/** Custo efetivo de um lançamento para uma pessoa (usado na visão "Eu"). */
export function computeExpenseShareCents(
  expense: ExpenseOccurrence,
  viewerId: string,
  settings: SplitSettings,
  freeIncomeByUser: Record<string, number>,
  firstUserId: string,
  secondUserId: string,
): number {
  if (expense.scope !== "COMPARTILHADO") return expense.userId === viewerId ? expense.amountCents : 0;
  const payerPercent = clampPercent(
    expense.splitPercent ?? resolveSplitPercent(settings, freeIncomeByUser, firstUserId, secondUserId),
  );
  const viewerPercent = expense.userId === viewerId ? payerPercent : 100 - payerPercent;
  return Math.round((expense.amountCents * viewerPercent) / 100);
}

export interface SplitResult {
  totalCents: number;
  percentFirst: number;
  paidFirstCents: number;
  paidSecondCents: number;
  fairFirstCents: number;
  fairSecondCents: number;
  balanceFirstCents: number;
  settlement: { fromUserId: string; toUserId: string; amountCents: number } | null;
}

/** Quem pagou mais do que a parte justa recebe a diferença do outro. */
export function computeSharedSplit({
  expenses,
  incomesSummaryByUser,
  month,
  firstUserId,
  secondUserId,
  settings,
}: {
  expenses: readonly FinanceExpense[];
  incomesSummaryByUser: Record<string, number>;
  month: string;
  firstUserId: string;
  secondUserId: string;
  settings: SplitSettings;
}): SplitResult {
  const shared = sharedOccurrences(expenses, month);
  const defaultPercent = resolveSplitPercent(settings, incomesSummaryByUser, firstUserId, secondUserId);
  let fairFirstCents = 0;
  let paidFirstCents = 0;
  let paidSecondCents = 0;

  for (const expense of shared) {
    const payerPercent =
      expense.userId === firstUserId || expense.userId === secondUserId
        ? clampPercent(expense.splitPercent ?? defaultPercent)
        : defaultPercent;
    const firstShare =
      expense.userId === firstUserId
        ? Math.round((expense.amountCents * payerPercent) / 100)
        : Math.round((expense.amountCents * (100 - payerPercent)) / 100);
    fairFirstCents += firstShare;
    if (expense.userId === firstUserId) paidFirstCents += expense.amountCents;
    if (expense.userId === secondUserId) paidSecondCents += expense.amountCents;
  }

  const totalCents = sumOccurrences(shared);
  const fairSecondCents = totalCents - fairFirstCents;
  const balanceFirstCents = paidFirstCents - fairFirstCents;
  const settlement =
    Math.abs(balanceFirstCents) < 1
      ? null
      : balanceFirstCents > 0
        ? { fromUserId: secondUserId, toUserId: firstUserId, amountCents: balanceFirstCents }
        : { fromUserId: firstUserId, toUserId: secondUserId, amountCents: -balanceFirstCents };

  return {
    totalCents,
    percentFirst: defaultPercent,
    paidFirstCents,
    paidSecondCents,
    fairFirstCents,
    fairSecondCents,
    balanceFirstCents,
    settlement,
  };
}
