import { describe, expect, it } from "vitest";
import {
  averageVariableMonthly,
  computeEmergencyReserve,
  computeSavingsPlan,
  forecastMonth,
  forecastSixMonths,
} from "@/lib/finance";
import { dateOnly } from "@/lib/utils/date";
import { expense, income } from "./helpers";

describe("poupança e reserva", () => {
  it("aplica 50/30/20 ajustado aos gastos reais e permite editar o percentual", () => {
    const expenses = [
      expense({ id: "essencial", categoryId: "moradia", categoryEssential: true, amountCents: 300_000 }),
      expense({ id: "desejo", categoryId: "lazer", categoryEssential: false, amountCents: 300_000 }),
    ];
    const plan = computeSavingsPlan(expenses, [income({ amountCents: 1_000_000 })], "2026-01", 20);
    expect(plan).toMatchObject({
      essentialCents: 300_000,
      wantsCents: 300_000,
      savingsCents: 400_000,
      suggestedCents: 200_000,
      differenceCents: 200_000,
    });
    expect(plan.savingsRate).toBeCloseTo(0.4);
    expect(computeSavingsPlan(expenses, [income({ amountCents: 1_000_000 })], "2026-01", 200).targetPercent).toBe(100);
  });

  it("sem renda livre, retorna estado vazio sem NaN", () => {
    const plan = computeSavingsPlan([], [], "2026-01");
    expect(plan.hasData).toBe(false);
    expect(plan.suggestedCents).toBe(0);
    expect(plan.savingsRate).toBe(0);
  });

  it("reserva usa média essencial dos últimos 3 meses e calcula prazo", () => {
    const expenses = [
      expense({ id: "m0", date: dateOnly(2026, 1, 10), categoryId: "moradia", categoryEssential: true, amountCents: 200_000 }),
      expense({ id: "m1", date: dateOnly(2025, 12, 10), categoryId: "moradia", categoryEssential: true, amountCents: 100_000 }),
      expense({ id: "m2", date: dateOnly(2025, 11, 10), categoryId: "moradia", categoryEssential: true, amountCents: 150_000 }),
    ];
    const reserve = computeEmergencyReserve({
      expenses,
      month: "2026-01",
      currentCents: 100_000,
      monthlySavingsCents: 200_000,
    });
    expect(reserve.monthlyEssentialCents).toBe(150_000);
    expect(reserve.targetCents).toBe(900_000);
    expect(reserve.missingCents).toBe(800_000);
    expect(reserve.monthsToGoal).toBe(4);
    expect(reserve.progress).toBeCloseTo(1 / 9);
    expect(computeEmergencyReserve({ expenses, month: "2026-01", currentCents: 0, monthlySavingsCents: 0, months: 20 }).months).toBe(12);
  });

  it("reserva sem histórico essencial fica sem dados", () => {
    const reserve = computeEmergencyReserve({
      expenses: [expense()],
      month: "2026-01",
      currentCents: 0,
      monthlySavingsCents: 0,
    });
    expect(reserve.hasData).toBe(false);
    expect(reserve.targetCents).toBe(0);
    expect(reserve.monthsToGoal).toBeNull();
  });
});

describe("previsões", () => {
  const today = dateOnly(2026, 1, 20);

  it("extrapola média diária de variáveis para o mês inteiro", () => {
    const expenses = [
      expense({ id: "v1", date: dateOnly(2026, 1, 5), amountCents: 30_000 }),
      expense({ id: "v2", date: dateOnly(2026, 1, 20), amountCents: 30_000 }),
    ];
    expect(averageVariableMonthly(expenses, "2026-01", today)).toBe(93_000);
    expect(averageVariableMonthly(expenses, "2026-02", today)).toBe(0);
  });

  it("projeta fechamento do mês com lançados, recorrentes e variáveis", () => {
    const expenses = [
      expense({ id: "fixo", date: dateOnly(2025, 12, 5), recurring: true, type: "FIXO", amountCents: 200_000 }),
      expense({ id: "v1", date: dateOnly(2026, 1, 5), amountCents: 10_000 }),
      expense({ id: "v2", date: dateOnly(2026, 1, 15), amountCents: 20_000 }),
    ];
    const forecast = forecastMonth({ expenses, incomes: [income({ amountCents: 500_000 })], month: "2026-01", today });
    expect(forecast.spentCents).toBe(230_000);
    expect(forecast.variableProjectionCents).toBe(16_500);
    expect(forecast.projectedExpenseCents).toBe(246_500);
    expect(forecast.projectedBalanceCents).toBe(253_500);
    expect(forecast.alert).toBe(false);
  });

  it("considera crédito no fechamento projetado, mas não vales", () => {
    const expenses = [
      expense({ id: "debito", date: dateOnly(2026, 1, 8), amountCents: 20_000 }),
      expense({ id: "credito", date: dateOnly(2026, 1, 9), paymentMethod: "CREDITO", amountCents: 30_000 }),
      expense({ id: "va", date: dateOnly(2026, 1, 10), paymentMethod: "VALE_ALIMENTACAO", amountCents: 40_000 }),
    ];
    const forecast = forecastMonth({ expenses, incomes: [income({ amountCents: 500_000 })], month: "2026-01", today });
    expect(forecast.spentCents).toBe(50_000);
    expect(forecast.variableProjectionCents).toBe(27_500);
    expect(forecast.projectedBalanceCents).toBe(422_500);
  });

  it("alerta saldo projetado negativo", () => {
    const expenses = [expense({ date: dateOnly(2026, 1, 10), amountCents: 900_000 })];
    const forecast = forecastMonth({ expenses, incomes: [income({ amountCents: 500_000 })], month: "2026-01", today });
    expect(forecast.projectedBalanceCents).toBeLessThan(0);
    expect(forecast.alert).toBe(true);
  });

  it("projeta 6 meses com renda, gasto recorrente e saldo acumulado", () => {
    const expenses = [
      expense({ id: "fixo", date: dateOnly(2026, 1, 5), recurring: true, type: "FIXO", amountCents: 200_000 }),
      expense({ id: "parcela", date: dateOnly(2026, 1, 20), installmentsTotal: 3, amountCents: 50_000 }),
    ];
    const points = forecastSixMonths({
      expenses,
      incomes: [income({ amountCents: 500_000 })],
      fromMonth: "2026-01",
      averageVariableCents: 30_000,
    });
    expect(points).toHaveLength(6);
    expect(points[0]?.month).toBe("2026-02");
    expect(points[0]?.expenseCents).toBe(280_000);
    expect(points[0]?.balanceCents).toBe(220_000);
    expect(points[0]?.cumulativeCents).toBe(220_000);
    expect(points[2]?.expenseCents).toBe(230_000);
    expect(points.at(-1)?.cumulativeCents).toBe(1_520_000);
  });

  it("previsão sem dados não gera NaN", () => {
    const forecast = forecastMonth({ expenses: [], incomes: [], month: "2026-01", today });
    expect(forecast.hasData).toBe(false);
    expect(forecast.projectedBalanceCents).toBe(0);
    const points = forecastSixMonths({ expenses: [], incomes: [], fromMonth: "2026-01", averageVariableCents: Number.NaN });
    expect(points.every((point) => Number.isFinite(point.cumulativeCents))).toBe(true);
  });
});
