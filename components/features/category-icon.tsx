import {
  Car,
  CircleEllipsis,
  CreditCard,
  Gift,
  GraduationCap,
  HeartPulse,
  House,
  PawPrint,
  PartyPopper,
  Repeat2,
  ShoppingCart,
  UtensilsCrossed,
  type LucideIcon,
} from "lucide-react";

const icons: Record<string, LucideIcon> = {
  House,
  ShoppingCart,
  UtensilsCrossed,
  Car,
  HeartPulse,
  GraduationCap,
  PartyPopper,
  Repeat2,
  CreditCard,
  PawPrint,
  Gift,
  CircleEllipsis,
};

const emojis: Record<string, string> = {
  House: "🏠",
  ShoppingCart: "🛒",
  UtensilsCrossed: "🍽️",
  Car: "🚗",
  HeartPulse: "💚",
  GraduationCap: "🎓",
  PartyPopper: "🎉",
  Repeat2: "🔁",
  CreditCard: "💳",
  PawPrint: "🐾",
  Gift: "🎁",
  CircleEllipsis: "✨",
};

export function CategoryIcon({ name, size = 18 }: { name: string; size?: number }) {
  const Icon = icons[name] ?? CircleEllipsis;
  return <Icon size={size} aria-hidden />;
}

/** Emoji usado nos rótulos nativos dos <option>, que não aceitam ícones React. */
export function categoryEmoji(name: string): string {
  return emojis[name] ?? "✨";
}
