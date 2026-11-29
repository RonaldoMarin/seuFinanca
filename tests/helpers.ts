import { dateOnly } from "@/lib/utils/date";
import type { FinanceExpense, FinanceIncome } from "@/lib/finance";

export function income(overrides: Partial<FinanceIncome> = {}): FinanceIncome {
  return {
    id: "inc-1",
    userId: "u1",
    type: "SALARIO",
    description: "Salário",
    amountCents: 500_000,
    recurring: true,
    dayOfMonth: 5,
    startDate: dateOnly(2026, 1, 5),
    endDate: null,
    ...overrides,
  };
}

export function expense(overrides: Partial<FinanceExpense> = {}): FinanceExpense {
  return {
    id: "exp-1",
    userId: "u1",
    categoryId: "outros",
    description: "Gasto",
    amountCents: 10_000,
    date: dateOnly(2026, 1, 10),
    type: "VARIAVEL",
    recurring: false,
    installmentsTotal: null,
    scope: "PESSOAL",
    paymentMethod: "DINHEIRO_LIVRE",
    categoryEssential: false,
    splitPercent: null,
    ...overrides,
  };
}
