import type { Metadata } from "next";
import { IncomeList } from "@/components/features/income-list";
import { Card } from "@/components/ui/card";
import { PageHeader } from "@/components/ui/page-header";
import { getFinanceData } from "@/lib/data";
import { formatMonthBR } from "@/lib/utils/date";
import { formatBRL } from "@/lib/utils/money";
import { parseMonth, parseView } from "@/lib/utils/params";

export const metadata: Metadata = { title: "Entradas" };

export default async function EntradasPage({
  searchParams,
}: {
  searchParams: Promise<{ view?: string | string[]; month?: string | string[] }>;
}) {
  const params = await searchParams;
  const view = parseView(params.view);
  const month = parseMonth(params.month);
  const data = await getFinanceData(view, month);
  const { income, vouchers } = data.summary;

  return (
    <>
      <PageHeader
        eyebrow={formatMonthBR(month)}
        title="Entradas"
        description="Salário e extras formam a renda livre. Vales têm uso restrito e aparecem separadamente."
      />

      <div className="mb-5 grid gap-3 sm:grid-cols-3">
        <Card className="p-5">
          <p className="text-[12px] font-semibold uppercase tracking-wide text-[var(--muted)]">Renda livre</p>
          <p className="mt-1 text-[24px] font-bold tabular tracking-tight text-[var(--accent)]">{formatBRL(income.freeCents)}</p>
          <p className="mt-1 text-[12px] text-[var(--muted)]">Salário + extras</p>
        </Card>
        <Card className="p-5">
          <p className="text-[12px] font-semibold uppercase tracking-wide text-[var(--muted)]">Vale-alimentação</p>
          <p className="mt-1 text-[24px] font-bold tabular tracking-tight">{formatBRL(income.mealVoucherCents)}</p>
          <p className="mt-1 text-[12px] text-[var(--muted)]">Usado: {formatBRL(vouchers.meal.usedCents)}</p>
        </Card>
        <Card className="p-5">
          <p className="text-[12px] font-semibold uppercase tracking-wide text-[var(--muted)]">Vale-transporte</p>
          <p className="mt-1 text-[24px] font-bold tabular tracking-tight">{formatBRL(income.transportVoucherCents)}</p>
          <p className="mt-1 text-[12px] text-[var(--muted)]">Usado: {formatBRL(vouchers.transport.usedCents)}</p>
        </Card>
      </div>

      <IncomeList rows={data.incomeRows} month={month} canAdd={view === "eu"} />
    </>
  );
}
