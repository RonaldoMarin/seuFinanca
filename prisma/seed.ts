import "dotenv/config";
import { normalizeEmail, parseAllowedEmails } from "@/lib/allowlist";
import { prisma } from "@/lib/db";
import { defaultCategories } from "./categories";

async function main() {
  const emails = parseAllowedEmails();
  if (emails.length === 0) {
    throw new Error("ALLOWED_EMAILS não configurado. Copie .env.example para .env.");
  }

  for (const category of defaultCategories) {
    await prisma.category.upsert({
      where: { id: category.id },
      update: {
        name: category.name,
        icon: category.icon,
        color: category.color,
        essential: category.essential,
        sortOrder: category.sortOrder,
      },
      create: category,
    });
  }

  const users = [];
  for (const [index, email] of emails.entries()) {
    const user = await prisma.user.upsert({
      where: { email },
      update: {},
      create: {
        email,
        name: index === 0 ? "Ronaldo" : "Emanuella",
        passwordHash: null,
      },
    });
    users.push(user);
  }

  let household = await prisma.household.findFirst({
    where: { members: { some: { userId: users[0]?.id ?? "" } } },
  });
  if (!household) household = await prisma.household.create({ data: { name: "Nosso lar" } });

  for (const user of users) {
    await prisma.householdMember.upsert({
      where: { householdId_userId: { householdId: household.id, userId: user.id } },
      update: {},
      create: { householdId: household.id, userId: user.id },
    });
  }

  await prisma.householdSettings.upsert({
    where: { householdId: household.id },
    update: {},
    create: { householdId: household.id },
  });

  const goals = [
    { name: "Reserva de emergência", kind: "RESERVA" as const, targetCents: 2_400_000 },
    { name: "Viagem dos sonhos", kind: "META" as const, targetCents: 1_200_000 },
  ];
  for (const goal of goals) {
    const existing = await prisma.goal.findFirst({
      where: { householdId: household.id, kind: goal.kind },
    });
    if (!existing) {
      await prisma.goal.create({
        data: { ...goal, householdId: household.id, currentCents: goal.kind === "RESERVA" ? 450_000 : 120_000 },
      });
    }
  }

  await prisma.account.upsert({
    where: { householdId_name: { householdId: household.id, name: "Conta principal" } },
    update: {},
    create: { householdId: household.id, name: "Conta principal" },
  });

  console.log(
    `Seed concluído: ${defaultCategories.length} categorias, ${users.length} usuários (${emails.map(normalizeEmail).join(", ")}).`,
  );
  console.log("Primeiro acesso: entre com seu e-mail e crie uma senha.");
}

main()
  .catch((error: unknown) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
