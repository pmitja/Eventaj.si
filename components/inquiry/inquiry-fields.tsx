import { cn } from "@/lib/utils";
import { useId, type ReactNode } from "react";

export function RequiredMark() {
  return <span aria-hidden="true" className="font-semibold text-[var(--ev-wine)]">*</span>;
}

export function Field({
  label,
  htmlFor,
  required = false,
  children,
}: {
  label: string;
  htmlFor?: string;
  required?: boolean;
  children: ReactNode;
}) {
  const labelId = useId();
  const Label = htmlFor ? "label" : "span";
  return (
    <div className="min-w-0" role={htmlFor ? undefined : "group"} aria-labelledby={htmlFor ? undefined : labelId}>
      <Label id={labelId} htmlFor={htmlFor} className="mb-2 block text-sm font-medium text-[var(--eventaj-muted)]">
        {label}
        {required && <>&nbsp;<RequiredMark /></>}
        {required && !htmlFor && <span className="sr-only"> (obvezno)</span>}
      </Label>
      {children}
    </div>
  );
}

export function PillGrid({
  items,
  value,
  onChange,
  columns,
  format,
  children,
}: {
  items: string[];
  value: string;
  onChange: (value: string) => void;
  columns: string;
  format?: (item: string) => string;
  children?: ReactNode;
}) {
  return (
    <div className={cn("grid gap-2", columns)}>
      {items.map((item) => (
        <button
          key={item}
          type="button"
          onClick={() => onChange(item)}
          aria-pressed={value === item}
          className={cn(
            "min-h-12 min-w-0 rounded-[12px] border px-2 py-3 text-center text-sm font-medium transition-colors sm:px-4",
            value === item
              ? "border-[var(--eventaj-ink)] bg-[var(--eventaj-ink)] text-[var(--eventaj-paper)]"
              : "border-[rgba(20,17,15,0.15)] bg-transparent text-[var(--eventaj-ink)] hover:border-[var(--eventaj-ink)]",
          )}
        >
          {format ? format(item) : item}
        </button>
      ))}
      {children}
    </div>
  );
}
