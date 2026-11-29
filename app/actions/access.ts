"use server";

import bcrypt from "bcryptjs";
import { isEmailAllowed, normalizeEmail } from "@/lib/allowlist";
import { prisma } from "@/lib/db";
import { checkRateLimit } from "@/lib/rate-limit";
import { emailSchema, setupSchema } from "@/lib/validations/auth";

export type AccessCheck = { status: "ready" | "needs-password" | "denied" };
export type ActionResult = { ok: true } | { ok: false; error: string };

/** Camada 1: a tela pergunta, mas quem decide é o servidor. */
export async function checkEmailAccess(rawEmail: string): Promise<AccessCheck> {
  const parsed = emailSchema.safeParse(rawEmail);
  if (!parsed.success || !isEmailAllowed(parsed.data)) return { status: "denied" };
  if (!checkRateLimit(`access:${parsed.data}`)) return { status: "denied" };

  const user = await prisma.user.findUnique({ where: { email: parsed.data } });
  if (user?.passwordHash) return { status: "ready" };
  return { status: "needs-password" };
}

export async function createPassword(raw: {
  email: string;
  name: string;
  password: string;
  confirmPassword: string;
}): Promise<ActionResult> {
  const parsed = setupSchema.safeParse(raw);
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? "Dados inválidos." };
  }
  const { email, name, password } = parsed.data;
  if (!isEmailAllowed(email)) return { ok: false, error: "Não foi possível continuar. Verifique seus dados." };
  if (!checkRateLimit(`access:${email}`)) {
    return { ok: false, error: "Muitas tentativas. Aguarde alguns minutos e tente novamente." };
  }

  const existing = await prisma.user.findUnique({ where: { email } });
  if (existing?.passwordHash) {
    return { ok: false, error: "Esta conta já possui senha. Entre normalmente." };
  }

  const passwordHash = await bcrypt.hash(password, 12);
  const user =
    existing ??
    (await prisma.user.create({
      data: { email: normalizeEmail(email), name, passwordHash },
    }));

  if (existing) {
    await prisma.user.update({ where: { id: user.id }, data: { name, passwordHash } });
  }

  // Garante o vínculo com o núcleo familiar mesmo se o seed não tiver rodado antes.
  const household = await prisma.household.findFirst();
  if (household) {
    await prisma.householdMember.upsert({
      where: { householdId_userId: { householdId: household.id, userId: user.id } },
      update: {},
      create: { householdId: household.id, userId: user.id },
    });
  }

  return { ok: true };
}
