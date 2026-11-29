"use client";

import { Quote, RefreshCw } from "lucide-react";
import { useState } from "react";
import { cn } from "@/lib/utils/cn";

const quotes = [
  { text: "O Senhor é o meu pastor; nada me faltará.", source: "Salmos 23:1" },
  {
    text: "Tudo tem o seu tempo determinado, e há tempo para todo propósito debaixo do céu.",
    source: "Eclesiastes 3:1",
  },
  { text: "Não temas, porque eu sou contigo; não te assustes, porque eu sou o teu Deus.", source: "Isaías 41:10" },
  { text: "Caminhante, não há caminho; o caminho se faz ao caminhar.", source: "Antonio Machado" },
  {
    text: "A esperança é a coisa com asas que pousa na alma e canta sem parar.",
    source: "Emily Dickinson",
  },
  { text: "O que passou é prólogo.", source: "William Shakespeare · A Tempestade" },
];

export function LoginQuote({ className }: { className?: string }) {
  const [index, setIndex] = useState(0);
  const quote = quotes[index]!;

  return (
    <div
      className={cn(
        "rounded-2xl border border-[var(--line)] bg-[var(--card-2)] px-4 py-4 text-center",
        className,
      )}
    >
      <Quote size={16} className="mx-auto text-[var(--accent)]" aria-hidden />
      <p className="font-book mt-2 text-[13px] italic leading-relaxed text-[var(--fg)]">“{quote.text}”</p>
      <p className="mt-1.5 text-[10px] font-bold uppercase tracking-[0.12em] text-[var(--muted)]">{quote.source}</p>
      <button
        type="button"
        onClick={() => setIndex((current) => (current + 1) % quotes.length)}
        className="mt-2.5 inline-flex items-center gap-1.5 text-[11px] font-semibold text-[var(--muted)] transition-colors hover:text-[var(--accent)]"
      >
        <RefreshCw size={12} aria-hidden /> Outra frase
      </button>
    </div>
  );
}
