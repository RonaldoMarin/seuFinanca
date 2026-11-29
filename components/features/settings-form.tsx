"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useTheme } from "next-themes";
import { ArrowLeftRight, Check, Monitor, Moon, Sun } from "lucide-react";
import { useSyncExternalStore, useState } from "react";
import { useForm, useWatch } from "react-hook-form";
import { updateSettings } from "@/app/actions/settings";
import { reopenCorner, SnoopyImage, SpecialOnly, useCornerDismissed } from "@/components/features/special-decor";
import { reserveMonthOptions, savingsTargetOptions } from "@/components/features/select-options";
import { useLayoutMode } from "@/components/providers/layout-mode-provider";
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
  firstName: string;
  secondName: string;
};

const noopSubscribe = () => () => {};

export function SettingsForm({ initial }: { initial: Initial }) {
  const toast = useToast();
  const { theme, setTheme } = useTheme();
  const { isSpecial, toggle } = useLayoutMode();
  const cornerClosed = useCornerDismissed();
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
  const firstName = initial.firstName;
  const secondName = initial.secondName;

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
                      "inline-flex h-11 min-w-[96px] items-center justify-center gap-2 rounded-2xl border px-4 text-[13px] font-semibold transition-colors",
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
        <CardHeader title="Toque especial" subtitle="Livros, cachorrinho e um ar de leitura" />
        <div className="mt-5">
          <div className="card-soft flex items-center gap-3 p-4">
            <SpecialOnly>
              <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-[var(--accent-soft)]">
                <SnoopyImage variant="three" className="size-9" alt="Cachorrinho" />
              </span>
            </SpecialOnly>
            <span className="min-w-0 flex-1 text-[13px] font-semibold leading-snug">
              Modo leitura
              <span className="mt-0.5 block text-[12px] font-normal text-[var(--muted)]">
                Ativa o layout especial em todo o app. Escolha claro ou escuro nos botões de aparência acima ou no
                cantinho da leitura.
              </span>
            </span>
            <button
              type="button"
              role="switch"
              aria-checked={isSpecial}
              aria-label="Ativar modo leitura"
              onClick={toggle}
              className={cn(
                "relative h-7 w-12 shrink-0 rounded-full transition-colors",
                isSpecial ? "bg-[var(--accent)]" : "bg-[var(--line)]",
              )}
            >
              <span
                className={cn(
                  "absolute top-1 size-5 rounded-full bg-white shadow-sm transition-all",
                  isSpecial ? "left-6" : "left-1",
                )}
              />
            </button>
          </div>
          {cornerClosed && isSpecial ? (
            <button
              type="button"
              onClick={reopenCorner}
              className="mt-3 text-[12px] font-semibold text-[var(--accent)] hover:underline"
            >
              Reabrir cantinho da leitura
            </button>
          ) : null}
        </div>
      </Card>

      <Card className="p-6 sm:p-7">
        <CardHeader title="Divisão do casal" subtitle="Gastos compartilhados" />
        <div className="mt-4 space-y-3">
          <label className="card-soft flex cursor-pointer items-center gap-3 p-3.5">
            <span className="grid size-8 shrink-0 place-items-center rounded-xl bg-[var(--accent-soft)] text-[var(--accent)]">
              <ArrowLeftRight size={16} aria-hidden />
            </span>
            <span className="min-w-0 flex-1 text-[13px] font-semibold">Dividir por renda livre</span>
            <input
              type="checkbox"
              className="size-5 shrink-0 accent-[var(--accent)]"
              {...form.register("proportionalSplit")}
            />
          </label>

          <div className={cn("flex flex-wrap items-center gap-2", proportional && "opacity-50")}>
            <label htmlFor="settings-split" className="text-[13px] font-semibold">
              {firstName} <span className="font-normal text-[var(--muted)]">fica com</span>
            </label>
            <span className="relative w-20 shrink-0">
              <Input
                id="settings-split"
                inputMode="numeric"
                className="tabular pr-8 text-center text-[15px] font-semibold"
                disabled={proportional}
                {...form.register("splitPercentFirst")}
              />
              <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-[13px] font-semibold text-[var(--muted)]">
                %
              </span>
            </span>
            <span className="text-[13px] text-[var(--muted)]">e {secondName} com</span>
            <span className="tabular rounded-full bg-[var(--accent-soft)] px-3 py-1.5 text-[13px] font-bold text-[var(--accent)]">
              {100 - Number(splitPercentFirst || 0)}%
            </span>
          </div>
          <FieldError message={form.formState.errors.splitPercentFirst?.message} />
        </div>
      </Card>

      <Card className="p-6 sm:p-7">
        <CardHeader title="Metas e reserva" subtitle="Parâmetros usados nas previsões" />
        <div className="mt-5 grid gap-4 sm:grid-cols-2">
          <div className="min-w-0">
            <Label htmlFor="settings-reserve" hint="de 3 a 12">Meses da reserva</Label>
            <Select id="settings-reserve" options={reserveMonthOptions} {...form.register("reserveMonths")} />
            <FieldError message={form.formState.errors.reserveMonths?.message} />
          </div>
          <div className="min-w-0">
            <Label htmlFor="settings-savings" hint="% da renda livre">Alvo de poupança</Label>
            <Select id="settings-savings" options={savingsTargetOptions} {...form.register("savingsTargetPercent")} />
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
