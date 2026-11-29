import type { Metadata } from "next";
import Link from "next/link";
import {
  ArrowRight,
  CalendarClock,
  CircleAlert,
  Lightbulb,
  PiggyBank,
  Sparkles,
  Target,
  TrendingDown,
  TrendingUp,
} from "lucide-react";
import { CategoryDonut, EvolutionChart, ForecastChart } from "@/components/features/dashboard/charts";
import { Gauge } from "@/components/features/dashboard/gauge";
import { CategoryIcon } from "@/components/features/category-icon";
import { Badge } from "@/components/ui/badge";
import { Card, CardHeader } from "@/components/ui/card";
import { CountUp, EmptyState, Progress } from "@/components/ui/feedback";
import { PageHeader } from "@/components/ui/page-header";
import { getFinanceData } from "@/lib/data";
import { formatMonthBR } from "@/lib/utils/date";
import { formatBRL, percent } from "@/lib/utils/money";
import { parseMonth, parseView } from "@/lib/utils/params";

export const metadata: Metadata = { title: "Início" };

const shortMonth = new Intl.DateTimeFormat("pt-BR", { month: "short", timeZone: "UTC" });

function monthLabel(key: string) {
  const [year, month] = key.split("-");
  return shortMonth.format(new Date(Date.UTC(Number(year), Number(month) - 1, 1))).replace(".", "");
}

export default async function DashboardPage({
  searchParams,
}: {
  searchParams: Promise<{ view?: string | string[]; month?: string | string[] }>;
}) {
  const params = await searchParams;
  const view = parseView(params.view);
  const month = parseMonth(params.month);
  const data = await getFinanceData(view, month);
  const { income, vouchers, commitment, categories, savings, reserve, forecast, sixMonths, evolution, insights } = data.summary;

  const actualBalance = income.freeCents - forecast.spentCents;
  const viewTitle = view === "nos" ? "Visão do casal" : view === "outro" ? `Visão de ${data.partner.name}` : "Sua visão";
  const reserveGoal = data.goals.find((goal) => goal.kind === "RESERVA");

  const donut = categories.map((item) => ({
    name: data.context.categories.find((category) => category.id === item.categoryId)?.name ?? "Outros",
    value: item.totalCents,
    color: data.context.categories.find((category) => category.id === item.categoryId)?.color ?? "#8E8E93",
  }));

  return (
    <>
      <PageHeader
        eyebrow={`${viewTitle} · ${formatMonthBR(month)}`}
        title="Início"
        description="Uma leitura simples de para onde foi o dinheiro e o que vem pela frente."
      />

      {!data.hasAnyData ? (
        <Card className="mb-6">
          <EmptyState
            icon={Sparkles}
            title="Vamos começar pelo básico?"
            description="Cadastre uma entrada e alguns gastos para liberar saldo, comprometimento, metas e previsões."
            action={
              <div className="flex flex-wrap justify-center gap-2">
                <Link href="/entradas?view=eu" className="inline-flex h-11 items-center gap-2 rounded-2xl bg-[var(--accent)] px-4 text-sm font-semibold text-white">
                  Cadastrar entrada
                </Link>
                <Link href="/lancamentos?view=eu" className="inline-flex h-11 items-center gap-2 rounded-2xl border border-[var(--line)] bg-[var(--card-2)] px-4 text-sm font-semibold">
                  Cadastrar gasto
                </Link>
              </div>
            }
          />
        </Card>
      ) : null}

      {/* Saldo + comprometimento */}
      <section className="grid gap-4 lg:grid-cols-[1.35fr_1fr]">
        <Card className="relative overflow-hidden p-6 sm:p-7">
          <div className="pointer-events-none absolute -right-16 -top-20 size-56 rounded-full bg-[var(--accent)]/10 blur-3xl" aria-hidden />
          <div className="relative">
            <div className="flex items-center justify-between gap-3">
              <p className="text-[13px] font-semibold uppercase tracking-wide text-[var(--muted)]">Saldo de dinheiro livre</p>
              <Badge tone={forecast.alert ? "danger" : "accent"}>
                {forecast.alert ? <CircleAlert size={12} aria-hidden /> : <TrendingUp size={12} aria-hidden />}
                {forecast.alert ? "Atenção" : "No caminho"}
              </Badge>
            </div>
            <p className="mt-3 text-[38px] font-bold leading-none tracking-[-0.05em] sm:text-[46px]">
              <CountUp value={actualBalance} />
            </p>
            <p className="mt-2 text-[13px] text-[var(--muted)]">Já lançado neste mês</p>
            <div className="mt-6 grid gap-3 border-t border-[var(--line)] pt-5 sm:grid-cols-2">
              <div>
                <p className="text-[12px] text-[var(--muted)]">Fechamento projetado</p>
                <p className={`mt-0.5 text-[18px] font-semibold tabular ${forecast.alert ? "text-[var(--red)]" : "text-[var(--green)]"}`}>
                  {formatBRL(forecast.projectedBalanceCents)}
                </p>
              </div>
              <div>
                <p className="text-[12px] text-[var(--muted)]">Renda livre do mês</p>
                <p className="mt-0.5 text-[18px] font-semibold tabular">{formatBRL(income.freeCents)}</p>
              </div>
            </div>
          </div>
        </Card>

        <Card className="p-6 sm:p-7">
          <CardHeader title="Comprometimento da renda" subtitle="Fixos, parcelas e crédito sobre a renda livre" />
          <div className="mt-3">
            <Gauge ratio={commitment.ratio} level={commitment.level} />
          </div>
          <p className="mt-2 text-center text-[12px] text-[var(--muted)]">
            <span className="tabular font-semibold text-[var(--fg)]">{formatBRL(commitment.obligationCents)}</span> comprometidos
          </p>
          <div className="mt-5 grid grid-cols-3 gap-2 border-t border-[var(--line)] pt-4 text-center">
            <div>
              <p className="text-[10px] font-semibold uppercase tracking-wide text-[var(--muted)]">Débito</p>
              <p className="mt-1 text-[13px] font-semibold tabular">{formatBRL(commitment.debitCents)}</p>
            </div>
            <div>
              <p className="text-[10px] font-semibold uppercase tracking-wide text-[var(--muted)]">Crédito</p>
              <p className={`mt-1 text-[13px] font-semibold tabular ${commitment.creditCents > 0 ? "text-[var(--accent)]" : ""}`}>
                {formatBRL(commitment.creditCents)}
              </p>
            </div>
            <div>
              <p className="text-[10px] font-semibold uppercase tracking-wide text-[var(--muted)]">Vales</p>
              <p className="mt-1 text-[13px] font-semibold tabular">{formatBRL(commitment.voucherCents)}</p>
            </div>
          </div>
          <p className="mt-3 text-center text-[11px] leading-relaxed text-[var(--muted)]">
            Crédito é fatura futura; fixos e parcelas no cartão não entram duas vezes. Vales não usam renda livre.
          </p>
        </Card>
      </section>

      {/* Vales */}
      <Card className="mt-4 p-6 sm:p-7">
        <CardHeader title="Vales com uso restrito" subtitle="VA só para alimentação · VT só para transporte" />
        <div className="mt-5 grid gap-6 sm:grid-cols-2">
          {[
            { label: "Vale-alimentação", data: vouchers.meal, icon: "UtensilsCrossed" },
            { label: "Vale-transporte", data: vouchers.transport, icon: "Car" },
          ].map((item) => {
            const usedRatio = item.data.availableCents > 0 ? item.data.usedCents / item.data.availableCents : 0;
            const short = item.data.status === "short";
            return (
              <div key={item.label}>
                <div className="flex items-center gap-2">
                  <span className="grid size-8 place-items-center rounded-xl bg-[var(--accent-soft)] text-[var(--accent)]">
                    <CategoryIcon name={item.icon} size={16} />
                  </span>
                  <p className="text-[14px] font-semibold">{item.label}</p>
                  {short ? <Badge tone="danger">Falta</Badge> : null}
                </div>
                <p className="mt-3 text-[13px] text-[var(--muted)]">
                  Usado <span className="font-semibold text-[var(--fg)] tabular">{formatBRL(item.data.usedCents)}</span> de{" "}
                  <span className="tabular">{formatBRL(item.data.availableCents)}</span>
                </p>
                <Progress className="mt-2" value={usedRatio} tone={short ? "danger" : "accent"} />
                <p className={`mt-2 text-[12px] font-medium ${short ? "text-[var(--red)]" : "text-[var(--muted)]"}`}>
                  {item.data.status === "none"
                    ? "Sem vale lançado neste mês."
                    : short
                      ? `Faltam ${formatBRL(-item.data.remainingCents)} para cobrir o uso.`
                      : `Sobra ${formatBRL(item.data.remainingCents)} para usar.`}
                  {item.data.misusedCents > 0 ? ` ${formatBRL(item.data.misusedCents)} usados fora de transporte.` : ""}
                </p>
              </div>
            );
          })}
        </div>
      </Card>

      {/* Reserva e meta */}
      <section className="mt-4 grid gap-4 lg:grid-cols-2">
        <Card className="p-6 sm:p-7">
          <CardHeader
            title="Reserva de emergência"
            subtitle={`${reserve.months} meses de custo essencial`}
            action={<PiggyBank className="text-[var(--accent)]" size={20} aria-hidden />}
          />
          <p className="mt-5 text-[30px] font-bold tracking-[-0.04em] tabular">{formatBRL(reserve.currentCents)}</p>
          <p className="text-[12px] text-[var(--muted)]">de {formatBRL(reserve.targetCents)}</p>
          <Progress className="mt-4" value={reserve.progress} tone="success" />
          <div className="mt-4 flex flex-wrap items-center justify-between gap-2 text-[12px] text-[var(--muted)]">
            <span>{reserve.hasData ? `Faltam ${formatBRL(reserve.missingCents)}` : "Lance gastos essenciais para calcular"}</span>
            {reserve.monthsToGoal !== null ? (
              <Badge tone="accent">{reserve.monthsToGoal} meses no ritmo atual</Badge>
            ) : null}
          </div>
        </Card>

        <Card className="p-6 sm:p-7">
          <CardHeader
            title="Meta de economia"
            subtitle={`Regra 50/30/20 ajustada · alvo ${savings.targetPercent}%`}
            action={<Target className="text-[var(--accent)]" size={20} aria-hidden />}
          />
          <div className="mt-5 flex items-end justify-between gap-3">
            <div>
              <p className={`text-[30px] font-bold tracking-[-0.04em] tabular ${savings.savingsCents < 0 ? "text-[var(--red)]" : "text-[var(--fg)]"}`}>
                {formatBRL(savings.savingsCents)}
              </p>
              <p className="text-[12px] text-[var(--muted)]">guardados este mês</p>
            </div>
            <Badge tone={savings.differenceCents >= 0 ? "success" : "warning"}>
              {savings.differenceCents >= 0 ? "Acima do alvo" : "Abaixo do alvo"}
            </Badge>
          </div>
          <div className="mt-5 space-y-2.5">
            {[
              { label: "Essenciais", value: savings.essentialCents, color: "var(--accent)" },
              { label: "Desejos", value: savings.wantsCents, color: "var(--yellow)" },
              { label: "Poupança", value: Math.max(0, savings.savingsCents), color: "var(--green)" },
            ].map((item) => (
              <div key={item.label}>
                <div className="mb-1 flex justify-between text-[12px]">
                  <span className="text-[var(--muted)]">{item.label}</span>
                  <span className="tabular font-semibold">{formatBRL(item.value)}</span>
                </div>
                <div className="h-1.5 overflow-hidden rounded-full bg-[var(--card-2)]">
                  <div
                    className="h-full rounded-full"
                    style={{ width: `${savings.freeIncomeCents > 0 ? Math.min(100, (item.value / savings.freeIncomeCents) * 100) : 0}%`, background: item.color }}
                  />
                </div>
              </div>
            ))}
          </div>
          <p className="mt-4 text-[12px] text-[var(--muted)]">
            {savings.hasData
              ? `Alvo de ${formatBRL(savings.suggestedCents)}: ${savings.differenceCents >= 0 ? "sobra" : "falta"} ${formatBRL(Math.abs(savings.differenceCents))}.`
              : "Sem renda livre lançada neste mês."}
          </p>
        </Card>
      </section>

      {/* Gráficos */}
      <section className="mt-4 grid gap-4 lg:grid-cols-2">
        <Card className="p-6 sm:p-7">
          <CardHeader title="Gastos por categoria" subtitle={formatMonthBR(month)} />
          <div className="mt-3">
            {donut.length === 0 ? (
              <EmptyState icon={TrendingDown} title="Sem gastos no mês" description="Os gastos aparecerão aqui assim que você lançar o primeiro." />
            ) : (
              <CategoryDonut data={donut} />
            )}
          </div>
        </Card>
        <Card className="p-6 sm:p-7">
          <CardHeader title="Evolução mensal" subtitle="Últimos 6 meses" />
          <div className="mt-5">
            <EvolutionChart data={evolution.map((point) => ({ ...point, month: monthLabel(point.month) }))} />
          </div>
        </Card>
      </section>

      <Card className="mt-4 p-6 sm:p-7">
        <CardHeader title="Previsão de 6 meses" subtitle="Renda livre, gasto projetado e saldo acumulado" />
        <div className="mt-5">
          <ForecastChart data={sixMonths.map((point) => ({ ...point, month: monthLabel(point.month) }))} />
        </div>
        {forecast.alert ? (
          <p className="mt-2 flex items-center gap-2 rounded-2xl bg-[var(--red)]/10 px-4 py-3 text-[13px] font-medium text-[var(--red)]">
            <CircleAlert size={16} aria-hidden /> O mês pode fechar no negativo. Reveja variáveis ou adie um gasto não essencial.
          </p>
        ) : null}
      </Card>

      {/* Insights + últimos lançamentos */}
      <section className="mt-4 grid gap-4 lg:grid-cols-2">
        <Card className="p-6 sm:p-7">
          <CardHeader title="Insights" subtitle="Leituras rápidas do seu mês" action={<Lightbulb className="text-[var(--yellow)]" size={20} aria-hidden />} />
          {insights.length === 0 ? (
            <p className="mt-5 text-[13px] leading-relaxed text-[var(--muted)]">
              Ainda não há comparações suficientes. Volte daqui a alguns dias ou lance mais gastos.
            </p>
          ) : (
            <ul className="mt-5 space-y-3">
              {insights.map((text) => (
                <li key={text} className="flex gap-3 rounded-2xl bg-[var(--card-2)] p-3.5 text-[13px] leading-relaxed">
                  <Sparkles size={16} className="mt-0.5 shrink-0 text-[var(--accent)]" aria-hidden />
                  {text}
                </li>
              ))}
            </ul>
          )}
        </Card>

        <Card className="p-6 sm:p-7">
          <CardHeader
            title="Últimos lançamentos"
            subtitle="Gastos do mês"
            action={
              <Link href={`/lancamentos?view=${view}&month=${month}`} className="inline-flex items-center gap-1 text-[12px] font-semibold text-[var(--accent)]">
                Ver todos <ArrowRight size={14} aria-hidden />
              </Link>
            }
          />
          {data.expenseRows.length === 0 ? (
            <p className="mt-5 text-[13px] text-[var(--muted)]">Nenhum gasto lançado.</p>
          ) : (
            <ul className="mt-4 divide-y divide-[var(--line)]">
              {data.expenseRows.slice(0, 5).map((row) => (
                <li key={row.rowKey} className="flex items-center gap-3 py-3 first:pt-0">
                  <span className="grid size-9 shrink-0 place-items-center rounded-xl" style={{ background: `${row.categoryColor}1f`, color: row.categoryColor }}>
                    <CategoryIcon name={row.categoryIcon} size={16} />
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-[13px] font-semibold">{row.description}</p>
                    <p className="text-[11px] text-[var(--muted)]">{row.categoryName} · {row.personName}</p>
                  </div>
                  <span className="text-[13px] font-semibold tabular">{formatBRL(row.amountCents)}</span>
                </li>
              ))}
            </ul>
          )}
        </Card>
      </section>

      <p className="mt-6 flex items-center gap-2 text-[11px] text-[var(--muted)]">
        <CalendarClock size={13} aria-hidden />
        Reserva alvo: {formatBRL((reserveGoal?.targetCents ?? reserve.targetCents))} · Poupança: {percent(savings.savingsRate)} da renda livre.
      </p>
    </>
  );
}
