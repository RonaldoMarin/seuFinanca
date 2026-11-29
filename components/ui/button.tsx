"use client";

import Link from "next/link";
import { forwardRef, type ButtonHTMLAttributes, type ReactNode } from "react";
import { cn } from "@/lib/utils/cn";

type Variant = "primary" | "secondary" | "ghost" | "danger";
type Size = "sm" | "md" | "lg" | "icon";

const variants: Record<Variant, string> = {
  primary: "bg-[var(--accent)] text-white hover:bg-[var(--accent-strong)] shadow-sm",
  secondary: "bg-[var(--card-2)] text-[var(--fg)] border border-[var(--line)] hover:bg-[var(--accent-soft)]",
  ghost: "text-[var(--fg)] hover:bg-[var(--accent-soft)]",
  danger: "bg-[var(--red)]/12 text-[var(--red)] hover:bg-[var(--red)]/20",
};

const sizes: Record<Size, string> = {
  sm: "h-9 px-3 text-[13px] rounded-xl gap-1.5",
  md: "h-11 px-4 text-sm rounded-2xl gap-2",
  lg: "h-13 px-5 text-[15px] rounded-2xl gap-2",
  icon: "size-10 rounded-full",
};

type CommonProps = {
  variant?: Variant;
  size?: Size;
  loading?: boolean;
  className?: string;
  children?: ReactNode;
  "aria-label"?: string;
};

type ButtonProps = CommonProps & ButtonHTMLAttributes<HTMLButtonElement> & { href?: never };
type LinkProps = CommonProps & { href: string };

export const Button = forwardRef<HTMLButtonElement, ButtonProps | LinkProps>(function Button(
  { variant = "primary", size = "md", loading = false, className, children, href, "aria-label": ariaLabel, ...rest },
  ref,
) {
  const classes = cn(
    "inline-flex select-none items-center justify-center whitespace-nowrap font-semibold transition-all duration-200 active:scale-[0.97] disabled:pointer-events-none disabled:opacity-45",
    variants[variant],
    sizes[size],
    className,
  );

  if (href !== undefined) {
    return (
      <Link href={href} className={classes} aria-label={ariaLabel}>
        {children}
      </Link>
    );
  }

  const buttonProps = rest as ButtonHTMLAttributes<HTMLButtonElement>;
  return (
    <button ref={ref} className={classes} aria-label={ariaLabel} disabled={loading || buttonProps.disabled} {...buttonProps}>
      {loading ? <span className="size-4 animate-spin rounded-full border-2 border-current border-t-transparent" /> : null}
      {children}
    </button>
  );
});
