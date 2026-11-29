"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/db";
import { requireHousehold, requireUser } from "@/lib/session";
import { settingsSchema, type SettingsInput } from "@/lib/validations/finance";
import type { VoidResult } from "@/lib/actions-types";

function refresh() {
  revalidatePath("/", "layout");
}

export async function updateSettings(input: SettingsInput): Promise<VoidResult> {
  const user = await requireUser();
  const parsed = settingsSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? "Confira as configurações." };
  }
  const { name, ...householdSettings } = parsed.data;
  const { householdId } = await requireHousehold();

  await prisma.$transaction([
    prisma.user.update({ where: { id: user.id }, data: { name } }),
    prisma.householdSettings.update({
      where: { householdId },
      data: householdSettings,
    }),
  ]);
  refresh();
  return { ok: true };
}

export async function createCategory(formData: FormData): Promise<VoidResult> {
  await requireHousehold();
  const name = String(formData.get("name") ?? "").trim();
  if (name.length < 2 || name.length > 40) return { ok: false, error: "Nome inválido para a categoria." };
  const categories = await prisma.category.findMany({ select: { name: true } });
  if (categories.some((category) => category.name.toLocaleLowerCase("pt-BR") === name.toLocaleLowerCase("pt-BR"))) {
    return { ok: false, error: "Essa categoria já existe." };
  }
  const id = name
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
  try {
    await prisma.category.create({
      data: { id: `${id}-${Date.now().toString(36)}`, name, icon: "CircleEllipsis", color: "#8E8E93", sortOrder: 99 },
    });
  } catch {
    return { ok: false, error: "Não foi possível criar a categoria." };
  }
  refresh();
  return { ok: true };
}

export async function toggleCategoryEssential(id: string, essential: boolean): Promise<VoidResult> {
  await requireHousehold();
  await prisma.category.update({ where: { id }, data: { essential } });
  refresh();
  return { ok: true };
}

export async function deleteCategory(id: string): Promise<VoidResult> {
  await requireHousehold();
  const usage = await prisma.expense.count({ where: { categoryId: id } });
  if (usage > 0) return { ok: false, error: "Não é possível excluir uma categoria em uso." };
  await prisma.category.delete({ where: { id } });
  refresh();
  return { ok: true };
}
