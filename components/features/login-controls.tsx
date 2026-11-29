"use client";

import { useTheme } from "next-themes";
import { Moon, Sparkles, Sun } from "lucide-react";
import { useSyncExternalStore } from "react";
import { DogHeadArt } from "@/components/features/special-decor";
import { useLayoutMode } from "@/components/providers/layout-mode-provider";
import { cn } from "@/lib/utils/cn";

const noopSubscribe = () => () => {};

export function LoginControls() {
  const { resolvedTheme, setTheme } = useTheme();
  const mounted = useSyncExternalStore(noopSubscribe, () => true, () => false);
  const { isSpecial, toggle } = useLayoutMode();
  const dark = mounted && resolvedTheme === "dark";

  return (
    <div className="absolute right-4 top-4 z-50 flex items-center gap-1.5 sm:right-6 sm:top-6">
      <button
        type="button"
        onClick={() => setTheme(dark ? "light" : "dark")}
        aria-label={dark ? "Usar tema claro" : "Usar tema escuro"}
        title={dark ? "Tema claro" : "Tema escuro"}
        className="grid size-10 place-items-center rounded-full border border-[var(--line)] bg-[var(--card)]/85 text-[var(--muted)] shadow-sm backdrop-blur transition hover:text-[var(--accent)]"
      >
        {dark ? <Sun size={17} aria-hidden /> : <Moon size={17} aria-hidden />}
      </button>
      <button
        type="button"
        onClick={toggle}
        aria-label={isSpecial ? "Voltar ao layout padrão" : "Ativar layout especial"}
        title={isSpecial ? "Layout padrão" : "Layout especial"}
        className={cn(
          "grid size-10 place-items-center rounded-full border border-[var(--line)] bg-[var(--card)]/85 text-[var(--muted)] shadow-sm backdrop-blur transition hover:text-[var(--accent)]",
          isSpecial && "border-transparent bg-[var(--accent-soft)] text-[var(--accent)]",
        )}
      >
        {isSpecial ? <DogHeadArt className="size-5" /> : <Sparkles size={17} aria-hidden />}
      </button>
    </div>
  );
}
