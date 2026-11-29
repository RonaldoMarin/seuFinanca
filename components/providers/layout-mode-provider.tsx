"use client";

import { createContext, useCallback, useContext, useEffect, useSyncExternalStore, type ReactNode } from "react";

export type LayoutMode = "classic" | "special";

type LayoutModeContextValue = {
  mode: LayoutMode;
  isSpecial: boolean;
  mounted: boolean;
  toggle: () => void;
  setMode: (mode: LayoutMode) => void;
};

const LayoutModeContext = createContext<LayoutModeContextValue | null>(null);
const STORAGE_KEY = "seufinanca-layout-mode";
const listeners = new Set<() => void>();
let clientMode: LayoutMode | null = null;

function readStored(): LayoutMode {
  if (typeof window === "undefined") return "classic";
  try {
    return window.localStorage.getItem(STORAGE_KEY) === "special" ? "special" : "classic";
  } catch {
    return "classic";
  }
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

function getSnapshot(): LayoutMode {
  if (typeof window === "undefined") return "classic";
  if (clientMode === null) clientMode = readStored();
  return clientMode;
}

function getServerSnapshot(): LayoutMode {
  return "classic";
}

const noopSubscribe = () => () => {};

export function LayoutModeProvider({ children }: { children: ReactNode }) {
  const mode = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
  const mounted = useSyncExternalStore(noopSubscribe, () => true, () => false);

  const setMode = useCallback((next: LayoutMode) => {
    if (typeof window === "undefined") return;
    clientMode = next;
    try {
      window.localStorage.setItem(STORAGE_KEY, next);
    } catch {
      // Modo privado pode bloquear o storage; o estado em memória ainda funciona.
    }
    listeners.forEach((listener) => listener());
  }, []);

  const toggle = useCallback(() => {
    setMode(getSnapshot() === "special" ? "classic" : "special");
  }, [setMode]);

  useEffect(() => {
    if (!mounted) return;
    document.documentElement.classList.toggle("layout-special", mode === "special");
  }, [mode, mounted]);

  return (
    <LayoutModeContext.Provider
      value={{ mode, isSpecial: mode === "special", mounted, toggle, setMode }}
    >
      {children}
    </LayoutModeContext.Provider>
  );
}

export function useLayoutMode(): LayoutModeContextValue {
  const context = useContext(LayoutModeContext);
  if (!context) throw new Error("useLayoutMode deve ser usado dentro de LayoutModeProvider.");
  return context;
}
