export type IncomeType = "SALARIO" | "VALE_ALIMENTACAO" | "VALE_TRANSPORTE" | "EXTRA" | "OUTRO";
export type ExpenseType = "FIXO" | "VARIAVEL";
export type ExpenseScope = "PESSOAL" | "COMPARTILHADO";
/** DINHEIRO_LIVRE = débito (saída imediata da renda livre). */
export const paymentMethodValues = [
  "DINHEIRO_LIVRE",
  "CREDITO",
  "VALE_ALIMENTACAO",
  "VALE_TRANSPORTE",
] as const;
export type PaymentMethod = (typeof paymentMethodValues)[number];

export interface FinanceIncome {
  id: string;
  userId: string;
  type: IncomeType;
  description: string;
  amountCents: number;
  recurring: boolean;
  dayOfMonth: number | null;
  startDate: Date;
  endDate: Date | null;
}

export interface FinanceExpense {
  id: string;
  userId: string;
  categoryId: string;
  description: string;
  amountCents: number;
  date: Date;
  type: ExpenseType;
  recurring: boolean;
  installmentsTotal: number | null;
  installmentsCurrent?: number | null;
  scope: ExpenseScope;
  paymentMethod: PaymentMethod;
  categoryEssential?: boolean;
  splitPercent?: number | null;
}

export interface ExpenseOccurrence extends FinanceExpense {
  /** Data efetiva da parcela/recorrência no mês analisado. */
  occurrenceDate: Date;
  /** true quando a parcela/recorrência ainda não foi lançada pelo usuário. */
  generated: boolean;
  /** Data original do lançamento (para comparações de tendência). */
  originalId: string;
}

export interface IncomeSummary {
  salaryCents: number;
  extrasCents: number;
  freeCents: number;
  mealVoucherCents: number;
  transportVoucherCents: number;
  totalCents: number;
}

export interface SplitSettings {
  /** Percentual do primeiro e-mail da ALLOWED_EMAILS. */
  splitPercentFirst: number;
  proportionalSplit: boolean;
}

export type CommitmentLevel = "green" | "yellow" | "red" | "unknown";
