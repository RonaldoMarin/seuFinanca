import { addMonths } from "@/lib/utils/date";
import { formatBRL } from "@/lib/utils/money";
import {
  computeCategoryTotals,
  computeMonthlyExpenseTotal,
  expenseOccurrencesForMonth,
  sumOccurrences,
  type CommitmentResult,
  type VoucherUsage,
} from "./expenses";
import { computeIncomeSummary } from "./income";
import type { FinanceExpense, FinanceIncome } from "./types";

function averageCategoryExpense(expenses: readonly FinanceExpense[], categoryId: string, month: string, count = 2): number {
  const totals = Array.from({ length: count }, (_, index) =>
    sumOccurrences(
      expenseOccurrencesForMonth(expenses, addMonths(month, -(index + 1))),
      (e) => e.categoryId === categoryId,
    ),
  );
  const withData = totals.filter((value) => value > 0);
  return withData.length ? Math.round(totals.reduce((sum, value) => sum + value, 0) / withData.length) : 0;
}

/** Insights curtos, em linguagem simples. Nunca produz NaN/Infinity. */
export function buildInsights({
  expenses,
  incomes,
  month,
  commitment,
  mealVoucher,
  transportVoucher,
  categoryNames,
}: {
  expenses: readonly FinanceExpense[];
  incomes: readonly FinanceIncome[];
  month: string;
  commitment: CommitmentResult;
  mealVoucher: VoucherUsage;
  transportVoucher: VoucherUsage;
  categoryNames: Record<string, string>;
}): string[] {
  const insights: string[] = [];

  const top = computeCategoryTotals(expenses, month)[0];
  if (top) {
    const average = averageCategoryExpense(expenses, top.categoryId, month);
    const name = categoryNames[top.categoryId] ?? "uma categoria";
    if (average > 0 && top.totalCents > average * 1.15) {
      const delta = Math.round(((top.totalCents - average) / average) * 100);
      insights.push(`Você gastou ${delta}% a mais em ${name} do que a média dos últimos 2 meses.`);
    } else if (average > 0 && top.totalCents < average * 0.8) {
      insights.push(`Você gastou menos em ${name} que o normal este mês. Bom trabalho!`);
    }
  }

  if (commitment.ratio !== null) {
    const pct = Math.round(commitment.ratio * 100);
    const creditPart =
      commitment.creditOnlyCents > 0
        ? `, incluindo ${formatBRL(commitment.creditOnlyCents)} no crédito`
        : "";
    if (commitment.level === "red") {
      insights.push(`Fixos, parcelas e crédito comprometem ${pct}% da sua renda livre${creditPart}. Vale revisar assinaturas e dívidas.`);
    } else if (commitment.level === "green") {
      insights.push(`Com ${pct}% da renda livre comprometida${creditPart}, há espaço para poupar.`);
    }
  }

  if (commitment.creditCents > 0 && commitment.freeIncomeCents > 0) {
    const share = Math.round((commitment.creditCents / commitment.freeIncomeCents) * 100);
    if (share >= 30) {
      insights.push(`A fatura do cartão equivale a ${share}% da renda livre deste mês.`);
    }
  }

  if (mealVoucher.status === "short") {
    insights.push(`O vale-alimentação passou ${formatBRL(mealVoucher.usedCents - mealVoucher.availableCents)} do recebido.`);
  } else if (mealVoucher.status === "ok" && mealVoucher.remainingCents > 0) {
    insights.push(`Ainda resta vale-alimentação para usar este mês.`);
  }
  if (transportVoucher.misusedCents > 0) {
    insights.push("Parte do vale-transporte foi usada fora de transporte. Confira esses lançamentos.");
  }

  const summary = computeIncomeSummary(incomes, month);
  const spent = computeMonthlyExpenseTotal(expenses, month);
  if (summary.freeCents > 0 && spent === 0) {
    insights.push("Ainda não há gastos lançados neste mês. Comece pelos fixos para ver a projeção.");
  }

  return insights.slice(0, 3);
}
