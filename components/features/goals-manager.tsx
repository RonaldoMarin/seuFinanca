"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { Pencil, Plus, Target, Trash2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { deleteGoal, saveGoal } from "@/app/actions/goals";
import { useToast } from "@/components/providers/toast-provider";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardHeader } from "@/components/ui/card";
import { EmptyState, Progress } from "@/components/ui/feedback";
import { FieldError, Input, Label } from "@/components/ui/input";
import { Sheet } from "@/components/ui/sheet";
import { centsToInput } from "@/lib/utils/money-input";
import { formatBRL } from "@/lib/utils/money";
import { goalFormSchema, type GoalFormValues } from "@/lib/validations/finance";

type Goal = { id: string; name: string; kind: "RESERVA" | "META"; targetCents: number; currentCents: number };

const empty: GoalFormValues = { name: "", target: "", current: "0" };

export function GoalsManager({ goals }: { goals: Goal[] }) {
  const router = useRouter();
  const toast = useToast();
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<Goal | null>(null);
  const [saving, setSaving] = useState(false);
  const form = useForm<GoalFormValues>({ resolver: zodResolver(goalFormSchema), defaultValues: empty });

  useEffect(() => {
    if (!open) return;
    form.reset(
      editing
        ? { id: editing.id, name: editing.name, target: centsToInput(editing.targetCents), current: centsToInput(editing.currentCents) }
        : empty,
    );
  }, [open, editing, form]);

  async function onSubmit(values: GoalFormValues) {
    setSaving(true);
    const result = await saveGoal(values);
    setSaving(false);
    if (!result.ok) {
      form.setError("root", { message: result.error });
      return;
    }
    toast({ message: editing ? "Meta atualizada." : "Meta criada.", tone: "success" });
    router.refresh();
    setOpen(false);
  }

  async function remove(goal: Goal) {
    const result = await deleteGoal(goal.id);
    if (result.ok) {
      toast({ message: "Meta removida.", tone: "success" });
      router.refresh();
    } else {
      toast({ message: result.error, tone: "error" });
    }
  }

  return (
    <Card className="p-6 sm:p-7">
      <CardHeader
        title="Metas"
        subtitle="Reserva e objetivos do casal"
        action={
          <Button size="sm" variant="secondary" onClick={() => { setEditing(null); setOpen(true); }}>
            <Plus size={15} /> Nova meta
          </Button>
        }
      />
      {goals.length === 0 ? (
        <EmptyState icon={Target} title="Nenhuma meta ainda" description="Crie uma meta de economia para acompanhar o progresso." />
      ) : (
        <ul className="mt-5 space-y-3">
          {goals.map((goal) => {
            const progress = goal.targetCents > 0 ? Math.min(1, goal.currentCents / goal.targetCents) : 0;
            return (
              <li key={goal.id} className="card-soft p-4">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="text-[14px] font-semibold">{goal.name}</p>
                      {goal.kind === "RESERVA" ? <Badge tone="accent">Reserva</Badge> : null}
                    </div>
                    <p className="mt-1 text-[12px] tabular text-[var(--muted)]">
                      {formatBRL(goal.currentCents)} de {formatBRL(goal.targetCents)}
                    </p>
                  </div>
                  <div className="flex shrink-0 gap-1">
                    <button
                      type="button"
                      aria-label={`Editar ${goal.name}`}
                      onClick={() => { setEditing(goal); setOpen(true); }}
                      className="rounded-full p-2 text-[var(--muted)] hover:bg-[var(--accent-soft)] hover:text-[var(--accent)]"
                    >
                      <Pencil size={15} aria-hidden />
                    </button>
                    <button
                      type="button"
                      aria-label={`Excluir ${goal.name}`}
                      onClick={() => void remove(goal)}
                      className="rounded-full p-2 text-[var(--muted)] hover:bg-[var(--red)]/10 hover:text-[var(--red)]"
                    >
                      <Trash2 size={15} aria-hidden />
                    </button>
                  </div>
                </div>
                <Progress value={progress} className="mt-3" tone={goal.kind === "RESERVA" ? "success" : "accent"} />
              </li>
            );
          })}
        </ul>
      )}

      <Sheet
        open={open}
        onClose={() => setOpen(false)}
        title={editing ? "Editar meta" : "Nova meta"}
        description="Valores em reais; convertemos para centavos automaticamente."
        footer={
          <div className="flex gap-3">
            <Button variant="secondary" className="flex-1" onClick={() => setOpen(false)}>Cancelar</Button>
            <Button className="flex-[2]" form="goal-form" loading={saving}>Salvar</Button>
          </div>
        }
      >
        <form id="goal-form" onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
          <div>
            <Label htmlFor="goal-name">Nome</Label>
            <Input id="goal-name" placeholder="Ex.: Viagem, reserva, notebook" {...form.register("name")} />
            <FieldError message={form.formState.errors.name?.message} />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <Label htmlFor="goal-target">Valor alvo (R$)</Label>
              <Input id="goal-target" inputMode="decimal" {...form.register("target")} className="tabular" />
              <FieldError message={form.formState.errors.target?.message} />
            </div>
            <div>
              <Label htmlFor="goal-current">Já guardado (R$)</Label>
              <Input id="goal-current" inputMode="decimal" {...form.register("current")} className="tabular" />
              <FieldError message={form.formState.errors.current?.message} />
            </div>
          </div>
          {form.formState.errors.root?.message ? (
            <p className="rounded-2xl bg-[var(--red)]/10 px-4 py-3 text-[13px] font-medium text-[var(--red)]" role="alert">
              {form.formState.errors.root.message}
            </p>
          ) : null}
        </form>
      </Sheet>
    </Card>
  );
}
