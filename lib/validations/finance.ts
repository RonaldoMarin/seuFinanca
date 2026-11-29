import { z } from "zod";
import { paymentMethodValues } from "@/lib/finance";
import { fromDateInput } from "@/lib/utils/date";
import { parseBRLToCents } from "@/lib/utils/money";

const centsSchema = z
  .string()
  .trim()
  .min(1, "Informe o valor.")
  .transform((value) => parseBRLToCents(value))
  .pipe(z.number("Valor inválido.").int().positive("O valor deve ser maior que zero."));

const dateSchema = z
  .string()
  .transform((value) => fromDateInput(value))
  .pipe(z.date({ message: "Data inválida." }));

const optionalDateSchema = z
  .string()
  .optional()
  .transform((value) => (value ? fromDateInput(value) : null));

const booleanFromInput = z.union([z.boolean(), z.enum(["on", "true", "false", "1", "0"])]).transform(
  (value) => value === true || value === "on" || value === "true" || value === "1",
);

const optionalInt = z
  .union([z.number(), z.string()])
  .optional()
  .transform((value) => {
    if (value === undefined || value === "" || value === null) return null;
    const parsed = typeof value === "number" ? value : Number(value);
    return Number.isInteger(parsed) ? parsed : Number.NaN;
  });

export const expenseSchema = z
  .object({
    id: z.string().optional(),
    description: z.string().trim().min(2, "Descreva o gasto.").max(80),
    amount: centsSchema,
    date: dateSchema,
    categoryId: z.string().min(1, "Escolha uma categoria."),
    type: z.enum(["FIXO", "VARIAVEL"]),
    scope: z.enum(["PESSOAL", "COMPARTILHADO"]),
    paymentMethod: z.enum(paymentMethodValues),
    recurring: booleanFromInput,
    installmentsTotal: optionalInt.pipe(z.number().int().min(1).max(240).nullable()),
    installmentsCurrent: optionalInt.pipe(z.number().int().min(1).max(240).nullable()),
    splitPercent: optionalInt.pipe(z.number().int().min(0).max(100).nullable()),
    amountCents: z.number().optional(),
  })
  .superRefine((data, ctx) => {
    if (data.installmentsCurrent !== null && data.installmentsTotal !== null && data.installmentsCurrent > data.installmentsTotal) {
      ctx.addIssue({ code: "custom", path: ["installmentsCurrent"], message: "A parcela atual não pode passar do total." });
    }
  });

export const incomeSchema = z.object({
  id: z.string().optional(),
  description: z.string().trim().min(2, "Descreva a entrada.").max(80),
  amount: centsSchema,
  type: z.enum(["SALARIO", "VALE_ALIMENTACAO", "VALE_TRANSPORTE", "EXTRA", "OUTRO"]),
  recurring: booleanFromInput,
  dayOfMonth: optionalInt.pipe(z.number().int().min(1).max(31).nullable()),
  startDate: dateSchema,
  endDate: optionalDateSchema.refine(
    (value) => value === null || value >= new Date(Date.UTC(1970, 0, 1)),
    "Data final inválida.",
  ),
});

export const settingsSchema = z.object({
  name: z.string().trim().min(2, "Informe seu nome.").max(60),
  splitPercentFirst: z.coerce.number().int().min(0).max(100),
  proportionalSplit: booleanFromInput,
  reserveMonths: z.coerce.number().int().min(3).max(12),
  savingsTargetPercent: z.coerce.number().int().min(0).max(100),
});

export const goalSchema = z.object({
  id: z.string().optional(),
  name: z.string().trim().min(2, "Dê um nome à meta.").max(60),
  target: centsSchema,
  current: z.string().trim().transform((value) => parseBRLToCents(value) ?? 0),
});

/**
 * Esquemas de formulário: mantêm os valores como texto/booleano para o React Hook Form.
 * O servidor reaplica os esquemas com transformações antes de tocar no banco.
 */
export const expenseFormSchema = z.object({
  id: z.string().optional(),
  description: z.string().trim().min(2, "Descreva o gasto."),
  amount: z.string().min(1, "Informe o valor.").refine((value) => (parseBRLToCents(value) ?? 0) > 0, "Valor inválido."),
  date: z.string().min(1, "Escolha a data."),
  categoryId: z.string().min(1, "Escolha uma categoria."),
  type: z.enum(["FIXO", "VARIAVEL"]),
  scope: z.enum(["PESSOAL", "COMPARTILHADO"]),
  paymentMethod: z.enum(paymentMethodValues),
  recurring: z.boolean(),
  installmentsTotal: z.string().optional(),
  installmentsCurrent: z.string().optional(),
  splitPercent: z.string().optional(),
  amountCents: z.number().optional(),
});

export const incomeFormSchema = z.object({
  id: z.string().optional(),
  description: z.string().trim().min(2, "Descreva a entrada."),
  amount: z.string().min(1, "Informe o valor.").refine((value) => (parseBRLToCents(value) ?? 0) > 0, "Valor inválido."),
  type: z.enum(["SALARIO", "VALE_ALIMENTACAO", "VALE_TRANSPORTE", "EXTRA", "OUTRO"]),
  recurring: z.boolean(),
  dayOfMonth: z.string().optional(),
  startDate: z.string().min(1, "Escolha a data."),
  endDate: z.string().optional(),
});

export const settingsFormSchema = z.object({
  name: z.string().trim().min(2, "Informe seu nome."),
  splitPercentFirst: z.string(),
  proportionalSplit: z.boolean(),
  reserveMonths: z.string(),
  savingsTargetPercent: z.string(),
});

export const goalFormSchema = z.object({
  id: z.string().optional(),
  name: z.string().trim().min(2, "Dê um nome à meta."),
  target: z.string().min(1, "Informe o valor alvo."),
  current: z.string(),
});

export type ExpenseInput = z.input<typeof expenseSchema>;
export type ExpenseValues = z.output<typeof expenseSchema>;
export type IncomeInput = z.input<typeof incomeSchema>;
export type IncomeValues = z.output<typeof incomeSchema>;
export type SettingsInput = z.input<typeof settingsSchema>;
export type GoalInput = z.input<typeof goalSchema>;

export type ExpenseFormValues = z.infer<typeof expenseFormSchema>;
export type IncomeFormValues = z.infer<typeof incomeFormSchema>;
export type SettingsFormValues = z.infer<typeof settingsFormSchema>;
export type GoalFormValues = z.infer<typeof goalFormSchema>;
