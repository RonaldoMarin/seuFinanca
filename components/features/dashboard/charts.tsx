"use client";

import {
  Area,
  AreaChart,
  CartesianGrid,
  Cell,
  Legend,
  Line,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { formatBRL, formatBRLCompact } from "@/lib/utils/money";
import { cn } from "@/lib/utils/cn";

const tooltipStyle = {
  background: "var(--card)",
  border: "1px solid var(--line)",
  borderRadius: 16,
  color: "var(--fg)",
  fontSize: 12,
  boxShadow: "var(--shadow)",
};

export function CategoryDonut({
  data,
  height = 240,
}: {
  data: Array<{ name: string; value: number; color: string }>;
  height?: number;
}) {
  if (data.length === 0) return null;
  return (
    <div style={{ height }} className="w-full" role="img" aria-label="Gráfico de gastos por categoria">
      <ResponsiveContainer width="100%" height="100%">
        <PieChart>
          <Pie data={data} dataKey="value" nameKey="name" innerRadius="58%" outerRadius="88%" paddingAngle={2} stroke="none">
            {data.map((entry) => (
              <Cell key={entry.name} fill={entry.color} />
            ))}
          </Pie>
          <Tooltip formatter={(value) => formatBRL(Number(value))} contentStyle={tooltipStyle} />
          <Legend iconType="circle" iconSize={8} wrapperStyle={{ fontSize: 11, color: "var(--muted)" }} />
        </PieChart>
      </ResponsiveContainer>
    </div>
  );
}

export function EvolutionChart({
  data,
  height = 240,
}: {
  data: Array<{ month: string; totalCents: number }>;
  height?: number;
}) {
  return (
    <div style={{ height }} className="w-full" role="img" aria-label="Gráfico de evolução mensal de gastos">
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={data} margin={{ top: 8, right: 8, left: -12, bottom: 0 }}>
          <defs>
            <linearGradient id="evolutionFill" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="var(--accent)" stopOpacity={0.35} />
              <stop offset="100%" stopColor="var(--accent)" stopOpacity={0.02} />
            </linearGradient>
          </defs>
          <CartesianGrid strokeDasharray="3 6" stroke="var(--chart-grid)" vertical={false} />
          <XAxis dataKey="month" tick={{ fontSize: 11, fill: "var(--muted)" }} axisLine={false} tickLine={false} />
          <YAxis tickFormatter={(value) => formatBRLCompact(Number(value))} tick={{ fontSize: 11, fill: "var(--muted)" }} axisLine={false} tickLine={false} />
          <Tooltip formatter={(value) => formatBRL(Number(value))} contentStyle={tooltipStyle} />
          <Area type="monotone" dataKey="totalCents" name="Gastos" stroke="var(--accent)" strokeWidth={2.5} fill="url(#evolutionFill)" />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}

export function ForecastChart({ data, height = 260 }: { data: Array<{ month: string; incomeCents: number; expenseCents: number; cumulativeCents: number }>; height?: number }) {
  return (
    <div style={{ height }} className={cn("w-full")} role="img" aria-label="Gráfico de previsão de seis meses">
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={data} margin={{ top: 8, right: 8, left: -12, bottom: 0 }}>
          <defs>
            <linearGradient id="balanceFill" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="var(--green)" stopOpacity={0.28} />
              <stop offset="100%" stopColor="var(--green)" stopOpacity={0.01} />
            </linearGradient>
          </defs>
          <CartesianGrid strokeDasharray="3 6" stroke="var(--chart-grid)" vertical={false} />
          <XAxis dataKey="month" tick={{ fontSize: 11, fill: "var(--muted)" }} axisLine={false} tickLine={false} />
          <YAxis tickFormatter={(value) => formatBRLCompact(Number(value))} tick={{ fontSize: 11, fill: "var(--muted)" }} axisLine={false} tickLine={false} />
          <Tooltip formatter={(value, name) => [formatBRL(Number(value)), String(name)]} contentStyle={tooltipStyle} />
          <Legend iconType="circle" iconSize={8} wrapperStyle={{ fontSize: 11, color: "var(--muted)" }} />
          <Area type="monotone" dataKey="incomeCents" name="Renda livre" stroke="var(--accent)" strokeWidth={2} fill="transparent" />
          <Area type="monotone" dataKey="expenseCents" name="Gasto previsto" stroke="var(--yellow)" strokeWidth={2} fill="transparent" />
          <Line type="monotone" dataKey="cumulativeCents" name="Saldo acumulado" stroke="var(--green)" strokeWidth={2.5} dot={false} fill="url(#balanceFill)" />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}
