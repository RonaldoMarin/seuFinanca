"use client";

import { useMemo, useState } from "react";
import { Calculator } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Card, CardHeader } from "@/components/ui/card";
import { Input, Label } from "@/components/ui/input";
import { Progress } from "@/components/ui/feedback";
import { parseBRLToCents, formatBRL } from "@/lib/utils/money";

export function SavingsSimulator({ currentCents, targetCents }: { currentCents: number; targetCents: number }) {
  const [amount, setAmount] = useState("500,00");
  const [months, setMonths] = useState(12);

  const result = useMemo(() => {
    const monthly = Math.max(0, parseBRLToCents(amount) ?? 0);
    const final = currentCents + monthly * months;
    const target = Math.max(0, targetCents);
    const progress = target > 0 ? Math.min(1, final / target) : 0;
    const needed = Math.max(0, target - currentCents);
    const monthsNeeded = monthly > 0 && needed > 0 ? Math.ceil(needed / monthly) : null;
    return { final, progress, monthsNeeded, missing: Math.max(0, target - final) };
  }, [amount, months, currentCents, targetCents]);

  return (
    <Card className="p-6 sm:p-7">
      <CardHeader title="Simulador" subtitle="E se eu guardar um valor fixo por mês?" action={<Calculator className="text-[var(--accent)]" size={20} aria-hidden />} />
      <div className="mt-5 grid gap-4 sm:grid-cols-2">
        <div>
          <Label htmlFor="sim-amount">Guardar por mês (R$)</Label>
          <Input id="sim-amount" inputMode="decimal" value={amount} onChange={(event) => setAmount(event.target.value)} className="tabular" />
        </div>
        <div>
          <Label htmlFor="sim-months" hint={`${months} meses`}>Período</Label>
          <input
            id="sim-months"
            type="range"
            min={1}
            max={60}
            value={months}
            onChange={(event) => setMonths(Number(event.target.value))}
            className="mt-3 w-full accent-[var(--accent)]"
          />
        </div>
      </div>
      <div className="mt-5 rounded-[22px] bg-[var(--card-2)] p-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <p className="text-[12px] text-[var(--muted)]">Reserva projetada</p>
            <p className="text-[24px] font-bold tabular tracking-tight">{formatBRL(result.final)}</p>
          </div>
          {result.monthsNeeded !== null ? (
            <Badge tone={result.monthsNeeded <= months ? "success" : "warning"}>
              {result.monthsNeeded <= months ? "Alvo batido" : `Faltam ${result.monthsNeeded - months} meses`}
            </Badge>
          ) : null}
        </div>
        <Progress value={result.progress} className="mt-3" tone="success" />
        <p className="mt-2 text-[12px] text-[var(--muted)]">
          {result.missing > 0 ? `Faltam ${formatBRL(result.missing)} para o alvo.` : "Alvo atingido na simulação!"}
        </p>
      </div>
    </Card>
  );
}
