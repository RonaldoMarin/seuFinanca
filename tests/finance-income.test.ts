import { describe, expect, it } from "vitest";
import { incomeForMonth, incomeOccursInMonth, computeIncomeSummary } from "@/lib/finance";
import { dateOnly } from "@/lib/utils/date";
import { income } from "./helpers";

describe("renda", () => {
  const recurring = income({ startDate: dateOnly(2026, 1, 5), endDate: dateOnly(2026, 3, 28) });
  const oneTime = income({ id: "extra", type: "EXTRA", recurring: false, startDate: dateOnly(2026, 1, 22) });

  it("ocorrência recorrente respeita início e fim", () => {
    expect(incomeOccursInMonth(recurring, "2025-12")).toBe(false);
    expect(incomeOccursInMonth(recurring, "2026-01")).toBe(true);
    expect(incomeOccursInMonth(recurring, "2026-02")).toBe(true);
    expect(incomeOccursInMonth(recurring, "2026-03")).toBe(true);
    expect(incomeOccursInMonth(recurring, "2026-04")).toBe(false);
  });

  it("renda pontual só conta no mês inicial", () => {
    expect(incomeForMonth([oneTime], "2026-01")).toHaveLength(1);
    expect(incomeForMonth([oneTime], "2026-02")).toHaveLength(0);
  });

  it("separa renda livre, VA e VT sem somar vouchers na renda livre", () => {
    const list = [
      income({ id: "salario", type: "SALARIO", amountCents: 650_000 }),
      income({ id: "va", type: "VALE_ALIMENTACAO", amountCents: 90_000 }),
      income({ id: "vt", type: "VALE_TRANSPORTE", amountCents: 25_000 }),
      income({ id: "extra", type: "EXTRA", amountCents: 80_000, recurring: false }),
      income({ id: "outro", type: "OUTRO", amountCents: 10_000, recurring: false }),
    ];
    const result = computeIncomeSummary(list, "2026-01");
    expect(result.salaryCents).toBe(650_000);
    expect(result.extrasCents).toBe(90_000);
    expect(result.freeCents).toBe(740_000);
    expect(result.mealVoucherCents).toBe(90_000);
    expect(result.transportVoucherCents).toBe(25_000);
    expect(result.totalCents).toBe(855_000);
  });

  it("mês sem renda não gera valores inválidos", () => {
    const result = computeIncomeSummary([oneTime], "2026-05");
    expect(result.freeCents).toBe(0);
    expect(result.totalCents).toBe(0);
  });
});
