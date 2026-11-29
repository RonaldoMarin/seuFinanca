"use client";

import { motion } from "framer-motion";
import {
  CalendarDays,
  ChartNoAxesColumnIncreasing,
  House,
  LogOut,
  Moon,
  ReceiptText,
  Settings2,
  Sparkles,
  Sun,
  Target,
  Wallet,
} from "lucide-react";
import { useTheme } from "next-themes";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useSyncExternalStore, type ReactNode } from "react";
import { logout } from "@/app/actions/auth";
import { useLayoutMode } from "@/components/providers/layout-mode-provider";
import { DogHeadArt, SpecialCorner } from "@/components/features/special-decor";
import { Segmented } from "@/components/ui/segmented";
import { cn } from "@/lib/utils/cn";
import { parseMonth, parseView } from "@/lib/utils/params";

const navigation = [
  { href: "/", label: "Início", icon: House },
  { href: "/lancamentos", label: "Lançamentos", icon: ReceiptText },
  { href: "/entradas", label: "Entradas", icon: Wallet },
  { href: "/planejamento", label: "Planejamento", icon: Target },
  { href: "/configuracoes", label: "Ajustes", icon: Settings2 },
] as const;

const viewOptions = [
  { value: "eu", label: "Eu" },
  { value: "outro", label: "Ela/Ele" },
  { value: "nos", label: "Nós" },
] as const;

const noopSubscribe = () => () => {};

function ThemeToggle() {
  const { resolvedTheme, setTheme } = useTheme();
  // Evita divergência de hidratação sem disparar setState dentro de um efeito.
  const mounted = useSyncExternalStore(noopSubscribe, () => true, () => false);
  const dark = mounted && resolvedTheme === "dark";
  return (
    <button
      type="button"
      aria-label={dark ? "Ativar tema claro" : "Ativar tema escuro"}
      onClick={() => setTheme(dark ? "light" : "dark")}
      className="grid size-10 place-items-center rounded-full text-[var(--muted)] transition-colors hover:bg-[var(--accent-soft)] hover:text-[var(--fg)]"
    >
      {dark ? <Sun size={19} aria-hidden /> : <Moon size={19} aria-hidden />}
    </button>
  );
}

export function AppShell({
  children,
  userName,
  partnerName,
  partnerShort,
}: {
  children: ReactNode;
  userName: string;
  partnerName: string;
  partnerShort: string;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const { isSpecial, toggle } = useLayoutMode();
  const view = parseView(searchParams.get("view") ?? undefined);
  const month = parseMonth(searchParams.get("month") ?? undefined);

  function setParam(key: string, value: string) {
    const params = new URLSearchParams(searchParams.toString());
    params.set(key, value);
    router.replace(`${pathname}?${params.toString()}`, { scroll: false });
  }

  const pageLabel = navigation.find((item) => item.href === pathname)?.label ?? "Início";
  const initials = userName
    .split(" ")
    .map((part) => part[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

  return (
    <div className="min-h-dvh">
      {/* Sidebar desktop */}
      <aside className="fixed inset-y-0 left-0 z-40 hidden w-[264px] flex-col border-r border-[var(--line)] bg-[var(--card)] px-5 py-7 xl:flex">
        <div className="mb-9 flex items-center gap-2.5 px-2">
          <span className="grid size-9 place-items-center rounded-[13px] bg-[var(--accent)] text-white shadow-sm">
            <ChartNoAxesColumnIncreasing size={19} aria-hidden />
          </span>
          <span className="text-[19px] font-bold tracking-[-0.04em]">seuFinança</span>
        </div>
        <nav aria-label="Navegação principal" className="flex flex-1 flex-col gap-1">
          {navigation.map((item) => {
            const active = pathname === item.href;
            const Icon = item.icon;
            return (
              <a
                key={item.href}
                href={item.href}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "relative flex h-11 items-center gap-3 rounded-2xl px-3.5 text-[14px] font-medium transition-colors",
                  active ? "bg-[var(--accent-soft)] text-[var(--accent)]" : "text-[var(--muted)] hover:bg-[var(--card-2)] hover:text-[var(--fg)]",
                )}
              >
                {active ? (
                  <motion.span
                    layoutId="sidebar-active"
                    className="absolute left-0 top-2.5 h-6 w-1 rounded-full bg-[var(--accent)]"
                    transition={{ duration: 0.2 }}
                  />
                ) : null}
                <Icon size={19} aria-hidden />
                {item.label}
              </a>
            );
          })}
        </nav>
        <div className="card-soft flex items-center gap-3 p-3">
          <span className="grid size-9 shrink-0 place-items-center rounded-full bg-[var(--accent)] text-[13px] font-bold text-white">
            {initials || "SF"}
          </span>
          <div className="min-w-0 flex-1">
            <p className="truncate text-[13px] font-semibold">{userName}</p>
            <p className="truncate text-[11px] text-[var(--muted)]">{partnerName}</p>
            {isSpecial ? (
              <p className="mt-0.5 flex items-center gap-1 truncate text-[10px] font-semibold text-[var(--accent)]">
                <DogHeadArt className="size-3.5" /> modo leitura
              </p>
            ) : null}
          </div>
          <form action={logout}>
            <button type="submit" aria-label="Sair" className="rounded-full p-2 text-[var(--muted)] hover:text-[var(--red)]">
              <LogOut size={17} aria-hidden />
            </button>
          </form>
        </div>
      </aside>

      <div className="xl:pl-[264px]">
        <header className="glass sticky top-0 z-30 border-b border-[var(--line)]">
          <div className="mx-auto max-w-6xl px-4 pt-3 sm:px-7 lg:px-9">
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5 xl:hidden">
                <span className="grid size-8 place-items-center rounded-xl bg-[var(--accent)] text-white">
                  <ChartNoAxesColumnIncreasing size={17} aria-hidden />
                </span>
                <span className="text-[17px] font-bold tracking-[-0.04em]">seuFinança</span>
              </div>
              <div className="hidden xl:block">
                <p className="text-[12px] font-medium uppercase tracking-wider text-[var(--muted)]">Visão atual</p>
              </div>
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={toggle}
                  aria-label={isSpecial ? "Voltar ao layout padrão" : "Ativar layout especial"}
                  title={isSpecial ? "Layout padrão" : "Layout especial com livros e cachorrinho"}
                  className={cn(
                    "grid size-10 place-items-center rounded-full text-[var(--muted)] transition-colors hover:bg-[var(--accent-soft)] hover:text-[var(--accent)]",
                    isSpecial && "bg-[var(--accent-soft)] text-[var(--accent)]",
                  )}
                >
                  {isSpecial ? <DogHeadArt className="size-5" /> : <Sparkles size={18} aria-hidden />}
                </button>
                <ThemeToggle />
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-x-3 gap-y-2 py-3">
              <Segmented
                ariaLabel="Trocar visão"
                value={view}
                options={viewOptions}
                onChange={(value) => setParam("view", value)}
                size="sm"
                className="max-w-full"
              />
              <label className="ml-auto flex h-10 shrink-0 items-center gap-2 rounded-full border border-[var(--line)] bg-[var(--card-2)] px-3.5 text-[13px] font-semibold text-[var(--muted)] transition-colors focus-within:border-[var(--accent)] focus-within:bg-[var(--card)]">
                <CalendarDays size={15} aria-hidden />
                <span className="hidden sm:inline">Mês</span>
                <span className="sr-only">Mês ativo</span>
                <input
                  type="month"
                  value={month}
                  onChange={(event) => {
                    if (event.target.value) setParam("month", event.target.value);
                  }}
                  className="w-[132px] bg-transparent text-[13px] font-semibold text-[var(--fg)] outline-none sm:w-[148px]"
                />
              </label>
            </div>
          </div>
        </header>

        <main className="mx-auto max-w-6xl px-4 pb-[calc(env(safe-area-inset-bottom)+104px)] pt-6 sm:px-7 lg:px-9 xl:pb-16 lg:pt-9">
          <p className="sr-only">Página {pageLabel}</p>
          {children}
        </main>
      </div>

      {/* Tab bar inferior no mobile */}
      <nav
        aria-label="Navegação principal"
        className="glass fixed inset-x-0 bottom-0 z-40 border-t border-[var(--line)] pb-[env(safe-area-inset-bottom)] xl:hidden"
      >
        <ul className="mx-auto flex max-w-lg items-stretch justify-around px-2 pt-2">
          {navigation.map((item) => {
            const active = pathname === item.href;
            const Icon = item.icon;
            return (
              <li key={item.href} className="flex-1">
                <a
                  href={item.href}
                  aria-current={active ? "page" : undefined}
                  className={cn(
                    "flex h-14 flex-col items-center justify-center gap-1 rounded-2xl text-[10px] font-semibold transition-colors",
                    active ? "text-[var(--accent)]" : "text-[var(--muted)]",
                  )}
                >
                  <Icon size={21} strokeWidth={active ? 2.4 : 1.9} aria-hidden />
                  {item.label}
                </a>
              </li>
            );
          })}
        </ul>
      </nav>
      <span className="sr-only">Visão do(a) outro(a): {partnerShort}</span>
      <SpecialCorner />
    </div>
  );
}
