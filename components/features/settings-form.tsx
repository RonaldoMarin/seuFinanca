"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useTheme } from "next-themes";
import { Check, Monitor, Moon, Sun } from "lucide-react";
import { useSyncExternalStore, useState } from "react";
import { useForm, useWatch } from "react-hook-form";
import { updateSettings } from "@/app/actions/settings";
import { useToast } from "@/components/providers/toast-provider";
import { Button } from "@/components/ui/button";
import { Card, CardHeader } from "@/components/ui/card";
import { FieldError, Input, Label, Select } from "@/components/ui/input";
import { cn } from "@/lib/utils/cn";
import { settingsFormSchema, type SettingsFormValues } from "@/lib/validations/finance";

type Initial = {
  name: string;
  splitPercentFirst: number;
  proportionalSplit: boolean;
  reserveMonths: number;
  savingsTargetPercent: number;
  firstEmail: string;
  secondEmail: string;
};

const noopSubscribe = () => () => {};

export function SettingsForm({ initial }: { initial: Initial }) {
  const toast = useToast();
  const { theme, setTheme } = useTheme();
  const mounted = useSyncExternalStore(noopSubscribe, () => true, () => false);
  const [saving, setSaving] = useState(false);
  const form = useForm<SettingsFormValues>({
    resolver: zodResolver(settingsFormSchema),
    defaultValues: {
      name: initial.name,
      splitPercentFirst: String(initial.splitPercentFirst),
      proportionalSplit: initial.proportionalSplit,
      reserveMonths: String(initial.reserveMonths),
      savingsTargetPercent: String(initial.savingsTargetPercent),
    },
  });
  const proportional = useWatch({ control: form.control, name: "proportionalSplit" });
  const splitPercentFirst = useWatch({ control: form.control, name: "splitPercentFirst" });

  async function onSubmit(values: SettingsFormValues) {
    setSaving(true);
    const result = await updateSettings(values);
    setSaving(false);
    if (!result.ok) {
      toast({ message: result.error, tone: "error" });
      return;
    }
    toast({ message: "Configurações salvas.", tone: "success" });
  }

  const themes = [
    { value: "light", label: "Claro", icon: Sun },
    { value: "dark", label: "Escuro", icon: Moon },
    { value: "system", label: "Sistema", icon: Monitor },
  ];

  return (
    <div className="space-y-4">
      <Card className="p-6 sm:p-7">
        <CardHeader title="Perfil e tema" subtitle="Como o app se parece e como chamamos você" />
        <form id="settings-form" onSubmit={form.handleSubmit(onSubmit)} className="mt-5 space-y-5">
          <div>
            <Label htmlFor="settings-name">Seu nome</Label>
            <Input id="settings-name" {...form.register("name")} />
            <FieldError message={form.formState.errors.name?.message} />
          </div>
          <div>
            <p className="mb-1.5 text-[13px] font-semibold">Aparência</p>
            <div className="flex flex-wrap gap-2">
              {themes.map((item) => {
                const Icon = item.icon;
                const active = mounted && theme === item.value;
                return (
                  <button
                    key={item.value}
                    type="button"
                    aria-pressed={active}
                    onClick={() => setTheme(item.value)}
                    className={cn(
                      "inline-flex h-10 items-center gap-2 rounded-2xl border px-4 text-[13px] font-semibold transition-colors",
                      active
                        ? "border-transparent bg-[var(--accent-soft)] text-[var(--accent)]"
                        : "border-[var(--line)] bg-[var(--card-2)] text-[var(--muted)] hover:text-[var(--fg)]",
                    )}
                  >
                    <Icon size={15} aria-hidden /> {item.label}
                    {active ? <Check size={13} aria-hidden /> : null}
                  </button>
                );
              })}
            </div>
          </div>
        </form>
      </Card>

      <Card className="p-6 sm:p-7">
        <CardHeader title="Divisão do casal" subtitle="Usada nos gastos compartilhados" />
        <div className="mt-5 space-y-4">
          <label className="card-soft flex cursor-pointer items-center justify-between gap-3 p-4 text-[13px] font-medium">
            <span>
              Dividir proporcionalmente à renda livre
              <span className="mt-0.5 block text-[12px] font-normal text-[var(--muted)]">
                Caso contrário, usamos o percentual fixo abaixo.
              </span>
            </span>
            <input type="checkbox" className="size-5 accent-[var(--accent)]" {...form.register("proportionalSplit")} />
          </label>
          <div className={cn("grid gap-3 sm:grid-cols-2", proportional && "opacity-50")}>
            <div>
              <Label htmlFor="settings-split" hint={`${initial.firstEmail}`}>% de {initial.firstEmail.split("@")[0]}</Label>
              <Input id="settings-split" inputMode="numeric" disabled={proportional} {...form.register("splitPercentFirst")} />
              <FieldError message={form.formState.errors.splitPercentFirst?.message} />
            </div>
            <div className="card-soft flex items-end px-4 py-3">
              <p className="pb-1 text-[12px] text-[var(--muted)]">
                Outra pessoa: <span className="font-semibold text-[var(--fg)]">{100 - Number(splitPercentFirst || 0)}%</span>
              </p>
            </div>
          </div>
          <p className="text-[12px] text-[var(--muted)]">Referência: {initial.secondEmail}</p>
        </div>
      </Card>

      <Card className="p-6 sm:p-7">
        <CardHeader title="Metas e reserva" subtitle="Parâmetros usados nas previsões" />
        <div className="mt-5 grid gap-4 sm:grid-cols-2">
          <div>
            <Label htmlFor="settings-reserve" hint="de 3 a 12">Meses da reserva</Label>
            <Select id="settings-reserve" {...form.register("reserveMonths")}>
              {Array.from({ length: 10 }, (_, index) => index + 3).map((value) => (
                <option key={value} value={value}>{value} meses</option>
              ))}
            </Select>
            <FieldError message={form.formState.errors.reserveMonths?.message} />
          </div>
          <div>
            <Label htmlFor="settings-savings" hint="% da renda livre">Alvo de poupança</Label>
            <Select id="settings-savings" {...form.register("savingsTargetPercent")}>
              {[0, 5, 10, 15, 20, 25, 30, 40, 50].map((value) => (
                <option key={value} value={value}>{value}%</option>
              ))}
            </Select>
            <FieldError message={form.formState.errors.savingsTargetPercent?.message} />
          </div>
        </div>
        <div className="mt-6 flex justify-end">
          <Button type="submit" form="settings-form" loading={saving}>Salvar configurações</Button>
        </div>
      </Card>
    </div>
  );
}
