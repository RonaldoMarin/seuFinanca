import { prisma } from "@/lib/db";

/** Prefixo que identifica exclusivamente os registros criados pelo seed:demo. */
export const DEMO_PREFIX = "[demo] ";

/** Remove somente os dados de demonstração. Nunca toca em lançamentos reais. */
export async function deleteDemoData(): Promise<{ expenses: number; incomes: number }> {
  const [expenses, incomes] = await Promise.all([
    prisma.expense.deleteMany({ where: { description: { startsWith: DEMO_PREFIX } } }),
    prisma.income.deleteMany({ where: { description: { startsWith: DEMO_PREFIX } } }),
  ]);
  return { expenses: expenses.count, incomes: incomes.count };
}
