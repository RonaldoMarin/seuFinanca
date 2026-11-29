import "dotenv/config";
import { parseAllowedEmails } from "@/lib/allowlist";
import { prisma } from "@/lib/db";
import type { PaymentMethod } from "@/lib/finance";
import { addMonths, currentMonthKey, dateOnly, parseMonth } from "@/lib/utils/date";
import { DEMO_PREFIX, deleteDemoData } from "./demo";

type ExpenseSeed = {
  userIndex: number;
  categoryId: string;
  description: string;
  amountCents: number;
  day: number;
  type: "FIXO" | "VARIAVEL";
  recurring?: boolean;
  scope?: "PESSOAL" | "COMPARTILHADO";
  paymentMethod?: PaymentMethod;
};

type IncomeSeed = {
  type: "SALARIO" | "VALE_ALIMENTACAO" | "VALE_TRANSPORTE" | "EXTRA" | "OUTRO";
  description: string;
  amountCents: number;
  day: number;
};

const expenses: ExpenseSeed[] = [
  { userIndex: 0, categoryId: "moradia", description: "Aluguel", amountCents: 220_000, day: 5, type: "FIXO", recurring: true, scope: "COMPARTILHADO" },
  { userIndex: 0, categoryId: "assinaturas", description: "Internet e luz", amountCents: 24_500, day: 10, type: "FIXO", recurring: true, scope: "COMPARTILHADO" },
  { userIndex: 0, categoryId: "mercado", description: "Mercado da semana", amountCents: 46_000, day: 12, type: "VARIAVEL", paymentMethod: "VALE_ALIMENTACAO", scope: "COMPARTILHADO" },
  { userIndex: 0, categoryId: "mercado", description: "Mercado da semana", amountCents: 38_000, day: 26, type: "VARIAVEL", paymentMethod: "VALE_ALIMENTACAO", scope: "COMPARTILHADO" },
  { userIndex: 0, categoryId: "alimentacao-fora", description: "Almoço no trabalho", amountCents: 22_400, day: 15, type: "VARIAVEL", paymentMethod: "VALE_ALIMENTACAO" },
  { userIndex: 0, categoryId: "transporte", description: "Combustível", amountCents: 18_000, day: 18, type: "VARIAVEL", paymentMethod: "VALE_TRANSPORTE" },
  { userIndex: 0, categoryId: "dividas", description: "Parcela do financiamento", amountCents: 65_000, day: 20, type: "FIXO", recurring: true, paymentMethod: "CREDITO" },
  { userIndex: 0, categoryId: "lazer", description: "Cinema e jantar", amountCents: 15_000, day: 23, type: "VARIAVEL", paymentMethod: "CREDITO" },
  { userIndex: 1, categoryId: "mercado", description: "Compras da casa", amountCents: 28_000, day: 8, type: "VARIAVEL", paymentMethod: "VALE_ALIMENTACAO", scope: "COMPARTILHADO" },
  { userIndex: 1, categoryId: "transporte", description: "Passagem de ônibus", amountCents: 12_000, day: 9, type: "VARIAVEL", paymentMethod: "VALE_TRANSPORTE" },
  { userIndex: 1, categoryId: "alimentacao-fora", description: "Café com amigas", amountCents: 9_500, day: 14, type: "VARIAVEL" },
  { userIndex: 1, categoryId: "saude", description: "Farmácia", amountCents: 17_000, day: 17, type: "VARIAVEL" },
  { userIndex: 1, categoryId: "assinaturas", description: "Streaming", amountCents: 5_500, day: 6, type: "FIXO", recurring: true },
  { userIndex: 1, categoryId: "educacao", description: "Curso online", amountCents: 19_900, day: 11, type: "FIXO", recurring: true, paymentMethod: "CREDITO" },
  { userIndex: 1, categoryId: "pets", description: "Ração", amountCents: 16_000, day: 21, type: "VARIAVEL" },
];

async function main() {
  const emails = parseAllowedEmails();
  if (emails.length < 2) throw new Error("ALLOWED_EMAILS precisa ter os dois e-mails do casal.");

  const users = [];
  for (const email of emails) {
    const user = await prisma.user.findUnique({ where: { email } });
    if (!user) throw new Error(`Execute npm run seed antes do seed:demo (${email}).`);
    users.push(user);
  }

  const household = await prisma.household.findFirst({
    where: { members: { some: { userId: users[0]!.id } } },
  });
  if (!household) throw new Error("Núcleo familiar não encontrado. Rode npm run seed.");

  await deleteDemoData();

  const thisMonth = currentMonthKey();
  for (let offset = 2; offset >= 0; offset -= 1) {
    const month = addMonths(thisMonth, -offset);
    const { year, month: m } = parseMonth(month);
    const date = (day: number) => dateOnly(year, m, Math.min(day, new Date(Date.UTC(year, m, 0)).getUTCDate()));
    const monthStart = date(1);
    const variation = 1 + (2 - offset) * 0.03;

    for (const [index, user] of users.entries()) {
      const salary = index === 0 ? 650_000 : 420_000;
      const voucher = index === 0 ? 90_000 : 70_000;
      const transport = index === 0 ? 25_000 : 20_000;
      const incomes: IncomeSeed[] = [
        { type: "SALARIO", description: "Salário", amountCents: salary, day: 5 },
        { type: "VALE_ALIMENTACAO", description: "Vale-alimentação", amountCents: voucher, day: 5 },
        { type: "VALE_TRANSPORTE", description: "Vale-transporte", amountCents: transport, day: 5 },
      ];
      if (offset === 0 || offset === 2) {
        incomes.push({ type: "EXTRA", description: "Trabalho extra", amountCents: index === 0 ? 80_000 : 45_000, day: 22 });
      }
      for (const income of incomes) {
        await prisma.income.create({
          data: {
            userId: user.id,
            type: income.type,
            description: `${DEMO_PREFIX}${income.description}`,
            amountCents: income.amountCents,
            recurring: income.type !== "EXTRA",
            dayOfMonth: income.day,
            startDate: monthStart,
          },
        });
      }
    }

    for (const item of expenses) {
      const user = users[item.userIndex];
      if (!user) continue;
      await prisma.expense.create({
        data: {
          userId: user.id,
          householdId: household.id,
          categoryId: item.categoryId,
          description: `${DEMO_PREFIX}${item.description}`,
          amountCents: Math.round(item.amountCents * variation),
          date: date(item.day),
          type: item.type,
          recurring: item.recurring ?? false,
          scope: item.scope ?? "PESSOAL",
          paymentMethod: item.paymentMethod ?? "DINHEIRO_LIVRE",
        },
      });
    }
  }

  console.log("Dados de demonstração criados para os últimos 3 meses.");
}

main()
  .catch((error: unknown) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
