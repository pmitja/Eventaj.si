"use client";

import * as DialogPrimitive from "@radix-ui/react-dialog";
import { motion } from "framer-motion";
import { BarChart3, ChevronRight, LoaderCircle, Search, X } from "lucide-react";
import { useState, type Dispatch, type ReactNode, type SetStateAction } from "react";
import { AnimatedNumber, type NumberFormat } from "@/app/admin/_components/motion";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import type { LedgerTableName } from "@/lib/ledger/schema";
import { cn } from "@/lib/utils";
import { isOptimistic, LedgerCell, useLedgerSave, type GridColumn, type GridRow } from "./ledger-grid";

/** One row of key numbers in a single card: lighter than four KPI cards, so the table comes sooner. */
export function Facts({ items }: { items: { label: string; value: number; format?: NumberFormat; sub?: ReactNode }[] }) {
  return (
    <dl className="m-0 grid grid-cols-2 overflow-hidden rounded-[20px] border border-adm-line bg-adm-card sm:flex sm:flex-wrap">
      {items.map((item, index) => (
        <div
          key={item.label}
          className={cn(
            "flex min-w-0 flex-1 flex-col gap-1 px-4 py-3.5 sm:min-w-[170px] sm:px-5",
            index > 0 && "sm:border-l sm:border-adm-rule",
            index % 2 === 1 && "max-sm:border-l max-sm:border-adm-rule",
            index > 1 && "max-sm:border-t max-sm:border-adm-rule",
          )}
        >
          <dt className="text-[11px] uppercase leading-tight tracking-[.08em] text-adm-muted">{item.label}</dt>
          <dd className="m-0 whitespace-nowrap font-display text-[22px] leading-none sm:text-[24px]">
            <AnimatedNumber value={item.value} format={item.format ?? "plain"} />
          </dd>
          {item.sub && <dd className="m-0 text-[12px] text-adm-muted">{item.sub}</dd>}
        </div>
      ))}
    </dl>
  );
}

/** The year in numbers and charts, below the tables and closed until asked for: the work comes first, the picture second. */
export function ChartsSection({ children, note }: { children: ReactNode; note?: string }) {
  const [open, setOpen] = useState(false);
  return (
    <Collapsible open={open} onOpenChange={setOpen} className="flex flex-col gap-4">
      <CollapsibleTrigger className="group flex items-center gap-2.5 self-start rounded-full border border-adm-soft px-4 py-2 text-sm text-adm-muted transition-colors hover:border-adm-ink hover:text-adm-ink">
        <BarChart3 className="size-4" />
        {open ? "Skrij številke in grafe" : "Številke in grafi"}
        {note && <span className="text-adm-faint">· {note}</span>}
        <motion.span animate={{ rotate: open ? 90 : 0 }} transition={{ duration: 0.2 }}>
          <ChevronRight className="size-4" />
        </motion.span>
      </CollapsibleTrigger>
      <CollapsibleContent className="overflow-hidden data-[state=closed]:animate-collapsible-up data-[state=open]:animate-collapsible-down">
        <div className="flex flex-col gap-5 pb-1">{children}</div>
      </CollapsibleContent>
    </Collapsible>
  );
}

export function SearchBox({
  value,
  onChange,
  placeholder,
  found,
  className,
}: {
  value: string;
  onChange: (value: string) => void;
  placeholder: string;
  found?: number;
  className?: string;
}) {
  return (
    <label className={cn("flex min-w-0 items-center gap-2.5 rounded-full border border-adm-soft bg-adm-card px-4 py-2.5 text-sm transition-colors focus-within:border-adm-ink", className)}>
      <Search className="size-4 shrink-0 text-adm-muted" />
      <input
        type="search"
        value={value}
        onChange={(event) => onChange(event.target.value)}
        placeholder={placeholder}
        aria-label={placeholder}
        className="min-w-0 flex-1 bg-transparent outline-none placeholder:text-adm-faint [&::-webkit-search-cancel-button]:hidden"
      />
      {value && (
        <>
          {found !== undefined && <span className="shrink-0 text-xs tabular text-adm-muted">{found}</span>}
          <button type="button" onClick={() => onChange("")} aria-label="Počisti iskanje" className="text-adm-muted hover:text-adm-ink">
            <X className="size-4" />
          </button>
        </>
      )}
    </label>
  );
}

/** Lowercase and without diacritics, so "crna" finds "Črna"; every word has to appear somewhere. */
export function matches(query: string, values: (string | number | null | undefined)[]) {
  const plain = (text: string) => text.normalize("NFD").replace(/\p{Diacritic}/gu, "").toLowerCase();
  const words = plain(query).split(/\s+/).filter(Boolean);
  if (words.length === 0) return true;
  const haystack = plain(values.filter((v) => v !== null && v !== undefined).join(" "));
  return words.every((word) => haystack.includes(word));
}

/** Which columns the table shows: only those needed for the job at hand. */
export function ViewTabs<T extends string>({ options, value, onChange, label }: { options: readonly T[]; value: T; onChange: (value: T) => void; label: string }) {
  return (
    <div role="group" aria-label={label} className="flex shrink-0 rounded-full border border-adm-soft bg-adm-card p-1 text-sm">
      {options.map((option) => (
        <button
          key={option}
          type="button"
          aria-pressed={option === value}
          onClick={() => onChange(option)}
          className={cn(
            "relative whitespace-nowrap rounded-full px-3.5 py-1.5 transition-colors",
            option === value ? "text-adm-bg" : "text-adm-muted hover:text-adm-ink",
          )}
        >
          {option === value && (
            <motion.span layoutId={`view-${label}`} className="absolute inset-0 rounded-full bg-adm-ink" transition={{ type: "spring", stiffness: 420, damping: 34 }} />
          )}
          <span className="relative">{option}</span>
        </button>
      ))}
    </div>
  );
}

/** Picks columns by key, in the order of the keys. */
export function pick<R extends GridRow>(columns: GridColumn<R>[], keys: readonly string[]) {
  return keys.flatMap((key) => columns.filter((column) => column.key === key));
}

const OWED_KEYS = ["price", "extra", "transfer", "cash", "unpaid"];
const OWED_HINT = "Končni znesek za plačilo – popravite ga, če se razlikuje od ponudbe (dodatne ure, dodatni km …)";

/**
 * Columns of "Opravljeni, čaka plačilo". The final amount often differs from the offer (extra hours …),
 * so whatever the view, the amount owed sits editable right after the client, next to the button that
 * confirms the payment.
 */
export function awaitingColumns<R extends GridRow>(shown: GridColumn<R>[], all: GridColumn<R>[], markPaid: GridColumn<R>) {
  const owed = pick(all, OWED_KEYS).map((column) => (column.type === "money" ? { ...column, hint: OWED_HINT } : column));
  return [...shown.slice(0, 2), ...owed, markPaid, ...shown.slice(2).filter((column) => !OWED_KEYS.includes(column.key))];
}

export type DrawerGroup = { title: string; keys: readonly string[] };

type DrawerProps<R extends GridRow> = {
  table: LedgerTableName;
  row: R | null;
  setRows: Dispatch<SetStateAction<R[]>>;
  columns: GridColumn<R>[];
  groups: DrawerGroup[];
  title: (row: R) => ReactNode;
  subtitle?: (row: R) => ReactNode;
  onClose: () => void;
};

/**
 * One row with all its columns, in groups, on the right. Every field still saves on its own, exactly
 * like the cell in the table: the drawer is a second way into the same row, not a form.
 */
export function RowDrawer<R extends GridRow>({ table, row, setRows, columns, groups, title, subtitle, onClose }: DrawerProps<R>) {
  const { save, saving } = useLedgerSave(table, setRows);

  return (
    <DialogPrimitive.Root open={row !== null} onOpenChange={(open) => !open && onClose()}>
      <DialogPrimitive.Portal>
        <DialogPrimitive.Overlay className="fixed inset-0 z-50 bg-adm-ink/25 data-[state=closed]:animate-out data-[state=open]:animate-in data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0" />
        <DialogPrimitive.Content
          aria-describedby={undefined}
          className="admin-root fixed inset-y-0 right-0 z-50 flex h-dvh w-full max-w-[540px] flex-col border-l border-adm-line bg-adm-bg text-adm-ink shadow-[-24px_0_60px_rgba(28,13,23,.18)] duration-300 data-[state=closed]:animate-out data-[state=open]:animate-in data-[state=closed]:slide-out-to-right data-[state=open]:slide-in-from-right"
        >
          {row && (
            <>
              <header className="flex items-start justify-between gap-4 border-b border-adm-line px-6 pb-5 pt-6">
                <div className="flex min-w-0 flex-col gap-1">
                  {subtitle && <span className="text-sm text-adm-muted first-letter:uppercase">{subtitle(row)}</span>}
                  <DialogPrimitive.Title className="m-0 font-display text-[26px] font-normal leading-tight [overflow-wrap:anywhere]">{title(row)}</DialogPrimitive.Title>
                </div>
                <div className="flex shrink-0 items-center gap-2">
                  {saving && <LoaderCircle className="size-4 animate-spin text-adm-muted" aria-label="Shranjujem" />}
                  <DialogPrimitive.Close className="grid size-9 place-items-center rounded-full border border-adm-soft text-adm-muted transition-colors hover:border-adm-ink hover:text-adm-ink" aria-label="Zapri">
                    <X className="size-4" />
                  </DialogPrimitive.Close>
                </div>
              </header>
              <div key={row.id} className="flex flex-1 flex-col gap-6 overflow-y-auto overscroll-contain px-6 pb-10 pt-5">
                {groups.map((group) => (
                  <section key={group.title} className="flex flex-col gap-1">
                    <h3 className="m-0 mb-1 text-[11px] font-semibold uppercase tracking-[.08em] text-adm-faint">{group.title}</h3>
                    <div className="overflow-hidden rounded-2xl border border-adm-line bg-adm-card">
                      {group.keys.flatMap((key) => columns.filter((column) => column.key === key)).map((column) => (
                        <div key={column.key} className="group grid grid-cols-[132px_minmax(0,1fr)] items-center border-b border-adm-rule last:border-b-0">
                          <span className="px-4 text-[13px] text-adm-muted" title={column.hint}>
                            {column.label}
                          </span>
                          <div className="min-w-0">
                            <LedgerCell column={column} row={row} onSave={(value) => save(row, column.key, value, isOptimistic(column))} />
                          </div>
                        </div>
                      ))}
                    </div>
                  </section>
                ))}
              </div>
            </>
          )}
        </DialogPrimitive.Content>
      </DialogPrimitive.Portal>
    </DialogPrimitive.Root>
  );
}

/**
 * Something on this sheet that waits for us (a refund, items to order), with a button that filters the table to it.
 * Softer than the red UnpaidAlert: nothing here is owed to us by a client.
 */
export function WaitingNotice({
  label,
  value,
  text,
  active,
  onShow,
  showLabel,
}: {
  label: string;
  value: ReactNode;
  text: ReactNode;
  active?: boolean;
  onShow?: () => void;
  showLabel: string;
}) {
  return (
    <div className="flex flex-wrap items-center gap-x-5 gap-y-2 rounded-2xl border border-[#E8D3A6] bg-adm-warn px-4 py-3.5 text-adm-warn-fg sm:px-5">
      <span className="flex items-center gap-2 text-[10px] font-semibold uppercase tracking-[.08em] sm:text-xs">
        <span className="size-2 rounded-full bg-adm-warn-fg" aria-hidden />
        {label}
      </span>
      <span className="font-display text-[22px] leading-none tabular sm:text-[28px]">{value}</span>
      <span className="text-[13px]">{text}</span>
      {onShow && (
        <button
          type="button"
          onClick={onShow}
          className="ml-auto rounded-full bg-adm-warn-fg px-3.5 py-1.5 text-[13px] font-medium text-adm-warn transition-opacity hover:opacity-85"
        >
          {active ? "Prikaži vse" : showLabel}
        </button>
      )}
    </div>
  );
}
