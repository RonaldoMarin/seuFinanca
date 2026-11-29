"use client";

import { Check, ChevronDown } from "lucide-react";
import {
  forwardRef,
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type ChangeEvent,
  type CSSProperties,
  type InputHTMLAttributes,
  type KeyboardEvent,
  type MutableRefObject,
  type ReactNode,
  type SelectHTMLAttributes,
  type TextareaHTMLAttributes,
} from "react";
import { createPortal } from "react-dom";
import { cn } from "@/lib/utils/cn";

const fieldClass =
  "min-h-[52px] w-full rounded-2xl border border-[var(--line)] bg-[var(--card-2)] px-4 py-3 text-[15px] leading-snug text-[var(--fg)] placeholder:text-[var(--muted)]/70 transition-colors focus:border-[var(--accent)] focus:bg-[var(--card)] focus:outline-none";

export function Label({
  htmlFor,
  children,
  hint,
  className,
}: {
  htmlFor?: string;
  children: ReactNode;
  hint?: string;
  className?: string;
}) {
  return (
    <label htmlFor={htmlFor} className={cn("mb-1.5 flex items-baseline justify-between gap-2 text-[13px] font-semibold", className)}>
      <span>{children}</span>
      {hint ? (
        <span className="max-w-[55%] truncate text-right font-normal text-[var(--muted)]" title={hint}>
          {hint}
        </span>
      ) : null}
    </label>
  );
}

export const Input = forwardRef<HTMLInputElement, InputHTMLAttributes<HTMLInputElement>>(function Input(
  { className, ...props },
  ref,
) {
  return <input ref={ref} className={cn(fieldClass, className)} {...props} />;
});

export type SelectOption = {
  value: string;
  label: string;
  /** Texto secundário exibido dentro do campo e no menu. */
  description?: string;
  /** Ícone exibido dentro do campo e no menu, ao lado do valor. */
  icon?: ReactNode;
  /** Cor do ícone; use uma variável CSS como `var(--green)`. */
  tint?: string;
  /** Prefixo (ex.: emoji) usado só no menu nativo de fallback. */
  nativePrefix?: string;
};

type SelectProps = SelectHTMLAttributes<HTMLSelectElement> & {
  options?: SelectOption[];
  placeholder?: string;
};

type MenuRect = { top: number; bottom: number; left: number; width: number };

export const Select = forwardRef<HTMLSelectElement, SelectProps>(function Select(
  { id, className, children, options, placeholder = "Selecione...", value, defaultValue, onChange, disabled, ...props },
  forwardedRef,
) {
  const wrapperRef = useRef<HTMLDivElement | null>(null);
  const buttonRef = useRef<HTMLButtonElement | null>(null);
  const innerRef = useRef<HTMLSelectElement | null>(null);
  const [current, setCurrent] = useState(String(value ?? defaultValue ?? options?.[0]?.value ?? ""));
  const [nativeText, setNativeText] = useState("");
  const [open, setOpen] = useState(false);
  const [highlighted, setHighlighted] = useState(0);
  const [rect, setRect] = useState<MenuRect | null>(null);

  const assignRef = useCallback(
    (node: HTMLSelectElement | null) => {
      innerRef.current = node;
      if (typeof forwardedRef === "function") forwardedRef(node);
      else if (forwardedRef) (forwardedRef as MutableRefObject<HTMLSelectElement | null>).current = node;
    },
    [forwardedRef],
  );

  // O React Hook Form escreve direto no DOM (ref/reset); manter o valor exibido
  // sincronizado evita mostrar uma opção diferente da realmente selecionada.
  // Sem lista de deps de propósito: o efeito só atualiza quando o valor do DOM muda.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useLayoutEffect(() => {
    const element = innerRef.current;
    if (!element) return;
    const domValue = String(element.value ?? "");
    if (domValue !== current) setCurrent(domValue);
    const text = element.selectedOptions[0]?.textContent?.trim() ?? "";
    if (text !== nativeText) setNativeText(text);
  });

  function handleChange(event: ChangeEvent<HTMLSelectElement>) {
    setCurrent(event.target.value);
    onChange?.(event);
  }

  const measure = useCallback(() => {
    const bounds = buttonRef.current?.getBoundingClientRect();
    if (!bounds) return;
    setRect({ top: bounds.top, bottom: bounds.bottom, left: bounds.left, width: bounds.width });
  }, []);

  function openMenu() {
    if (disabled || !options?.length) return;
    measure();
    setHighlighted(Math.max(0, options.findIndex((option) => option.value === current)));
    setOpen(true);
  }

  function commit(nextValue: string) {
    const element = innerRef.current;
    if (!element) return;
    element.value = nextValue;
    const event = { target: element, currentTarget: element } as unknown as ChangeEvent<HTMLSelectElement>;
    setCurrent(nextValue);
    onChange?.(event);
    setOpen(false);
    buttonRef.current?.focus();
  }

  useEffect(() => {
    if (!open) return;
    function onPointerDown(event: MouseEvent) {
      if (wrapperRef.current && !wrapperRef.current.contains(event.target as Node)) setOpen(false);
    }
    function onViewportChange() {
      measure();
    }
    document.addEventListener("mousedown", onPointerDown);
    window.addEventListener("scroll", onViewportChange, true);
    window.addEventListener("resize", onViewportChange);
    return () => {
      document.removeEventListener("mousedown", onPointerDown);
      window.removeEventListener("scroll", onViewportChange, true);
      window.removeEventListener("resize", onViewportChange);
    };
  }, [open, measure]);

  const list = options ?? [];
  const selected = list.find((option) => option.value === current);
  const tint = selected?.tint ?? "var(--accent)";

  function handleKeyDown(event: KeyboardEvent<HTMLButtonElement>) {
    if (disabled || !list.length) return;
    if (event.key === "Escape") {
      setOpen(false);
      return;
    }
    if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      event.preventDefault();
      if (!open) {
        openMenu();
        return;
      }
      const direction = event.key === "ArrowDown" ? 1 : -1;
      setHighlighted((index) => (index + direction + list.length) % list.length);
      return;
    }
    if (open && (event.key === "Enter" || event.key === " ")) {
      event.preventDefault();
      const option = list[highlighted];
      if (option) commit(option.value);
    }
  }

  // Fallback: se nenhuma opção rica foi informada, mantém o <select> nativo.
  if (!options) {
    return (
      <div className={cn("relative min-w-0", className)}>
        <select
          ref={assignRef}
          {...props}
          value={value}
          defaultValue={defaultValue}
          onChange={handleChange}
          disabled={disabled}
          className={cn(fieldClass, "cursor-pointer pr-10", disabled && "cursor-not-allowed opacity-55")}
        >
          {children}
        </select>
        <ChevronDown
          size={16}
          aria-hidden
          className="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2 text-[var(--muted)]"
        />
      </div>
    );
  }

  const spaceBelow = rect ? window.innerHeight - rect.bottom : 0;
  const flipUp = Boolean(rect && spaceBelow < 264 && rect.top > 264);
  const menuStyle: CSSProperties | undefined = rect
    ? {
        left: rect.left,
        width: rect.width,
        ...(flipUp ? { bottom: window.innerHeight - rect.top + 6 } : { top: rect.bottom + 6 }),
      }
    : undefined;

  return (
    <div ref={wrapperRef} className={cn("relative min-w-0 w-full", className)}>
      <select
        ref={assignRef}
        {...props}
        id={undefined}
        tabIndex={-1}
        aria-hidden="true"
        value={value}
        defaultValue={defaultValue}
        onChange={handleChange}
        disabled={disabled}
        className="sr-only"
      >
        {list.map((option) => (
          <option key={option.value} value={option.value}>
            {`${option.nativePrefix ? `${option.nativePrefix} ` : ""}${option.label}${
              option.description ? ` · ${option.description}` : ""
            }`}
          </option>
        ))}
      </select>
      <button
        ref={buttonRef}
        id={id}
        type="button"
        disabled={disabled}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-label={(props["aria-label"] ?? (selected?.label ?? nativeText)) || placeholder}
        onClick={() => (open ? setOpen(false) : openMenu())}
        onKeyDown={handleKeyDown}
        className={cn(
          fieldClass,
          "flex min-w-0 items-center gap-2.5 pr-10 text-left hover:border-[var(--accent)]/40",
          disabled && "cursor-not-allowed opacity-55",
        )}
      >
        {selected?.icon ? (
          <span
            className="grid size-8 shrink-0 place-items-center rounded-xl"
            style={{
              color: tint,
              backgroundColor: `color-mix(in srgb, ${tint} 14%, transparent)`,
            }}
          >
            {selected.icon}
          </span>
        ) : null}
        <span className="min-w-0 flex-1">
          <span className="block truncate text-[14px] font-semibold tracking-[-0.01em]">
            {(selected?.label ?? nativeText) || placeholder}
          </span>
          {selected?.description ? (
            <span className="mt-0.5 block truncate text-[11px] font-medium text-[var(--muted)]">
              {selected.description}
            </span>
          ) : null}
        </span>
        <ChevronDown
          size={16}
          aria-hidden
          className={cn(
            "absolute right-4 top-1/2 -translate-y-1/2 text-[var(--muted)] transition-transform duration-200",
            open && "rotate-180 text-[var(--accent)]",
          )}
        />
      </button>

      {open && typeof document !== "undefined"
        ? createPortal(
            <div
              role="listbox"
              aria-label={props["aria-label"] ?? "Opções"}
              onMouseDown={(event) => event.stopPropagation()}
              style={menuStyle}
              className="animate-pop-in fixed z-[120] max-h-[min(264px,50vh)] w-full min-w-0 overflow-y-auto rounded-2xl border border-[var(--line)] bg-[var(--card)] p-1.5 shadow-2xl"
            >
              {list.map((option, index) => {
                const isSelected = option.value === current;
                const optionTint = option.tint ?? "var(--accent)";
                return (
                  <button
                    key={option.value}
                    type="button"
                    role="option"
                    aria-selected={isSelected}
                    onMouseEnter={() => setHighlighted(index)}
                    onClick={() => commit(option.value)}
                    className={cn(
                      "flex w-full min-w-0 items-center gap-2.5 rounded-xl px-2.5 py-2 text-left transition-colors",
                      highlighted === index ? "bg-[var(--accent-soft)]" : "hover:bg-[var(--card-2)]",
                    )}
                  >
                    {option.icon ? (
                      <span
                        className="grid size-8 shrink-0 place-items-center rounded-lg"
                        style={{
                          color: optionTint,
                          backgroundColor: `color-mix(in srgb, ${optionTint} 14%, transparent)`,
                        }}
                      >
                        {option.icon}
                      </span>
                    ) : null}
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-[13px] font-semibold text-[var(--fg)]">{option.label}</span>
                      {option.description ? (
                        <span className="mt-0.5 block truncate text-[11px] text-[var(--muted)]">
                          {option.description}
                        </span>
                      ) : null}
                    </span>
                    {isSelected ? <Check size={15} className="shrink-0 text-[var(--accent)]" aria-hidden /> : null}
                  </button>
                );
              })}
            </div>,
            document.body,
          )
        : null}
    </div>
  );
});

export const Textarea = forwardRef<HTMLTextAreaElement, TextareaHTMLAttributes<HTMLTextAreaElement>>(
  function Textarea({ className, ...props }, ref) {
    return <textarea ref={ref} className={cn(fieldClass, "min-h-24 resize-y", className)} {...props} />;
  },
);

export function FieldError({ message }: { message?: string }) {
  if (!message) return null;
  return (
    <p className="mt-1.5 text-[12px] font-medium text-[var(--red)]" role="alert">
      {message}
    </p>
  );
}
