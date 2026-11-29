import "dotenv/config";
import { deleteDemoData } from "./demo";
import { prisma } from "@/lib/db";

async function main() {
  const { expenses, incomes } = await deleteDemoData();
  console.log(
    `Dados de demonstração removidos: ${expenses} gasto(s) e ${incomes} entrada(s). ` +
      "Seus lançamentos reais, metas e configurações foram mantidos.",
  );
}

main()
  .catch((error: unknown) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
