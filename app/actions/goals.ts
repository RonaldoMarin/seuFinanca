"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/db";
import { requireHousehold } from "@/lib/session";
import { goalSchema, type GoalInput } from "@/lib/validations/finance";
import type { SaveResult, VoidResult } from "@/lib/actions-types";

function refresh() {
  revalidatePath("/", "layout");
}

export async function saveGoal(input: GoalInput): Promise<SaveResult> {
  const { householdId } = await requireHousehold();
  const parsed = goalSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? "Confira os dados da meta." };
  }
  const data = parsed.data;
  const payload = {
    name: data.name,
    targetCents: data.target,
    currentCents: data.current,
  };

  if (data.id) {
    const updated = await prisma.goal.updateMany({
      where: { id: data.id, householdId },
      data: payload,
    });
    if (updated.count === 0) return { ok: false, error: "Meta não encontrada." };
    refresh();
    return { ok: true, id: data.id };
  }

  const created = await prisma.goal.create({ data: { ...payload, householdId } });
  refresh();
  return { ok: true, id: created.id };
}

export async function deleteGoal(id: string): Promise<VoidResult> {
  const { householdId } = await requireHousehold();
  const result = await prisma.goal.deleteMany({ where: { id, householdId } });
  if (result.count === 0) return { ok: false, error: "Meta não encontrada." };
  refresh();
  return { ok: true };
}
