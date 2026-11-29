"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/db";
import { requireHousehold, requireUser } from "@/lib/session";
import { expenseSchema, type ExpenseInput } from "@/lib/validations/finance";
import type { SaveResult, VoidResult } from "@/lib/actions-types";

function refresh() {
  revalidatePath("/", "layout");
}

export async function saveExpense(input: ExpenseInput): Promise<SaveResult> {
  const user = await requireUser();
  const parsed = expenseSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? "Confira os dados do gasto." };
  }
  const data = parsed.data;
  const context = await requireHousehold();

  const category = await prisma.category.findUnique({ where: { id: data.categoryId } });
  if (!category) return { ok: false, error: "Categoria inválida." };

  const payload = {
    description: data.description,
    amountCents: data.amount,
    date: data.date,
    categoryId: data.categoryId,
    type: data.type,
    scope: data.scope,
    paymentMethod: data.paymentMethod,
    recurring: data.recurring,
    installmentsTotal: data.installmentsTotal,
    installmentsCurrent: data.installmentsCurrent,
    splitPercent: data.splitPercent,
  };

  if (data.id) {
    const updated = await prisma.expense.updateMany({
      where: { id: data.id, userId: user.id },
      data: payload,
    });
    if (updated.count === 0) return { ok: false, error: "Gasto não encontrado." };
    refresh();
    return { ok: true, id: data.id };
  }

  const created = await prisma.expense.create({
    data: { ...payload, userId: user.id, householdId: context.householdId },
  });
  refresh();
  return { ok: true, id: created.id };
}

export async function deleteExpense(id: string): Promise<VoidResult> {
  const user = await requireUser();
  const result = await prisma.expense.updateMany({
    where: { id, userId: user.id, deletedAt: null },
    data: { deletedAt: new Date() },
  });
  if (result.count === 0) return { ok: false, error: "Gasto não encontrado." };
  refresh();
  return { ok: true };
}

export async function undoDeleteExpense(id: string): Promise<VoidResult> {
  const user = await requireUser();
  const result = await prisma.expense.updateMany({
    where: { id, userId: user.id, deletedAt: { not: null } },
    data: { deletedAt: null },
  });
  if (result.count === 0) return { ok: false, error: "Não foi possível desfazer." };
  refresh();
  return { ok: true };
}
