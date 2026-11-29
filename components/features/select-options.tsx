import type { ReactNode } from "react";
import {
  ArrowDownUp,
  Banknote,
  Briefcase,
  Bus,
  CalendarDays,
  CircleEllipsis,
  CreditCard,
  LayoutGrid,
  PiggyBank,
  Pin,
  Sparkles,
  User,
  Users,
  UtensilsCrossed,
} from "lucide-react";
import { CategoryIcon, categoryEmoji } from "@/components/features/category-icon";
import type { SelectOption } from "@/components/ui/input";
import { paymentMethodLabels, paymentMethodValues, type PaymentMethod } from "@/lib/finance";

export type SelectCategory = {
  id: string;
  name: string;
  icon: string;
  color: string;
  essential: boolean;
};

export const expenseTypeOptions: SelectOption[] = [
  {
    value: "VARIAVEL",
    label: "Variável",
    description: "Muda de mês para mês",
    icon: <ArrowDownUp size={16} aria-hidden />,
    tint: "var(--accent)",
  },
  {
    value: "FIXO",
    label: "Fixo",
    description: "Repete todo mês",
    icon: <Pin size={16} aria-hidden />,
    tint: "var(--green)",
  },
];

export const expenseScopeOptions: SelectOption[] = [
  {
    value: "PESSOAL",
    label: "Pessoal",
    description: "Aparece só na sua visão",
    icon: <User size={16} aria-hidden />,
    tint: "var(--accent)",
  },
  {
    value: "COMPARTILHADO",
    label: "Compartilhado",
    description: "Dividido entre vocês dois",
    icon: <Users size={16} aria-hidden />,
    tint: "var(--green)",
  },
];

const paymentIcons: Record<PaymentMethod, ReactNode> = {
  DINHEIRO_LIVRE: <Banknote size={16} aria-hidden />,
  CREDITO: <CreditCard size={16} aria-hidden />,
  VALE_ALIMENTACAO: <UtensilsCrossed size={16} aria-hidden />,
  VALE_TRANSPORTE: <Bus size={16} aria-hidden />,
};

const paymentDescriptions: Record<PaymentMethod, string> = {
  DINHEIRO_LIVRE: "Sai do saldo agora",
  CREDITO: "Conta na fatura",
  VALE_ALIMENTACAO: "Para comida e mercado",
  VALE_TRANSPORTE: "Para locomoção",
};

const paymentTints: Record<PaymentMethod, string> = {
  DINHEIRO_LIVRE: "var(--green)",
  CREDITO: "var(--accent)",
  VALE_ALIMENTACAO: "var(--yellow)",
  VALE_TRANSPORTE: "var(--muted)",
};

export const paymentMethodOptions: SelectOption[] = paymentMethodValues.map((method) => ({
  value: method,
  label: paymentMethodLabels[method],
  description: paymentDescriptions[method],
  icon: paymentIcons[method],
  tint: paymentTints[method],
}));

export const incomeTypeOptions: SelectOption[] = [
  {
    value: "SALARIO",
    label: "Salário",
    nativePrefix: "💼",
    description: "Renda fixa todo mês",
    icon: <Briefcase size={16} aria-hidden />,
    tint: "var(--green)",
  },
  {
    value: "VALE_ALIMENTACAO",
    label: "Vale-alimentação",
    nativePrefix: "🍽️",
    description: "Auxílio para comida",
    icon: <UtensilsCrossed size={16} aria-hidden />,
    tint: "var(--yellow)",
  },
  {
    value: "VALE_TRANSPORTE",
    label: "Vale-transporte",
    nativePrefix: "🚌",
    description: "Auxílio para locomoção",
    icon: <Bus size={16} aria-hidden />,
    tint: "var(--accent)",
  },
  {
    value: "EXTRA",
    label: "Extra",
    nativePrefix: "✨",
    description: "Renda eventual",
    icon: <Sparkles size={16} aria-hidden />,
    tint: "var(--green)",
  },
  {
    value: "OUTRO",
    label: "Outro",
    description: "Outra entrada qualquer",
    icon: <CircleEllipsis size={16} aria-hidden />,
    tint: "var(--muted)",
  },
];

const reserveDescriptions: Record<number, string> = {
  3: "Enxuta",
  4: "Enxuta",
  5: "Equilibrada",
  6: "Padrão",
  7: "Padrão",
  8: "Segura",
  9: "Segura",
  10: "Muito segura",
  11: "Muito segura",
  12: "Um ano inteiro",
};

export const reserveMonthOptions: SelectOption[] = Array.from({ length: 10 }, (_, index) => index + 3).map((value) => ({
  value: String(value),
  label: `${value} ${value === 1 ? "mês" : "meses"}`,
  description: reserveDescriptions[value],
  icon: <CalendarDays size={16} aria-hidden />,
  tint: "var(--accent)",
}));

const savingsDescriptions: Record<number, string> = {
  0: "Sem alvo definido",
  5: "Começo leve",
  10: "Tranquilo",
  15: "Equilibrado",
  20: "Recomendado",
  25: "Forte",
  30: "Agressivo",
  40: "Muito agressivo",
  50: "O máximo",
};

export const savingsTargetOptions: SelectOption[] = [0, 5, 10, 15, 20, 25, 30, 40, 50].map((value) => ({
  value: String(value),
  label: `${value}%`,
  description: savingsDescriptions[value],
  icon: <PiggyBank size={16} aria-hidden />,
  tint: value >= 20 ? "var(--green)" : "var(--accent)",
}));

export const categoryFilterOptions = (categories: SelectCategory[]): SelectOption[] => [
  {
    value: "",
    label: "Todas as categorias",
    description: "Sem filtro",
    icon: <LayoutGrid size={16} aria-hidden />,
    tint: "var(--accent)",
  },
  ...categories.map((category) => ({
    value: category.id,
    label: `${categoryEmoji(category.icon)} ${category.name}`,
    description: category.essential ? "Essencial" : "Livre",
    icon: <CategoryIcon name={category.icon} size={16} />,
    tint: category.color,
  })),
];

export const expenseCategoryOptions = (categories: SelectCategory[]): SelectOption[] =>
  categories.map((category) => ({
    value: category.id,
    label: `${categoryEmoji(category.icon)} ${category.name}`,
    description: category.essential ? "Gasto essencial" : "Pode variar",
    icon: <CategoryIcon name={category.icon} size={16} />,
    tint: category.color,
  }));

export const typeFilterOptions: SelectOption[] = [
  {
    value: "",
    label: "Todos os tipos",
    description: "Fixos e variáveis",
    icon: <LayoutGrid size={16} aria-hidden />,
    tint: "var(--accent)",
  },
  ...expenseTypeOptions,
];

export const personFilterOptions = (people: string[]): SelectOption[] => [
  {
    value: "",
    label: "Todas as pessoas",
    description: "Visão do casal",
    icon: <Users size={16} aria-hidden />,
    tint: "var(--accent)",
  },
  ...people.map((name) => ({
    value: name,
    label: name,
    description: "Gastos dessa pessoa",
    icon: <User size={16} aria-hidden />,
    tint: "var(--muted)",
  })),
];
