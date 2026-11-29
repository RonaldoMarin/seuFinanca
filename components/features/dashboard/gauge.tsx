import { CircleHelp } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import type { CommitmentLevel } from "@/lib/finance";

const colors: Record<CommitmentLevel, string> = {
  green: "var(--green)",
  yellow: "var(--yellow)",
  red: "var(--red)",
  unknown: "var(--muted)",
};

const labels: Record<CommitmentLevel, string> = {
  green: "Saudável",
  yellow: "Atenção",
  red: "Crítico",
  unknown: "Sem dados",
};

export function Gauge({ ratio, level }: { ratio: number | null; level: CommitmentLevel }) {
  const safe = ratio === null || !Number.isFinite(ratio) ? 0 : Math.max(0, Math.min(1, ratio));
  const radius = 54;
  const circumference = 2 * Math.PI * radius;
  const color = colors[level];

  return (
    <div className="flex flex-col items-center">
      <div className="relative size-[150px]">
        <svg viewBox="0 0 140 140" className="size-full -rotate-90" role="img" aria-label={ratio === null ? "Sem dados de comprometimento" : `Comprometimento de ${Math.round(safe * 100)} por cento da renda livre`}>
          <circle cx="70" cy="70" r={radius} fill="none" stroke="var(--card-2)" strokeWidth="13" />
          <circle
            cx="70"
            cy="70"
            r={radius}
            fill="none"
            stroke={color}
            strokeWidth="13"
            strokeLinecap="round"
            strokeDasharray={circumference}
            strokeDashoffset={circumference * (1 - (ratio === null ? 0 : safe))}
            style={{ transition: "stroke-dashoffset 400ms ease" }}
          />
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <span className="text-[27px] font-bold tabular tracking-tight">{ratio === null ? "—" : `${Math.round(safe * 100)}%`}</span>
          <span className="text-[11px] text-[var(--muted)]">da renda livre</span>
        </div>
      </div>
      <div className="mt-2 flex items-center gap-2">
        <Badge tone={level === "green" ? "success" : level === "yellow" ? "warning" : level === "red" ? "danger" : "neutral"}>
          {labels[level]}
        </Badge>
        <span className="inline-flex items-center gap-1 text-[11px] text-[var(--muted)]" title="Fixos + parcelas divididos pela renda livre">
          <CircleHelp size={13} aria-hidden /> <span className="hidden sm:inline">o que já está comprometido</span>
        </span>
      </div>
    </div>
  );
}
