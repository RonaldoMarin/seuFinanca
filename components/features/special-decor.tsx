"use client";

import Image from "next/image";
import { useTheme } from "next-themes";
import { Moon, Sun, X } from "lucide-react";
import { useSyncExternalStore, type ReactNode } from "react";
import { useLayoutMode } from "@/components/providers/layout-mode-provider";
import { cn } from "@/lib/utils/cn";

const noopSubscribe = () => () => {};

const CORNER_KEY = "seufinanca-reading-corner-closed";
const cornerListeners = new Set<() => void>();
let cornerDismissed: boolean | null = null;

function readCornerDismissed(): boolean {
  if (typeof window === "undefined") return false;
  try {
    return window.localStorage.getItem(CORNER_KEY) === "1";
  } catch {
    return false;
  }
}

function subscribeCorner(listener: () => void) {
  cornerListeners.add(listener);
  return () => {
    cornerListeners.delete(listener);
  };
}

function getCornerSnapshot(): boolean {
  if (typeof window === "undefined") return false;
  if (cornerDismissed === null) cornerDismissed = readCornerDismissed();
  return cornerDismissed;
}

function setCornerClosed(closed: boolean) {
  cornerDismissed = closed;
  try {
    if (closed) window.localStorage.setItem(CORNER_KEY, "1");
    else window.localStorage.removeItem(CORNER_KEY);
  } catch {
    // Storage bloqueado: o estado em memória já controla o cartão nesta sessão.
  }
  cornerListeners.forEach((listener) => listener());
}

function dismissCorner() {
  setCornerClosed(true);
}

export function reopenCorner() {
  setCornerClosed(false);
}

export function useCornerDismissed(): boolean {
  return useSyncExternalStore(subscribeCorner, getCornerSnapshot, () => false);
}

const snoopyAssets = {
  main: { src: "/snoopy/transparent/snoopy-main.png", width: 426, height: 720 },
  one: { src: "/snoopy/transparent/snoopy-1.png", width: 554, height: 554 },
  two: { src: "/snoopy/transparent/snoopy-2.png", width: 320, height: 320 },
  three: { src: "/snoopy/transparent/snoopy-3.png", width: 554, height: 554 },
} as const;

export type SnoopyVariant = keyof typeof snoopyAssets;

/** Esconde qualquer conteúdo quando o modo especial não está ativo. */
export function SpecialOnly({ children, className }: { children: ReactNode; className?: string }) {
  const { isSpecial } = useLayoutMode();
  if (!isSpecial) return null;
  return className ? <div className={className}>{children}</div> : <>{children}</>;
}

/** Usa somente as versões com fundo transparente geradas em public/snoopy/transparent. */
export function SnoopyImage({
  variant,
  className,
  alt = "Cachorrinho",
  priority,
}: {
  variant: SnoopyVariant;
  className?: string;
  alt?: string;
  priority?: boolean;
}) {
  const { isSpecial } = useLayoutMode();
  if (!isSpecial) return null;

  const asset = snoopyAssets[variant];
  return (
    <Image
      src={asset.src}
      width={asset.width}
      height={asset.height}
      alt={alt}
      priority={priority}
      unoptimized
      className={cn("object-contain", className)}
    />
  );
}

export function DogBooksArt({ className }: { className?: string }) {
  return (
    <SnoopyImage
      variant="main"
      className={cn("w-auto", className ?? "h-24")}
      alt="Cachorrinho ao lado de livros"
    />
  );
}

export function DogHeadArt({ className }: { className?: string }) {
  return <SnoopyImage variant="two" className={className ?? "size-6"} alt="Cachorrinho" />;
}

/** Cartão flutuante com um toque de carinho e o seletor claro/escuro. */
export function SpecialCorner() {
  const { isSpecial, toggle } = useLayoutMode();
  const { resolvedTheme, setTheme } = useTheme();
  const mounted = useSyncExternalStore(noopSubscribe, () => true, () => false);
  const closed = useCornerDismissed();
  if (!isSpecial || closed) return null;

  const dark = mounted && resolvedTheme === "dark";

  return (
    <aside className="fixed bottom-[calc(env(safe-area-inset-bottom)+92px)] right-4 z-40 hidden w-[218px] sm:block lg:bottom-6 lg:right-6">
      <div className="card p-4 shadow-xl">
        <div className="flex items-center justify-between gap-2">
          <p className="truncate text-[10px] font-bold uppercase tracking-[0.14em] text-[var(--muted)]">
            Cantinho da leitura
          </p>
          <div className="flex shrink-0 items-center gap-1">
            <DogHeadArt className="size-5" />
            <button
              type="button"
              onClick={dismissCorner}
              aria-label="Fechar cantinho da leitura"
              title="Fechar"
              className="grid size-6 place-items-center rounded-full text-[var(--muted)] transition-colors hover:bg-[var(--card-2)] hover:text-[var(--fg)]"
            >
              <X size={13} aria-hidden />
            </button>
          </div>
        </div>
        <div className="my-2 grid place-items-center">
          <SnoopyImage variant="one" className="h-[92px] w-auto" alt="Cachorrinho lendo" />
        </div>
        <p className="text-center font-book text-[13px] italic leading-snug text-[var(--fg)]">
          Um livro, um café e vocês.
        </p>
        <div className="mt-3 grid grid-cols-2 gap-2">
          <button
            type="button"
            aria-pressed={!dark}
            onClick={() => setTheme("light")}
            className={cn(
              "inline-flex h-9 items-center justify-center gap-1.5 rounded-xl border text-[12px] font-semibold transition-colors",
              !dark
                ? "border-transparent bg-[var(--accent-soft)] text-[var(--accent)]"
                : "border-[var(--line)] bg-[var(--card-2)] text-[var(--muted)] hover:text-[var(--fg)]",
            )}
          >
            <Sun size={14} aria-hidden /> Claro
          </button>
          <button
            type="button"
            aria-pressed={dark}
            onClick={() => setTheme("dark")}
            className={cn(
              "inline-flex h-9 items-center justify-center gap-1.5 rounded-xl border text-[12px] font-semibold transition-colors",
              dark
                ? "border-transparent bg-[var(--accent-soft)] text-[var(--accent)]"
                : "border-[var(--line)] bg-[var(--card-2)] text-[var(--muted)] hover:text-[var(--fg)]",
            )}
          >
            <Moon size={14} aria-hidden /> Escuro
          </button>
        </div>
        <button
          type="button"
          onClick={toggle}
          className="mt-2 w-full text-center text-[11px] font-medium text-[var(--muted)] hover:text-[var(--accent)]"
        >
          Voltar ao layout padrão
        </button>
      </div>
    </aside>
  );
}

/** Selo discreto do modo especial na tela de entrada. */
export function SpecialLoginArt() {
  const { isSpecial } = useLayoutMode();
  if (!isSpecial) return null;
  return (
    <div className="inline-flex items-center gap-2 rounded-full bg-[var(--accent-soft)] px-3 py-1.5 text-[12px] font-semibold text-[var(--accent)]">
      <DogHeadArt className="size-5" /> Modo leitura ativado
    </div>
  );
}
