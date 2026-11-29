"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { useForm, useWatch } from "react-hook-form";
import { saveExpense } from "@/app/actions/expenses";
import { Button } from "@/components/ui/button";
import { FieldError, Input, Label, Select } from "@/components/ui/input";
import { Sheet } from "@/components/ui/sheet";
import { useToast } from "@/components/providers/toast-provider";
import { paymentMethodLabels, paymentMethodValues } from "@/lib/finance";
import { expenseFormSchema, type ExpenseFormValues } from "@/lib/validations/finance";
import { centsToInput } from "@/lib/utils/money-input";
import type { ExpenseRow } from "@/lib/data";

type Category = { id: string; name: string };

const emptyValues = (month: string, categoryId: string): ExpenseFormValues => ({
  description: "",
  amount: "",
  date: `${month}-01`,
  categoryId,
  type: "VARIAVEL",
  scope: "PESSOAL",
  paymentMethod: "DINHEIRO_LIVRE",
  recurring: false,
  installmentsTotal: "",
  installmentsCurrent: "",
  splitPercent: "",
});

export function ExpenseForm({
  open,
  onClose,
  expense,
  categories,
  month,
}: {
  open: boolean;
  onClose: () => void;
  expense?: ExpenseRow | null;
  categories: Category[];
  month: string;
}) {
  const router = useRouter();
  const toast = useToast();
  const [saving, setSaving] = useState(false);
  const form = useForm<ExpenseFormValues>({
    resolver: zodResolver(expenseFormSchema),
    defaultValues: emptyValues(month, categories[0]?.id ?? ""),
  });
  const scope = useWatch({ control: form.control, name: "scope" });
  const installmentsTotal = useWatch({ control: form.control, name: "installmentsTotal" });
  const { errors } = form.formState;

  useEffect(() => {
    if (!open) return;
    form.reset(
      expense
        ? {
            id: expense.id,
            description: expense.description,
            amount: centsToInput(expense.amountCents),
            date: expense.date,
            categoryId: expense.categoryId,
            type: expense.type,
            scope: expense.scope,
            paymentMethod: expense.paymentMethod,
            recurring: expense.recurring ?? false,
            installmentsTotal: expense.installments ? expense.installments.split("/")[1] : "",
            installmentsCurrent: expense.installments ? expense.installments.split("/")[0] : "",
            splitPercent: expense.splitPercent === null ? "" : String(expense.splitPercent),
          }
        : emptyValues(month, categories[0]?.id ?? ""),
    );
  }, [open, expense, month, categories, form]);

  async function onSubmit(values: ExpenseFormValues) {
    setSaving(true);
    const result = await saveExpense(values);
    setSaving(false);
    if (!result.ok) {
      form.setError("root", { message: result.error });
      return;
    }
    toast({ message: expense ? "Gasto atualizado." : "Gasto adicionado.", tone: "success" });
    router.refresh();
    onClose();
  }

  return (
    <Sheet
      open={open}
      onClose={onClose}
      title={expense ? "Editar gasto" : "Novo gasto"}
      description={expense ? "Altere os dados e salve." : "Lance um gasto rapidamente."}
      footer={
        <div className="flex gap-3">
          <Button type="button" variant="secondary" className="flex-1" onClick={onClose}>
            Cancelar
          </Button>
          <Button type="submit" form="expense-form" className="flex-[2]" loading={saving}>
            Salvar gasto
          </Button>
        </div>
      }
    >
      <form id="expense-form" onSubmit={form.handleSubmit(onSubmit)} className="space-y-4" noValidate>
        <div>
          <Label htmlFor="expense-description">Descrição</Label>
          <Input id="expense-description" placeholder="Ex.: Mercado da semana" {...form.register("description")} />
          <FieldError message={errors.description?.message} />
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <Label htmlFor="expense-amount">Valor (R$)</Label>
            <Input id="expense-amount" inputMode="decimal" placeholder="0,00" className="tabular" {...form.register("amount")} />
            <FieldError message={errors.amount?.message} />
          </div>
          <div>
            <Label htmlFor="expense-date">Data</Label>
            <Input id="expense-date" type="date" {...form.register("date")} />
            <FieldError message={errors.date?.message} />
          </div>
        </div>
        <div>
          <Label htmlFor="expense-category">Categoria</Label>
          <Select id="expense-category" {...form.register("categoryId")}>
            {categories.map((category) => (
              <option key={category.id} value={category.id}>
                {category.name}
              </option>
            ))}
          </Select>
          <FieldError message={errors.categoryId?.message} />
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <Label htmlFor="expense-type">Tipo</Label>
            <Select id="expense-type" {...form.register("type")}>
              <option value="VARIAVEL">Variável</option>
              <option value="FIXO">Fixo</option>
            </Select>
          </div>
          <div>
            <Label htmlFor="expense-scope">Escopo</Label>
            <Select id="expense-scope" {...form.register("scope")}>
              <option value="PESSOAL">Pessoal</option>
              <option value="COMPARTILHADO">Compartilhado</option>
            </Select>
          </div>
        </div>
        <div>
          <Label htmlFor="expense-payment">Meio de pagamento</Label>
          <Select id="expense-payment" {...form.register("paymentMethod")}>
            {paymentMethodValues.map((method) => (
              <option key={method} value={method}>
                {paymentMethodLabels[method]}
              </option>
            ))}
          </Select>
          <p className="mt-1 text-[12px] text-[var(--muted)]">
            Débito sai agora; crédito entra na fatura e também compromete a renda livre.
          </p>
        </div>
        <label className="card-soft flex cursor-pointer items-center justify-between gap-3 p-3.5 text-sm font-medium">
          Gasto recorrente
          <input type="checkbox" className="size-5 accent-[var(--accent)]" {...form.register("recurring")} />
        </label>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <Label htmlFor="expense-installments" hint="opcional">Total de parcelas</Label>
            <Input id="expense-installments" inputMode="numeric" placeholder="1" {...form.register("installmentsTotal")} />
            <FieldError message={errors.installmentsTotal?.message} />
          </div>
          <div>
            <Label htmlFor="expense-current" hint="opcional">Parcela atual</Label>
            <Input id="expense-current" inputMode="numeric" placeholder="1" {...form.register("installmentsCurrent")} />
            <FieldError message={errors.installmentsCurrent?.message} />
          </div>
        </div>
        {scope === "COMPARTILHADO" ? (
          <div>
            <Label htmlFor="expense-split" hint="% de quem pagou; vazio usa a configuração">
              Divisão deste gasto
            </Label>
            <Input id="expense-split" inputMode="numeric" placeholder="50" {...form.register("splitPercent")} />
            <FieldError message={errors.splitPercent?.message} />
            <p className="mt-1 text-[12px] text-[var(--muted)]">
              Deixe em branco para usar a divisão configurada (padrão 50/50).
            </p>
          </div>
        ) : null}
        {Number(installmentsTotal) > 1 ? (
          <p className="rounded-2xl bg-[var(--accent-soft)] px-4 py-3 text-[12px] leading-relaxed text-[var(--accent)]">
            As próximas parcelas são projetadas automaticamente a partir da data deste lançamento.
          </p>
        ) : null}
        {errors.root?.message ? (
          <p className="rounded-2xl bg-[var(--red)]/10 px-4 py-3 text-[13px] font-medium text-[var(--red)]" role="alert">
            {errors.root.message}
          </p>
        ) : null}
      </form>
    </Sheet>
  );
}
