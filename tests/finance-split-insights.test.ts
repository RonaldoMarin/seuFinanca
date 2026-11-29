import { describe, expect, it } from "vitest";
import {
  buildInsights,
  computeCommitment,
  computeExpenseShareCents,
  computeSharedSplit,
  computeVoucherUsage,
  expenseOccurrencesForMonth,
  resolveSplitPercent,
  sharedOccurrences,
} from "@/lib/finance";
import { dateOnly } from "@/lib/utils/date";
import { expense, income } from "./helpers";

const settings = { splitPercentFirst: 50, proportionalSplit: false };

describe("divisão do casal", () => {
  it("resolve percentual padrão e proporcional à renda livre", () => {
    expect(resolveSplitPercent(settings, { u1: 500_000, u2: 500_000 }, "u1", "u2")).toBe(50);
    expect(
      resolveSplitPercent({ ...settings, proportionalSplit: true }, { u1: 800_000, u2: 200_000 }, "u1", "u2"),
    ).toBe(80);
    expect(resolveSplitPercent({ ...settings, proportionalSplit: true }, {}, "u1", "u2")).toBe(50);
  });

  it("calcula a parte de cada um em gasto compartilhado, respeitando override", () => {
    const occurrence = expenseOccurrencesForMonth(
      [expense({ id: "s", scope: "COMPARTILHADO", userId: "u1", amountCents: 100_000, splitPercent: 70 })],
      "2026-01",
    )[0]!;
    expect(computeExpenseShareCents(occurrence, "u1", settings, {}, "u1", "u2")).toBe(70_000);
    expect(computeExpenseShareCents(occurrence, "u2", settings, {}, "u1", "u2")).toBe(30_000);
    const personal = expenseOccurrencesForMonth([expense({ userId: "u2", amountCents: 10_000 })], "2026-01")[0]!;
    expect(computeExpenseShareCents(personal, "u1", settings, {}, "u1", "u2")).toBe(0);
  });

  it("mostra quem deve o quê após compensar o que cada um pagou", () => {
    const expenses = [
      expense({ id: "p1", scope: "COMPARTILHADO", userId: "u1", amountCents: 100_000 }),
      expense({ id: "p2", scope: "COMPARTILHADO", userId: "u2", amountCents: 50_000 }),
      expense({ id: "pessoal", userId: "u1", amountCents: 10_000 }),
    ];
    expect(sharedOccurrences(expenses, "2026-01")).toHaveLength(2);
    const result = computeSharedSplit({
      expenses,
      incomesSummaryByUser: { u1: 500_000, u2: 500_000 },
      month: "2026-01",
      firstUserId: "u1",
      secondUserId: "u2",
      settings,
    });
    expect(result.totalCents).toBe(150_000);
    expect(result.fairFirstCents).toBe(75_000);
    expect(result.balanceFirstCents).toBe(25_000);
    expect(result.settlement).toEqual({ fromUserId: "u2", toUserId: "u1", amountCents: 25_000 });
  });

  it("sem gastos compartilhados, não há acerto", () => {
    const result = computeSharedSplit({
      expenses: [expense()],
      incomesSummaryByUser: {},
      month: "2026-01",
      firstUserId: "u1",
      secondUserId: "u2",
      settings,
    });
    expect(result.settlement).toBeNull();
    expect(result.totalCents).toBe(0);
  });
});

describe("insights", () => {
  it("destaca-category spikes, comprometimento e vale em falta", () => {
    const expenses = [
      expense({ id: "atual", date: dateOnly(2026, 1, 10), categoryId: "alimentacao-fora", amountCents: 30_000 }),
      expense({ id: "dec", date: dateOnly(2025, 12, 10), categoryId: "alimentacao-fora", amountCents: 10_000 }),
      expense({ id: "nov", date: dateOnly(2025, 11, 10), categoryId: "alimentacao-fora", amountCents: 12_000 }),
      expense({ id: "va", date: dateOnly(2026, 1, 12), paymentMethod: "VALE_ALIMENTACAO", amountCents: 30_000 }),
    ];
    const incomes = [
      income({ amountCents: 1_000_000 }),
      income({ id: "va", type: "VALE_ALIMENTACAO", amountCents: 20_000 }),
    ];
    const insights = buildInsights({
      expenses,
      incomes,
      month: "2026-01",
      commitment: computeCommitment(expenses, incomes, "2026-01"),
      mealVoucher: computeVoucherUsage(expenses, incomes, "2026-01").meal,
      transportVoucher: computeVoucherUsage(expenses, incomes, "2026-01").transport,
      categoryNames: { "alimentacao-fora": "Alimentação fora" },
    });
    expect(insights.some((text) => text.includes("173% a mais em Alimentação fora"))).toBe(true);
    expect(
      insights.some((text) => text.includes("vale-alimentação passou") && text.includes("100,00")),
    ).toBe(true);
    expect(insights.every((text) => !text.includes("NaN"))).toBe(true);
  });

  it("sem dados extras, não inventa insights", () => {
    const insights = buildInsights({
      expenses: [],
      incomes: [],
      month: "2026-01",
      commitment: computeCommitment([], [], "2026-01"),
      mealVoucher: computeVoucherUsage([], [], "2026-01").meal,
      transportVoucher: computeVoucherUsage([], [], "2026-01").transport,
      categoryNames: {},
    });
    expect(insights).toEqual([]);
  });
});
