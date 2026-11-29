import type { FinanceExpense } from "./types";

/**
 * Visão "outro": gastos pessoais da outra pessoa ficam agregados por categoria,
 * enquanto os compartilhados aparecem detalhados uma única vez (mesmo quando
 * foram pagos por ela, e por isso também estão em `partnerExpenses`).
 */
export function expensesForPartnerView(
  partnerExpenses: readonly FinanceExpense[],
  allShared: readonly FinanceExpense[],
): FinanceExpense[] {
  const sharedIds = new Set(allShared.map((expense) => expense.id));
  return [
    ...partnerExpenses.filter(
      (expense) => expense.scope !== "COMPARTILHADO" && !sharedIds.has(expense.id),
    ),
    ...allShared,
  ];
}
