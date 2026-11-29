import type { Metadata } from "next";
import Link from "next/link";
import { CalendarRange, ChartNoAxesColumnIncreasing, Info, ShieldCheck } from "lucide-react";
import { ForecastChart } from "@/components/features/dashboard/charts";
import { GoalsManager } from "@/components/features/goals-manager";
import { SavingsSimulator } from "@/components/features/simulator";
import { Badge } from "@/components/ui/badge";
import { Card, CardHeader } from "@/components/ui/card";
import { PageHeader } from "@/components/ui/page-header";
import { getFinanceData } from "@/lib/data";
import { formatMonthBR } from "@/lib/utils/date";
import { formatBRL } from "@/lib/utils/money";
import { parseMonth, parseView } from "@/lib/utils/params";

export const metadata: Metadata = { title: "Planejamento" };

const shortMonth = new Intl.DateTimeFormat("pt-BR", { month: "short", timeZone: "UTC" });
const monthLabel = (key: string) => {
  const [year, month] = key.split("-");
  return shortMonth.format(new Date(Date.UTC(Number(year), Number(month) - 1, 1))).replace(".", "");
};

export default async function PlanejamentoPage({
  searchParams,
}: {
  searchParams: Promise<{ view?: string | string[]; month?: string | string[] }>;
}) {
  const params = await searchParams;
  const view = parseView(params.view);
  const month = parseMonth(params.month);
  const data = await getFinanceData(view, month);
  const { reserve, savings, forecast, sixMonths } = data.summary;

  return (
    <>
      <PageHeader
        eyebrow={formatMonthBR(month)}
        title="Planejamento"
        description="Reserva, metas e previsões para transformar intenção em número."
      />

      <section className="grid gap-4 lg:grid-cols-[1fr_1fr]">
        <Card className="p-6 sm:p-7">
          <CardHeader
            title="Reserva de emergência"
            subtitle={`Custo essencial médio × ${reserve.months} meses`}
            action={<ShieldCheck className="text-[var(--green)]" size={20} aria-hidden />}
          />
          <p className="mt-5 text-[34px] font-bold tracking-[-0.05em] tabular">{formatBRL(reserve.currentCents)}</p>
          <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3">
            <div className="card-soft p-3">
              <p className="text-[11px] text-[var(--muted)]">Custo essencial/mês</p>
              <p className="mt-0.5 text-[14px] font-semibold tabular">{formatBRL(reserve.monthlyEssentialCents)}</p>
            </div>
            <div className="card-soft p-3">
              <p className="text-[11px] text-[var(--muted)]">Alvo</p>
              <p className="mt-0.5 text-[14px] font-semibold tabular">{formatBRL(reserve.targetCents)}</p>
            </div>
            <div className="card-soft p-3">
              <p className="text-[11px] text-[var(--muted)]">Falta</p>
              <p className="mt-0.5 text-[14px] font-semibold tabular">{formatBRL(reserve.missingCents)}</p>
            </div>
          </div>
          <p className="mt-4 flex items-start gap-2 text-[12px] leading-relaxed text-[var(--muted)]">
            <Info size={14} className="mt-0.5 shrink-0" aria-hidden />
            Usamos a média de até 3 meses de gastos essenciais. Ajuste a quantidade de meses em Ajustes.
          </p>
          <div className="mt-4 flex flex-wrap items-center gap-2">
            {reserve.monthsToGoal !== null ? (
              <Badge tone="accent">Alvo em {reserve.monthsToGoal} meses no ritmo atual</Badge>
            ) : (
              <Badge>Sem ritmo de poupança positivo neste mês</Badge>
            )}
            <Link href="/configuracoes" className="text-[12px] font-semibold text-[var(--accent)]">Ajustar parâmetros</Link>
          </div>
        </Card>

        <SavingsSimulator currentCents={reserve.currentCents} targetCents={reserve.targetCents} />
      </section>

      <section className="mt-4 grid gap-4 lg:grid-cols-[1fr_1fr]">
        <GoalsManager goals={data.goals} />
        <Card className="p-6 sm:p-7">
          <CardHeader title="Poupança do mês" subtitle="50/30/20 ajustado aos gastos reais" action={<ChartNoAxesColumnIncreasing className="text-[var(--accent)]" size={20} aria-hidden />} />
          <div className="mt-5 space-y-3">
            {[
              { label: "Essenciais", value: savings.essentialCents },
              { label: "Desejos", value: savings.wantsCents },
              { label: "Poupança realizada", value: savings.savingsCents },
              { label: `Alvo (${savings.targetPercent}%)`, value: savings.suggestedCents },
            ].map((item) => (
              <div key={item.label} className="flex items-center justify-between border-b border-[var(--line)] pb-2 last:border-0">
                <span className="text-[13px] text-[var(--muted)]">{item.label}</span>
                <span className="text-[14px] font-semibold tabular">{formatBRL(item.value)}</span>
              </div>
            ))}
          </div>
          <p className="mt-4 text-[12px] leading-relaxed text-[var(--muted)]">
            {savings.hasData
              ? `Você guardou ${formatBRL(savings.savingsCents)}. ${savings.differenceCents >= 0 ? "Sobra" : "Falta"} ${formatBRL(Math.abs(savings.differenceCents))} para o alvo.`
              : "Cadastre renda livre para calcular o plano."}
          </p>
        </Card>
      </section>

      <Card className="mt-4 p-6 sm:p-7">
        <CardHeader title="Próximos 6 meses" subtitle="Recorrentes + parcelas futuras + média de variáveis" action={<CalendarRange className="text-[var(--accent)]" size={20} aria-hidden />} />
        <div className="mt-5">
          <ForecastChart data={sixMonths.map((point) => ({ ...point, month: monthLabel(point.month) }))} />
        </div>
        <div className="mt-4 overflow-x-auto">
          <table className="w-full min-w-[520px] text-left text-[12px]">
            <thead className="text-[var(--muted)]">
              <tr>
                <th className="py-2 font-semibold">Mês</th>
                <th className="py-2 text-right font-semibold">Renda</th>
                <th className="py-2 text-right font-semibold">Gasto previsto</th>
                <th className="py-2 text-right font-semibold">Saldo</th>
                <th className="py-2 text-right font-semibold">Acumulado</th>
              </tr>
            </thead>
            <tbody className="tabular">
              {sixMonths.map((point) => (
                <tr key={point.month} className="border-t border-[var(--line)]">
                  <td className="py-2.5 font-medium">{monthLabel(point.month)}</td>
                  <td className="py-2.5 text-right">{formatBRL(point.incomeCents)}</td>
                  <td className="py-2.5 text-right">{formatBRL(point.expenseCents)}</td>
                  <td className={`py-2.5 text-right font-semibold ${point.balanceCents < 0 ? "text-[var(--red)]" : "text-[var(--green)]"}`}>
                    {formatBRL(point.balanceCents)}
                  </td>
                  <td className="py-2.5 text-right">{formatBRL(point.cumulativeCents)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {forecast.alert ? (
          <p className="mt-4 rounded-2xl bg-[var(--red)]/10 px-4 py-3 text-[13px] font-medium text-[var(--red)]">
            Atenção: o mês atual pode fechar com saldo negativo.
          </p>
        ) : null}
      </Card>
    </>
  );
}
