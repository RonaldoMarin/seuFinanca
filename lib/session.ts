import { auth } from "@/lib/auth";
import { isEmailAllowed, normalizeEmail } from "@/lib/allowlist";
import { prisma } from "@/lib/db";

export type SessionUser = {
  id: string;
  email: string;
  name: string | null;
};

export async function requireUser(): Promise<SessionUser> {
  const session = await auth();
  const email = normalizeEmail(session?.user?.email);
  if (!session?.user?.id || !isEmailAllowed(email)) {
    throw new Error("Sessão inválida. Entre novamente.");
  }
  return {
    id: session.user.id,
    email,
    name: session.user.name ?? null,
  };
}

export async function requireHousehold() {
  const user = await requireUser();
  const membership = await prisma.householdMember.findFirst({
    where: { userId: user.id },
    select: { householdId: true },
  });
  if (!membership) throw new Error("Núcleo familiar não encontrado.");
  return { ...user, householdId: membership.householdId };
}
