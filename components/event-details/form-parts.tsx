import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

export function Section({
  step,
  title,
  children,
}: {
  step: number;
  title: string;
  children: ReactNode;
}) {
  const id = `podatki-${step}`;
  return (
    <section
      aria-labelledby={id}
      className="grid gap-8 rounded-[20px] border border-[var(--ev-rule)] bg-[var(--ev-white)] p-5 sm:p-7 md:p-10"
    >
      <header className="flex items-baseline gap-4">
        <span
          className="ev-display ev-tabular text-[15px] text-[var(--ev-wine)]"
          aria-hidden="true"
        >
          {String(step).padStart(2, "0")}
        </span>
        <h2 id={id} className="ev-display text-[clamp(26px,2.6vw,34px)]">
          {title}
        </h2>
      </header>
      {children}
    </section>
  );
}

export function FieldError({ message }: { message?: string }) {
  if (!message) return null;
  return (
    <p
      data-field-error
      className="mt-2 text-[14px] font-medium text-[var(--ev-wine)]"
    >
      {message}
    </p>
  );
}

export function Hint({ children }: { children: ReactNode }) {
  return (
    <p className="mt-2 text-[14px] leading-relaxed text-[var(--ev-stone)]">
      {children}
    </p>
  );
}

const labelClass =
  "mb-3 block text-[12px] font-semibold uppercase tracking-[0.14em] text-[var(--ev-stone)]";

export function Label({
  htmlFor,
  children,
}: {
  htmlFor: string;
  children: ReactNode;
}) {
  return (
    <label htmlFor={htmlFor} className={labelClass}>
      {children}
    </label>
  );
}

// A labelled group of buttons: the label names the group for screen readers.
export function Group({
  label,
  children,
}: {
  label: string;
  children: ReactNode;
}) {
  return (
    <div role="group" aria-label={label}>
      <span className={labelClass} aria-hidden="true">
        {label}
      </span>
      {children}
    </div>
  );
}

export function Choices<T extends string>({
  label,
  items,
  value,
  onChange,
  columns,
}: {
  label: string;
  items: readonly { value: T; label: string }[];
  value: string;
  onChange: (value: T) => void;
  columns: string;
}) {
  return (
    <div
      role="radiogroup"
      aria-label={label}
      className={cn("grid gap-2", columns)}
    >
      {items.map((item) => (
        <button
          key={item.value}
          type="button"
          role="radio"
          aria-checked={value === item.value}
          onClick={() => onChange(item.value)}
          className="ev-choice"
        >
          {item.label}
        </button>
      ))}
    </div>
  );
}
