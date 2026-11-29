import { prisma } from "@/lib/db";
import {
  averageVariableMonthly,
  buildInsights,
  computeCategoryTotals,
  computeCommitment,
  computeEmergencyReserve,
  computeExpenseShareCents,
  computeIncomeSummary,
  computeMonthlyEvolution,
  computeSavingsPlan,
  computeSharedSplit,
  computeVoucherUsage,
  expensesForPartnerView,
  expenseOccurrencesForMonth,
  forecastMonth,
  forecastSixMonths,
  incomeForMonth,
  type CategoryTotal,
  type FinanceExpense,
  type PaymentMethod,
  type FinanceIncome,
  type SplitResult,
} from "@/lib/finance";
import { isPrimaryEmail, normalizeEmail } from "@/lib/allowlist";
import { requireHousehold } from "@/lib/session";
import { monthKey } from "@/lib/utils/date";
import type { ViewMode } from "@/lib/utils/params";

export type Person = { id: string; name: string; email: string; isSelf: boolean };

export type HouseholdContext = {
  user: { id: string; email: string; name: string | null; householdId: string };
  persons: Person[];
  first: Person;
  second: Person;
  settings: {
    splitPercentFirst: number;
    proportionalSplit: boolean;
    reserveMonths: number;
    savingsTargetPercent: number;
  };
  categories: Array<{ id: string; name: string; icon: string; color: string; essential: boolean }>;
};

export async function getHouseholdContext(): Promise<HouseholdContext> {
  const user = await requireHousehold();
  const [memberships, settings, categories] = await Promise.all([
    prisma.householdMember.findMany({
      where: { householdId: user.householdId },
      include: { user: true },
    }),
    prisma.householdSettings.findUnique({ where: { householdId: user.householdId } }),
    prisma.category.findMany({ orderBy: { sortOrder: "asc" } }),
  ]);

  const persons: Person[] = memberships
    .map((membership) => ({
      id: membership.user.id,
      name: membership.user.name ?? membership.user.email.split("@")[0] ?? "Pessoa",
      email: normalizeEmail(membership.user.email),
      isSelf: membership.user.id === user.id,
    }))
    .sort((a, b) => a.email.localeCompare(b.email));

  const primary = persons.find((person) => isPrimaryEmail(person.email)) ?? persons[0];
  const second = persons.find((person) => person.id !== primary?.id) ?? primary;
  if (!primary || !second) throw new Error("Cadastre as duas pessoas do casal com npm run seed.");

  return {
    user: { id: user.id, email: user.email, name: user.name, householdId: user.householdId },
    persons,
    first: primary,
    second,
    settings: {
      splitPercentFirst: settings?.splitPercentFirst ?? 50,
      proportionalSplit: settings?.proportionalSplit ?? false,
      reserveMonths: settings?.reserveMonths ?? 6,
      savingsTargetPercent: settings?.savingsTargetPercent ?? 20,
    },
    categories: categories.map((category) => ({
      id: category.id,
      name: category.name,
      icon: category.icon,
      color: category.color,
      essential: category.essential,
    })),
  };
}

export type ExpenseRow = {
  /** Chave estável e única por ocorrência (um gasto pode gerar várias linhas). */
  rowKey: string;
  id: string;
  originalId: string;
  description: string;
  amountCents: number;
  date: string;
  categoryId: string;
  categoryName: string;
  categoryColor: string;
  categoryIcon: string;
  type: "FIXO" | "VARIAVEL";
  scope: "PESSOAL" | "COMPARTILHADO";
  paymentMethod: PaymentMethod;
  personName: string;
  isMine: boolean;
  virtual: boolean;
  recurring: boolean;
  showDetail: boolean;
  canEdit: boolean;
  splitPercent: number | null;
  installments: string | null;
};

export type IncomeRow = {
  id: string;
  description: string;
  amountCents: number;
  day: number;
  type: FinanceIncome["type"];
  recurring: boolean;
  startDate: string;
  personName: string;
  isMine: boolean;
  virtual: boolean;
  canEdit: boolean;
};

export type FinanceData = {
  view: ViewMode;
  month: string;
  context: HouseholdContext;
  self: Person;
  partner: Person;
  incomes: FinanceIncome[];
  expenses: FinanceExpense[];
  incomeRows: IncomeRow[];
  expenseRows: ExpenseRow[];
  partnerPersonalByCategory: Array<CategoryTotal & { name: string }>;
  split: SplitResult;
  summary: {
    income: ReturnType<typeof computeIncomeSummary>;
    vouchers: ReturnType<typeof computeVoucherUsage>;
    commitment: ReturnType<typeof computeCommitment>;
    categories: CategoryTotal[];
    savings: ReturnType<typeof computeSavingsPlan>;
    reserve: ReturnType<typeof computeEmergencyReserve>;
    forecast: ReturnType<typeof forecastMonth>;
    sixMonths: ReturnType<typeof forecastSixMonths>;
    evolution: ReturnType<typeof computeMonthlyEvolution>;
    insights: string[];
  };
  goals: Array<{ id: string; name: string; kind: "RESERVA" | "META"; targetCents: number; currentCents: number }>;
  hasAnyData: boolean;
};

function toFinanceIncome(row: {
  id: string;
  userId: string;
  type: FinanceIncome["type"];
  description: string;
  amountCents: number;
  recurring: boolean;
  dayOfMonth: number | null;
  startDate: Date;
  endDate: Date | null;
}): FinanceIncome {
  return { ...row };
}

function toFinanceExpense(row: {
  id: string;
  userId: string;
  categoryId: string;
  description: string;
  amountCents: number;
  date: Date;
  type: FinanceExpense["type"];
  recurring: boolean;
  installmentsTotal: number | null;
  installmentsCurrent: number | null;
  scope: FinanceExpense["scope"];
  paymentMethod: FinanceExpense["paymentMethod"];
  splitPercent: number | null;
  category: { essential: boolean };
}): FinanceExpense {
  return {
    id: row.id,
    userId: row.userId,
    categoryId: row.categoryId,
    description: row.description,
    amountCents: row.amountCents,
    date: row.date,
    type: row.type,
    recurring: row.recurring,
    installmentsTotal: row.installmentsTotal,
    installmentsCurrent: row.installmentsCurrent,
    scope: row.scope,
    paymentMethod: row.paymentMethod,
    categoryEssential: row.category.essential,
    splitPercent: row.splitPercent,
  };
}

export async function getFinanceData(view: ViewMode, month: string): Promise<FinanceData> {
  const context = await getHouseholdContext();
  const ids = context.persons.map((person) => person.id);
  const [incomeRecords, expenseRecords, goals] = await Promise.all([
    prisma.income.findMany({
      where: { userId: { in: ids }, deletedAt: null },
      orderBy: { startDate: "desc" },
    }),
    prisma.expense.findMany({
      where: { userId: { in: ids }, deletedAt: null },
      include: { category: true },
      orderBy: { date: "desc" },
    }),
    prisma.goal.findMany({ where: { householdId: context.user.householdId } }),
  ]);

  const incomes = incomeRecords.map(toFinanceIncome);
  const expenses = expenseRecords.map(toFinanceExpense);
  const self = context.persons.find((person) => person.id === context.user.id)!;
  const partner = context.persons.find((person) => person.id !== context.user.id) ?? self;
  const myIncomes = incomes.filter((income) => income.userId === self.id);
  const partnerIncomes = incomes.filter((income) => income.userId === partner.id);
  const myExpenses = expenses.filter((expense) => expense.userId === self.id);
  const partnerExpenses = expenses.filter((expense) => expense.userId === partner.id);
  const allShared = expenses.filter((expense) => expense.scope === "COMPARTILHADO");

  const freeIncomeByUser: Record<string, number> = Object.fromEntries(
    context.persons.map((person) => [
      person.id,
      computeIncomeSummary(incomes.filter((income) => income.userId === person.id), month).freeCents,
    ]),
  );

  const split = computeSharedSplit({
    expenses: allShared,
    incomesSummaryByUser: freeIncomeByUser,
    month,
    firstUserId: context.first.id,
    secondUserId: context.second.id,
    settings: {
      splitPercentFirst: context.settings.splitPercentFirst,
      proportionalSplit: context.settings.proportionalSplit,
    },
  });

  const incomesForView = view === "eu" ? myIncomes : view === "outro" ? partnerIncomes : incomes;
  let expensesForView: FinanceExpense[];
  if (view === "eu") {
    expensesForView = myExpenses.map((expense) =>
      expense.scope === "COMPARTILHADO"
        ? {
            ...expense,
            amountCents: computeExpenseShareCents(
              { ...expense, occurrenceDate: expense.date, generated: false, originalId: expense.id },
              self.id,
              {
                splitPercentFirst: context.settings.splitPercentFirst,
                proportionalSplit: context.settings.proportionalSplit,
              },
              freeIncomeByUser,
              context.first.id,
              context.second.id,
            ),
          }
        : expense,
    );
  } else if (view === "outro") {
    expensesForView = expensesForPartnerView(partnerExpenses, allShared);
  } else {
    expensesForView = expenses;
  }

  const personById = new Map(context.persons.map((person) => [person.id, person]));
  const categoryById = new Map(context.categories.map((category) => [category.id, category]));
  const categoryName = (id: string) => categoryById.get(id)?.name ?? "Outros";

  const expenseRows: ExpenseRow[] = expenseOccurrencesForMonth(expensesForView, month)
    // Na visão da outra pessoa, gastos pessoais dela aparecem só agregados por categoria.
    .filter((occurrence) => view !== "outro" || occurrence.scope === "COMPARTILHADO")
    .map((occurrence, index) => {
      const category = categoryById.get(occurrence.categoryId);
      const person = personById.get(occurrence.userId);
      const showDetail = view !== "outro" || occurrence.scope === "COMPARTILHADO";
      const occurrenceDate = occurrence.occurrenceDate.toISOString().slice(0, 10);
      return {
        rowKey: `${occurrence.originalId}-${occurrenceDate}-${index}`,
        id: occurrence.originalId,
        originalId: occurrence.originalId,
        description: occurrence.description,
        amountCents: occurrence.amountCents,
        date: occurrenceDate,
        categoryId: occurrence.categoryId,
        categoryName: category?.name ?? "Outros",
        categoryColor: category?.color ?? "#8E8E93",
        categoryIcon: category?.icon ?? "CircleEllipsis",
        type: occurrence.type,
        scope: occurrence.scope,
        paymentMethod: occurrence.paymentMethod,
        personName: person?.name ?? "Pessoa",
        isMine: occurrence.userId === self.id,
        virtual: occurrence.generated,
        recurring: occurrence.recurring,
        showDetail,
        canEdit: occurrence.userId === self.id && !occurrence.generated,
        splitPercent: occurrence.splitPercent ?? null,
        installments:
          occurrence.installmentsTotal && occurrence.installmentsTotal > 1
            ? `${occurrence.installmentsCurrent ?? 1}/${occurrence.installmentsTotal}`
            : null,
      };
    });

  const incomeRows: IncomeRow[] = incomeForMonth(incomesForView, month).map((income) => {
    const occurred = monthKey(income.startDate) === month;
    return {
      id: income.id,
      description: income.description,
      amountCents: income.amountCents,
      day: income.dayOfMonth ?? income.startDate.getUTCDate(),
      type: income.type,
      recurring: income.recurring,
      startDate: income.startDate.toISOString().slice(0, 10),
      personName: personById.get(income.userId)?.name ?? "Pessoa",
      isMine: income.userId === self.id,
      virtual: !occurred,
      canEdit: income.userId === self.id && occurred,
    };
  });

  const savings = computeSavingsPlan(expensesForView, incomesForView, month, context.settings.savingsTargetPercent);
  const reserveGoal = goals.find((goal) => goal.kind === "RESERVA");
  const today = new Date();
  const reserve = computeEmergencyReserve({
    expenses: expensesForView,
    month,
    currentCents: reserveGoal?.currentCents ?? 0,
    months: context.settings.reserveMonths,
    monthlySavingsCents: Math.max(0, savings.savingsCents),
  });
  const commitment = computeCommitment(expensesForView, incomesForView, month);
  const vouchers = computeVoucherUsage(expensesForView, incomesForView, month);
  const averageVariable = averageVariableMonthly(expensesForView, month, today);

  return {
    view,
    month,
    context,
    self,
    partner,
    incomes: incomesForView,
    expenses: expensesForView,
    incomeRows,
    expenseRows,
    partnerPersonalByCategory: computeCategoryTotals(partnerExpenses, month, (e) => e.scope === "PESSOAL").map((item) => ({
      ...item,
      name: categoryName(item.categoryId),
    })),
    split,
    summary: {
      income: computeIncomeSummary(incomesForView, month),
      vouchers,
      commitment,
      categories: computeCategoryTotals(expensesForView, month),
      savings,
      reserve,
      forecast: forecastMonth({ expenses: expensesForView, incomes: incomesForView, month, today }),
      sixMonths: forecastSixMonths({ expenses: expensesForView, incomes: incomesForView, fromMonth: month, averageVariableCents: averageVariable }),
      evolution: computeMonthlyEvolution(expensesForView, month, 6),
      insights: buildInsights({
        expenses: expensesForView,
        incomes: incomesForView,
        month,
        commitment,
        mealVoucher: vouchers.meal,
        transportVoucher: vouchers.transport,
        categoryNames: Object.fromEntries(context.categories.map((category) => [category.id, category.name])),
      }),
    },
    goals: goals.map((goal) => ({
      id: goal.id,
      name: goal.name,
      kind: goal.kind,
      targetCents: goal.targetCents,
      currentCents: goal.currentCents,
    })),
    hasAnyData: incomes.length > 0 || expenses.length > 0,
  };
}

export async function getSettingsData() {
  const context = await getHouseholdContext();
  const goals = await prisma.goal.findMany({
    where: { householdId: context.user.householdId },
    orderBy: { kind: "asc" },
  });
  return { context, goals };
}
