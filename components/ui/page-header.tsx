import type { ReactNode } from "react";

export function PageHeader({
  eyebrow,
  title,
  description,
  action,
}: {
  eyebrow?: string;
  title: string;
  description?: string;
  action?: ReactNode;
}) {
  return (
    <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
      <div className="min-w-0">
        {eyebrow ? <p className="mb-1 text-[12px] font-semibold uppercase tracking-wider text-[var(--accent)]">{eyebrow}</p> : null}
        <h1 className="text-[32px] font-bold leading-[1.1] tracking-[-0.04em] sm:text-[38px]">{title}</h1>
        {description ? <p className="mt-2 max-w-2xl text-[14px] leading-relaxed text-[var(--muted)]">{description}</p> : null}
      </div>
      {action ? <div className="flex shrink-0 flex-wrap items-center gap-2">{action}</div> : null}
    </div>
  );
}
