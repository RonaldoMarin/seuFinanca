import type { Metadata } from "next";
import { EyeOff, ReceiptText } from "lucide-react";
import { ExpenseList } from "@/components/features/expense-list";
import { Card, CardHeader } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/feedback";
import { PageHeader } from "@/components/ui/page-header";
import { getFinanceData } from "@/lib/data";
import { formatMonthBR } from "@/lib/utils/date";
import { formatBRL } from "@/lib/utils/money";
import { parseMonth, parseView } from "@/lib/utils/params";

export const metadata: Metadata = { title: "Lançamentos" };

export default async function LancamentosPage({
  searchParams,
}: {
  searchParams: Promise<{ view?: string | string[]; month?: string | string[] }>;
}) {
  const params = await searchParams;
  const view = parseView(params.view);
  const month = parseMonth(params.month);
  const data = await getFinanceData(view, month);
  const isOther = view === "outro";

  return (
    <>
      <PageHeader
        eyebrow={formatMonthBR(month)}
        title="Lançamentos"
        description={
          view === "nos"
            ? "Todos os gastos do casal, inclusive os compartilhados."
            : isOther
              ? `Compartilhados completos e gastos pessoais de ${data.partner.name} apenas por categoria.`
              : "Seus gastos, com a sua parte dos compartilhados já aplicada."
        }
      />

      {isOther ? (
        <Card className="mb-5 p-5">
          <CardHeader
            title={`Gastos pessoais de ${data.partner.name}`}
            subtitle="Visão agregada por categoria — detalhes permanecidos privados."
          />
          {data.partnerPersonalByCategory.length === 0 ? (
            <EmptyState icon={EyeOff} title="Sem gastos pessoais" description="Nada foi lançado para esta pessoa no mês." />
          ) : (
            <ul className="mt-4 space-y-2">
              {data.partnerPersonalByCategory.map((item) => (
                <li key={item.categoryId} className="flex items-center justify-between rounded-2xl bg-[var(--card-2)] px-4 py-3">
                  <span className="text-[14px] font-medium">{item.name}</span>
                  <span className="text-[14px] font-semibold tabular">{formatBRL(item.totalCents)}</span>
                </li>
              ))}
            </ul>
          )}
        </Card>
      ) : null}

      {view === "nos" && data.split.settlement ? (
        <Card className="mb-5 flex flex-col gap-2 p-5 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="text-[13px] font-semibold">Acerto de compartilhados</p>
            <p className="mt-1 text-[13px] text-[var(--muted)]">
              Quem pagou mais que a parte justa deve receber a diferença.
            </p>
          </div>
          <p className="text-[15px] font-semibold tabular">
            {formatBRL(data.split.settlement.amountCents)}
          </p>
        </Card>
      ) : null}

      <ExpenseList
        rows={data.expenseRows.filter((row) => row.showDetail)}
        categories={data.context.categories}
        month={month}
        canAdd={view === "eu"}
      />

      {view !== "eu" ? (
        <p className="mt-5 flex items-center gap-2 text-[12px] text-[var(--muted)]">
          <ReceiptText size={14} aria-hidden />
          Para editar ou excluir, use a visão “Eu” com o lançamento da sua autoria.
        </p>
      ) : null}
    </>
  );
}
