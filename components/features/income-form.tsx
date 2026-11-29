"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { useForm, useWatch } from "react-hook-form";
import { saveIncome } from "@/app/actions/incomes";
import { Button } from "@/components/ui/button";
import { FieldError, Input, Label, Select } from "@/components/ui/input";
import { Sheet } from "@/components/ui/sheet";
import { useToast } from "@/components/providers/toast-provider";
import { centsToInput } from "@/lib/utils/money-input";
import { incomeFormSchema, type IncomeFormValues } from "@/lib/validations/finance";
import type { IncomeRow } from "@/lib/data";

const emptyValues = (month: string): IncomeFormValues => ({
  description: "",
  amount: "",
  type: "SALARIO",
  recurring: true,
  dayOfMonth: "5",
  startDate: `${month}-01`,
  endDate: "",
});

const typeLabels: Record<string, string> = {
  SALARIO: "Salário",
  VALE_ALIMENTACAO: "Vale-alimentação",
  VALE_TRANSPORTE: "Vale-transporte",
  EXTRA: "Extra",
  OUTRO: "Outro",
};

export function IncomeForm({
  open,
  onClose,
  income,
  month,
}: {
  open: boolean;
  onClose: () => void;
  income?: IncomeRow | null;
  month: string;
}) {
  const router = useRouter();
  const toast = useToast();
  const [saving, setSaving] = useState(false);
  const form = useForm<IncomeFormValues>({ resolver: zodResolver(incomeFormSchema), defaultValues: emptyValues(month) });
  const recurring = useWatch({ control: form.control, name: "recurring" });
  const { errors } = form.formState;

  useEffect(() => {
    if (!open) return;
    form.reset(
      income
        ? {
            id: income.id,
            description: income.description,
            amount: centsToInput(income.amountCents),
            type: income.type,
            recurring: income.recurring,
            dayOfMonth: income.recurring ? String(income.day) : "",
            startDate: income.startDate,
            endDate: "",
          }
        : emptyValues(month),
    );
  }, [open, income, month, form]);

  async function onSubmit(values: IncomeFormValues) {
    setSaving(true);
    const result = await saveIncome(values);
    setSaving(false);
    if (!result.ok) {
      form.setError("root", { message: result.error });
      return;
    }
    toast({ message: income ? "Entrada atualizada." : "Entrada adicionada.", tone: "success" });
    router.refresh();
    onClose();
  }

  return (
    <Sheet
      open={open}
      onClose={onClose}
      title={income ? "Editar entrada" : "Nova entrada"}
      description="Salário, vales, extras e outras rendas."
      footer={
        <div className="flex gap-3">
          <Button type="button" variant="secondary" className="flex-1" onClick={onClose}>
            Cancelar
          </Button>
          <Button type="submit" form="income-form" className="flex-[2]" loading={saving}>
            Salvar entrada
          </Button>
        </div>
      }
    >
      <form id="income-form" onSubmit={form.handleSubmit(onSubmit)} className="space-y-4" noValidate>
        <div>
          <Label htmlFor="income-description">Descrição</Label>
          <Input id="income-description" placeholder="Ex.: Salário" {...form.register("description")} />
          <FieldError message={errors.description?.message} />
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <Label htmlFor="income-amount">Valor (R$)</Label>
            <Input id="income-amount" inputMode="decimal" placeholder="0,00" className="tabular" {...form.register("amount")} />
            <FieldError message={errors.amount?.message} />
          </div>
          <div>
            <Label htmlFor="income-type">Tipo</Label>
            <Select id="income-type" {...form.register("type")}>
              {Object.entries(typeLabels).map(([value, label]) => (
                <option key={value} value={value}>
                  {label}
                </option>
              ))}
            </Select>
          </div>
        </div>
        <label className="card-soft flex cursor-pointer items-center justify-between gap-3 p-3.5 text-sm font-medium">
          Recorrente todo mês
          <input type="checkbox" className="size-5 accent-[var(--accent)]" {...form.register("recurring")} />
        </label>
        {recurring ? (
          <div>
            <Label htmlFor="income-day" hint="1 a 31">Dia do mês</Label>
            <Input id="income-day" inputMode="numeric" placeholder="5" {...form.register("dayOfMonth")} />
            <FieldError message={errors.dayOfMonth?.message} />
          </div>
        ) : null}
        <div className="grid grid-cols-2 gap-3">
          <div>
            <Label htmlFor="income-start">Data de início</Label>
            <Input id="income-start" type="date" {...form.register("startDate")} />
            <FieldError message={errors.startDate?.message} />
          </div>
          <div>
            <Label htmlFor="income-end" hint="opcional">Data final</Label>
            <Input id="income-end" type="date" {...form.register("endDate")} />
            <FieldError message={errors.endDate?.message} />
          </div>
        </div>
        <p className="rounded-2xl bg-[var(--accent-soft)] px-4 py-3 text-[12px] leading-relaxed text-[var(--accent)]">
          Vale-alimentação e vale-transporte não entram na renda livre: eles só abatem gastos pagos com cada vale.
        </p>
        {errors.root?.message ? (
          <p className="rounded-2xl bg-[var(--red)]/10 px-4 py-3 text-[13px] font-medium text-[var(--red)]" role="alert">
            {errors.root.message}
          </p>
        ) : null}
      </form>
    </Sheet>
  );
}
