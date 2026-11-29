import { describe, expect, it } from "vitest";
import {
  computeCategoryTotals,
  computeCommitment,
  computeMonthlyEvolution,
  computeMonthlyExpenseTotal,
  computeVoucherUsage,
  expenseOccurrencesForMonth,
  freeCashExpenses,
  monthDistance,
  sumOccurrences,
} from "@/lib/finance";
import { dateOnly } from "@/lib/utils/date";
import { expense, income } from "./helpers";

describe("gastos", () => {
  it("calcula distância entre meses", () => {
    expect(monthDistance("2026-01", "2026-04")).toBe(3);
    expect(monthDistance("2026-01", "2025-12")).toBe(-1);
  });

  it("expande recorrência mensal sem duplicar o original e limita dia do mês", () => {
    const recurring = expense({ date: dateOnly(2026, 1, 31), recurring: true, type: "FIXO" });
    const jan = expenseOccurrencesForMonth([recurring], "2026-01");
    const feb = expenseOccurrencesForMonth([recurring], "2026-02");
    expect(jan).toHaveLength(1);
    expect(jan[0]?.generated).toBe(false);
    expect(feb[0]?.generated).toBe(true);
    expect(feb[0]?.occurrenceDate.getUTCDate()).toBe(28);
    expect(feb[0]?.originalId).toBe("exp-1");
  });

  it("expande parcelas e para após a última", () => {
    const parcel = expense({ id: "p", date: dateOnly(2026, 1, 20), installmentsTotal: 3, type: "FIXO" });
    expect(expenseOccurrencesForMonth([parcel], "2026-01")).toHaveLength(1);
    expect(expenseOccurrencesForMonth([parcel], "2026-03")[0]?.generated).toBe(true);
    expect(expenseOccurrencesForMonth([parcel], "2026-04")).toHaveLength(0);
  });

  it("soma ocorrências com filtro", () => {
    const list = [expense({ id: "a", amountCents: 100 }), expense({ id: "b", amountCents: 250 })];
    expect(sumOccurrences(expenseOccurrencesForMonth(list, "2026-01"))).toBe(350);
    expect(sumOccurrences(expenseOccurrencesForMonth(list, "2026-01"), (e) => e.id === "b")).toBe(250);
  });

  it("mostra uso de VA e VT, destacando falta e uso indevido de VT", () => {
    const incomes = [
      income({ id: "va", type: "VALE_ALIMENTACAO", amountCents: 100_000 }),
      income({ id: "vt", type: "VALE_TRANSPORTE", amountCents: 20_000 }),
    ];
    const expenses = [
      expense({ id: "va1", paymentMethod: "VALE_ALIMENTACAO", amountCents: 60_000 }),
      expense({ id: "vt1", paymentMethod: "VALE_TRANSPORTE", amountCents: 25_000, categoryId: "lazer" }),
    ];
    const usage = computeVoucherUsage(expenses, incomes, "2026-01");
    expect(usage.meal).toMatchObject({ usedCents: 60_000, availableCents: 100_000, remainingCents: 40_000, status: "ok" });
    expect(usage.transport).toMatchObject({ usedCents: 25_000, remainingCents: -5_000, status: "short", misusedCents: 25_000 });
  });

  it("agrega gastos por categoria com percentuais", () => {
    const expenses = [
      expense({ id: "a", categoryId: "mercado", amountCents: 30_000 }),
      expense({ id: "b", categoryId: "mercado", amountCents: 10_000 }),
      expense({ id: "c", categoryId: "lazer", amountCents: 10_000 }),
    ];
    const totals = computeCategoryTotals(expenses, "2026-01");
    expect(totals[0]).toMatchObject({ categoryId: "mercado", totalCents: 40_000, percent: 0.8 });
    expect(totals[1]?.percent).toBeCloseTo(0.2);
  });

  it("comprometimento considera fixos e parcelas sobre renda livre", () => {
    const expenses = [
      expense({ id: "fixo", type: "FIXO", amountCents: 200_000 }),
      expense({ id: "parcela", type: "VARIAVEL", installmentsTotal: 10, amountCents: 100_000 }),
      expense({ id: "variavel", type: "VARIAVEL", amountCents: 50_000 }),
    ];
    const result = computeCommitment(expenses, [income({ amountCents: 500_000 })], "2026-01");
    expect(result.obligationCents).toBe(300_000);
    expect(result.ratio).toBeCloseTo(0.6);
    expect(result.level).toBe("yellow");
    expect(computeCommitment(expenses, [], "2026-01").level).toBe("unknown");
  });

  it("faixas verde e vermelha", () => {
    const expenses = [expense({ id: "fixo", type: "FIXO", amountCents: 400_000 })];
    expect(computeCommitment(expenses, [income({ amountCents: 1_000_000 })], "2026-01").level).toBe("green");
    expect(computeCommitment(expenses, [income({ amountCents: 500_000 })], "2026-01").level).toBe("red");
  });

  it("evolução mensal e total ignoram pagamentos com voucher no fluxo de caixa livre", () => {
    const expenses = [
      expense({ id: "livre", amountCents: 10_000 }),
      expense({ id: "va", paymentMethod: "VALE_ALIMENTACAO", amountCents: 20_000 }),
    ];
    expect(computeMonthlyExpenseTotal(expenses, "2026-01")).toBe(30_000);
    expect(freeCashExpenses(expenses, "2026-01")).toBe(10_000);
    const evolution = computeMonthlyEvolution(expenses, "2026-01", 3);
    expect(evolution.map((point) => point.month)).toEqual(["2025-11", "2025-12", "2026-01"]);
    expect(evolution.at(-1)?.totalCents).toBe(30_000);
  });

  it("separa débito, crédito e vales no comprometimento sem contar duas vezes", () => {
    const expenses = [
      expense({ id: "fixo-credito", type: "FIXO", paymentMethod: "CREDITO", amountCents: 200_000 }),
      expense({ id: "parcela-credito", installmentsTotal: 10, paymentMethod: "CREDITO", amountCents: 100_000 }),
      expense({ id: "credito-var", paymentMethod: "CREDITO", amountCents: 80_000 }),
      expense({ id: "debito-var", paymentMethod: "DINHEIRO_LIVRE", amountCents: 50_000 }),
      expense({ id: "va", paymentMethod: "VALE_ALIMENTACAO", amountCents: 30_000 }),
    ];
    const result = computeCommitment(expenses, [income({ amountCents: 1_000_000 })], "2026-01");

    expect(result).toMatchObject({
      creditCents: 380_000,
      creditOnlyCents: 80_000,
      debitCents: 50_000,
      voucherCents: 30_000,
      obligationCents: 380_000,
    });
    expect(result.ratio).toBeCloseTo(0.38);
  });

  it("crédito também sai da renda livre no fluxo de caixa", () => {
    const expenses = [
      expense({ id: "debito", amountCents: 20_000 }),
      expense({ id: "credito", paymentMethod: "CREDITO", amountCents: 30_000 }),
      expense({ id: "va", paymentMethod: "VALE_ALIMENTACAO", amountCents: 40_000 }),
    ];
    expect(freeCashExpenses(expenses, "2026-01")).toBe(50_000);
  });
});
