"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/db";
import { requireUser } from "@/lib/session";
import { incomeSchema, type IncomeInput } from "@/lib/validations/finance";
import type { SaveResult, VoidResult } from "@/lib/actions-types";

function refresh() {
  revalidatePath("/", "layout");
}

export async function saveIncome(input: IncomeInput): Promise<SaveResult> {
  const user = await requireUser();
  const parsed = incomeSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? "Confira os dados da entrada." };
  }
  const data = parsed.data;
  if (data.endDate && data.endDate < data.startDate) {
    return { ok: false, error: "A data final deve ser posterior à inicial." };
  }

  const payload = {
    description: data.description,
    amountCents: data.amount,
    type: data.type,
    recurring: data.recurring,
    dayOfMonth: data.dayOfMonth,
    startDate: data.startDate,
    endDate: data.endDate,
  };

  if (data.id) {
    const updated = await prisma.income.updateMany({
      where: { id: data.id, userId: user.id },
      data: payload,
    });
    if (updated.count === 0) return { ok: false, error: "Entrada não encontrada." };
    refresh();
    return { ok: true, id: data.id };
  }

  const created = await prisma.income.create({ data: { ...payload, userId: user.id } });
  refresh();
  return { ok: true, id: created.id };
}

export async function deleteIncome(id: string): Promise<VoidResult> {
  const user = await requireUser();
  const result = await prisma.income.updateMany({
    where: { id, userId: user.id, deletedAt: null },
    data: { deletedAt: new Date() },
  });
  if (result.count === 0) return { ok: false, error: "Entrada não encontrada." };
  refresh();
  return { ok: true };
}

export async function undoDeleteIncome(id: string): Promise<VoidResult> {
  const user = await requireUser();
  const result = await prisma.income.updateMany({
    where: { id, userId: user.id, deletedAt: { not: null } },
    data: { deletedAt: null },
  });
  if (result.count === 0) return { ok: false, error: "Não foi possível desfazer." };
  refresh();
  return { ok: true };
}
