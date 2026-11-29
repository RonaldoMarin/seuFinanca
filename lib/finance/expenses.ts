import { addMonths, clampDay, monthKey, parseMonth } from "@/lib/utils/date";
import { computeIncomeSummary } from "./income";
import { isCreditPayment, isFreePayment, isVoucherPayment } from "./payment";
import type {
  CommitmentLevel,
  ExpenseOccurrence,
  FinanceExpense,
  FinanceIncome,
  IncomeSummary,
} from "./types";

export function monthDistance(from: string, to: string): number {
  const a = parseMonth(from);
  const b = parseMonth(to);
  return b.year * 12 + b.month - (a.year * 12 + a.month);
}

/** Expande recorrências e parcelas para um mês. Nunca duplica o lançamento original. */
export function expenseOccurrencesForMonth(
  expenses: readonly FinanceExpense[],
  month: string,
): ExpenseOccurrence[] {
  const occurrences: ExpenseOccurrence[] = [];
  const startMonthOf = (expense: FinanceExpense) => monthKey(expense.date);

  for (const expense of expenses) {
    const amount = Number.isFinite(expense.amountCents) ? Math.round(expense.amountCents) : 0;
    if (amount <= 0) continue;
    const start = startMonthOf(expense);
    if (month < start) continue;

    const total = expense.installmentsTotal && expense.installmentsTotal > 0 ? expense.installmentsTotal : 1;
    const distance = monthDistance(start, month);
    const base: Omit<ExpenseOccurrence, "occurrenceDate" | "generated" | "originalId" | "amountCents"> = {
      ...expense,
    };
    const make = (generated: boolean): ExpenseOccurrence => ({
      ...base,
      amountCents: amount,
      occurrenceDate: new Date(Date.UTC(parseMonth(month).year, parseMonth(month).month - 1, clampDay(expense.date.getUTCDate(), month))),
      generated,
      originalId: expense.id,
    });

    if (distance === 0) {
      occurrences.push(make(false));
      continue;
    }
    if (total > 1 && distance >= total) continue;
    if (expense.recurring || total > 1) occurrences.push(make(true));
  }
  return occurrences;
}

export function sumOccurrences(
  occurrences: readonly ExpenseOccurrence[],
  predicate?: (expense: ExpenseOccurrence) => boolean,
): number {
  return occurrences
    .filter(predicate ?? (() => true))
    .reduce((total, occurrence) => total + occurrence.amountCents, 0);
}

export interface VoucherUsage {
  usedCents: number;
  availableCents: number;
  remainingCents: number;
  status: "ok" | "short" | "none";
  /** Valor pago com VT em categoria que não é transporte. */
  misusedCents: number;
}

function voucherStatus(usedCents: number, availableCents: number): VoucherUsage["status"] {
  if (usedCents === 0 && availableCents === 0) return "none";
  if (usedCents > availableCents) return "short";
  return "ok";
}

export function computeVoucherUsage(
  expenses: readonly FinanceExpense[],
  incomes: readonly FinanceIncome[],
  month: string,
): { meal: VoucherUsage; transport: VoucherUsage } {
  const summary = computeIncomeSummary(incomes, month);
  const occurrences = expenseOccurrencesForMonth(expenses, month);
  const mealUsed = sumOccurrences(occurrences, (e) => e.paymentMethod === "VALE_ALIMENTACAO");
  const transportUsed = sumOccurrences(occurrences, (e) => e.paymentMethod === "VALE_TRANSPORTE");
  const misused = sumOccurrences(
    occurrences,
    (e) => e.paymentMethod === "VALE_TRANSPORTE" && e.categoryId !== "transporte",
  );
  const build = (usedCents: number, availableCents: number, misusedCents = 0): VoucherUsage => ({
    usedCents,
    availableCents,
    remainingCents: availableCents - usedCents,
    status: voucherStatus(usedCents, availableCents),
    misusedCents,
  });

  return {
    meal: build(mealUsed, summary.mealVoucherCents),
    transport: build(transportUsed, summary.transportVoucherCents, misused),
  };
}

export interface CategoryTotal {
  categoryId: string;
  totalCents: number;
  percent: number;
}

export function computeCategoryTotals(
  expenses: readonly FinanceExpense[],
  month: string,
  only?: (expense: ExpenseOccurrence) => boolean,
): CategoryTotal[] {
  const occurrences = expenseOccurrencesForMonth(expenses, month).filter(only ?? (() => true));
  const total = sumOccurrences(occurrences);
  const byCategory = new Map<string, number>();
  for (const occurrence of occurrences) {
    byCategory.set(occurrence.categoryId, (byCategory.get(occurrence.categoryId) ?? 0) + occurrence.amountCents);
  }
  return [...byCategory.entries()]
    .map(([categoryId, amount]) => ({
      categoryId,
      totalCents: amount,
      percent: total > 0 ? amount / total : 0,
    }))
    .sort((a, b) => b.totalCents - a.totalCents);
}

export interface CommitmentResult {
  fixedCents: number;
  installmentCents: number;
  /** Total da fatura de crédito no mês (inclui fixos e parcelas). */
  creditCents: number;
  /** Crédito que ainda não era fixo nem parcela: compromisso novo. */
  creditOnlyCents: number;
  /** Saídas imediatas da renda livre (débito). */
  debitCents: number;
  /** VA + VT: não comprometem a renda livre. */
  voucherCents: number;
  obligationCents: number;
  freeIncomeCents: number;
  ratio: number | null;
  level: CommitmentLevel;
}

/**
 * (fixos + parcelas + crédito variável) / renda livre.
 * Um gasto fixo parcelado no cartão é contado uma única vez: entra em fixos ou
 * parcelas, nunca também como crédito "novo". Renda livre zerada => sem dados.
 */
export function computeCommitment(
  expenses: readonly FinanceExpense[],
  incomes: readonly FinanceIncome[],
  month: string,
): CommitmentResult {
  const occurrences = expenseOccurrencesForMonth(expenses, month);
  const isInstallment = (e: ExpenseOccurrence) => (e.installmentsTotal ?? 0) > 1;
  const fixedCents = sumOccurrences(occurrences, (e) => e.type === "FIXO" && !isInstallment(e));
  const installmentCents = sumOccurrences(occurrences, isInstallment);
  const creditCents = sumOccurrences(occurrences, (e) => isCreditPayment(e.paymentMethod));
  const creditOnlyCents = sumOccurrences(
    occurrences,
    (e) => isCreditPayment(e.paymentMethod) && e.type !== "FIXO" && !isInstallment(e),
  );
  const debitCents = sumOccurrences(occurrences, (e) => e.paymentMethod === "DINHEIRO_LIVRE");
  const voucherCents = sumOccurrences(occurrences, (e) => isVoucherPayment(e.paymentMethod));
  const obligationCents = fixedCents + installmentCents + creditOnlyCents;
  const freeIncomeCents = computeIncomeSummary(incomes, month).freeCents;
  const base = {
    fixedCents,
    installmentCents,
    creditCents,
    creditOnlyCents,
    debitCents,
    voucherCents,
    obligationCents,
    freeIncomeCents,
  };
  if (freeIncomeCents <= 0) return { ...base, ratio: null, level: "unknown" };
  const ratio = obligationCents / freeIncomeCents;
  const level: CommitmentLevel = ratio < 0.5 ? "green" : ratio <= 0.7 ? "yellow" : "red";
  return { ...base, ratio, level };
}

export interface MonthlyPoint {
  month: string;
  totalCents: number;
}

export function computeMonthlyEvolution(
  expenses: readonly FinanceExpense[],
  fromMonth: string,
  count = 6,
): MonthlyPoint[] {
  return Array.from({ length: count }, (_, index) => {
    const month = addMonths(fromMonth, -index);
    return { month, totalCents: sumOccurrences(expenseOccurrencesForMonth(expenses, month)) };
  }).reverse();
}

/** Gasto total efetivo (todas as formas de pagamento) em um mês. */
export function computeMonthlyExpenseTotal(expenses: readonly FinanceExpense[], month: string): number {
  return sumOccurrences(expenseOccurrencesForMonth(expenses, month));
}

export function freeCashExpenses(expenses: readonly FinanceExpense[], month: string): number {
  return sumOccurrences(
    expenseOccurrencesForMonth(expenses, month),
    (e) => isFreePayment(e.paymentMethod),
  );
}

export function incomeForSummary(incomes: readonly FinanceIncome[], month: string): IncomeSummary {
  return computeIncomeSummary(incomes, month);
}
