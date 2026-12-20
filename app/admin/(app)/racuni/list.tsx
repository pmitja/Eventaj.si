"use client";

import { ArrowUpRight, Banknote, Download, FileText, Plus, Search, Undo2 } from "lucide-react";
import Link from "next/link";
import { useState, useTransition } from "react";
import { toast } from "sonner";
import { PageHeader } from "@/app/admin/_components/page-header";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { formatNumericSlovenianDate as date } from "@/lib/slovenian-date";
import { euro, stateLabels, type CashSettlement, type InvoiceSummary, type Source } from "@/lib/invoices/model";
import { cn } from "@/lib/utils";
import { markCash, undoCash } from "./actions";

export const primary =
  "inline-flex min-h-11 items-center justify-center gap-2 rounded-full bg-adm-ink px-5 text-sm font-semibold text-adm-card transition hover:opacity-85 active:scale-[.98] disabled:opacity-50";
export const secondary =
  "inline-flex min-h-11 items-center justify-center gap-2 rounded-full border border-adm-soft px-4 text-sm font-medium transition hover:border-adm-ink disabled:opacity-50";
export const field =
  "min-h-11 w-full min-w-0 rounded-xl border border-adm-line bg-adm-card px-3 py-2 text-sm font-normal text-adm-ink outline-none focus:border-adm-accent focus:ring-1 focus:ring-adm-accent disabled:bg-transparent disabled:text-adm-sub";
const months = [
  "Vsi meseci",
  "Januar",
  "Februar",
  "Marec",
  "April",
  "Maj",
  "Junij",
  "Julij",
  "Avgust",
  "September",
  "Oktober",
  "November",
  "December",
];

type Props = { rows: InvoiceSummary[]; sources: Source[]; cash: CashSettlement[]; today: string; cashYear?: string };
type Selection = { event: Source; draft?: InvoiceSummary } | { undo: CashSettlement };

function CashDialog({ selection, close }: { selection: Selection; close: () => void }) {
  const [pending, startTransition] = useTransition();
  const undo = "undo" in selection;
  const event = undo ? selection.undo : selection.event;
  const hasDraft = undo ? selection.undo.hasDraft : !!selection.draft;
  function confirm() {
    startTransition(async () => {
      try {
        const result = undo
          ? await undoCash(selection.undo)
          : await markCash({ source: selection.event.key, draft: selection.draft ?? null });
        if ("error" in result) return void toast.error(result.error);
        toast.success(undo ? "Oznaka je odstranjena." : "Dogodek je v zavihku Gotovina.");
        close();
      } catch {
        toast.error("Spremembe ni bilo mogoče potrditi. Osveži stran in preveri stanje.");
      }
    });
  }
  return (
    <Dialog
      open
      onOpenChange={(open) => {
        if (!open && !pending) close();
      }}
    >
      <DialogContent className="admin-root w-[calc(100vw-24px)] rounded-[20px] border-adm-line bg-adm-card sm:rounded-[20px]">
        <DialogTitle className="pr-8 font-display text-2xl">
          {undo ? "Razveljavi oznako?" : "Plačano z gotovino?"}
        </DialogTitle>
        <DialogDescription className="break-words text-adm-sub">
          {event.name || event.service} · {date(event.date)}
        </DialogDescription>
        {undo ? (
          <p className="m-0 text-sm">
            {hasDraft ? "Osnutek bo spet na voljo za urejanje." : "Dogodek bo spet na voljo za pripravo računa."}
          </p>
        ) : (
          <>
            <p className="m-0 text-sm">
              Potrdi, če je dogodek v celoti plačan z gotovino in v Eventaju ne potrebuješ novega računa.
              {hasDraft && " Osnutek lahko obnoviš z razveljavitvijo oznake."}
            </p>
            <p className="m-0 text-sm text-adm-sub">
              Oznaka ne nadomesti izdaje in davčnega potrjevanja računa. Podatki v Poslovanju ostanejo nespremenjeni.
            </p>
            {(selection.event.paid === false || !!selection.event.amount) && (
              <p className="m-0 rounded-xl bg-adm-sand p-3 text-sm">
                Preveri evidenco v Poslovanju. {selection.event.paid === false && "Dogodek je označen kot neplačan. "}
                {!!selection.event.amount && "Vpisano je nakazilo " + euro(Math.round(selection.event.amount * 100)) + "."}
              </p>
            )}
          </>
        )}
        <div className="flex flex-wrap justify-end gap-3">
          <button className={secondary} disabled={pending} onClick={close}>
            Prekliči
          </button>
          <button className={primary} disabled={pending} onClick={confirm}>
            {pending ? "Shranjujem …" : undo ? "Razveljavi oznako" : "Potrdi brez novega računa"}
          </button>
        </div>
      </DialogContent>
    </Dialog>
  );
}

export function InvoiceList({ rows, sources, cash, today, cashYear }: Props) {
  const [year, setYear] = useState(cashYear ?? today.slice(0, 4));
  const [month, setMonth] = useState("");
  const [query, setQuery] = useState("");
  const [view, setView] = useState(cashYear ? "Gotovina" : rows.length ? "Računi" : "Dogodki");
  const [selection, select] = useState<Selection | null>(null);
  const [includeEarlier, setIncludeEarlier] = useState(false);
  const period = year + month;
  const years = Array.from(new Set([today.slice(0, 4), ...[...rows, ...sources, ...cash].map((r) => r.date.slice(0, 4))]))
    .sort()
    .reverse();
  const filtered = rows.filter((r) => r.date.startsWith(period));
  const issued = filtered.filter((r) => r.state !== "draft");
  const linked = new Set([...rows, ...cash].map((r) => r.source));
  const byKey = new Map(sources.map((s) => [s.key, s]));
  const unlinked = sources.filter((s) => !linked.has(s.key) && s.date.startsWith(period));
  // The earlier period was handled externally. This filter never changes a ledger entry.
  const cutoff = "2026-12-18";
  const events = includeEarlier ? unlinked : unlinked.filter((s) => s.date > cutoff);
  const settled = cash.filter((s) => s.date.startsWith(period));
  const tabs = {
    Računi: filtered.length,
    Osnutki: filtered.length - issued.length,
    Dogodki: events.length,
    Gotovina: settled.length,
  };
  const match = (value: string) => value.toLowerCase().includes(query.trim().toLowerCase());
  const invoices = filtered.filter((r) => (view !== "Osnutki" || r.state === "draft") && match(r.name + " " + r.number));
  const available = events.filter((s) => match(s.name + " " + s.service));
  const isEvents = view === "Dogodki";
  const isCash = view === "Gotovina";
  const closed = settled.filter((s) => match(s.name + " " + s.service));
  function cashButton(event: Source, draft?: InvoiceSummary) {
    return (
      <button
        className={cn(secondary, "mr-4 shrink-0 gap-1.5 px-3 text-xs")}
        aria-label={"Plačano z gotovino · " + (event.name || event.service)}
        onClick={() => select({ event, draft })}
      >
        <Banknote size={16} /> Gotovina
      </button>
    );
  }
  return (
    <>
      <PageHeader
        title="Računi"
        subtitle="Račun pošlješ ročno po pregledu sporočila in priloge."
        action={
          <Link className={primary} href="/admin/racuni?vir=novo">
            <Plus size={17} />
            Nov račun
          </Link>
        }
      />
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-wrap gap-2">
          <select
            aria-label="Leto"
            className={cn(field, "w-auto appearance-auto")}
            value={year}
            onChange={(e) => setYear(e.target.value)}
          >
            {years.map((y) => (
              <option key={y}>{y}</option>
            ))}
          </select>
          <select
            aria-label="Mesec"
            className={cn(field, "w-auto appearance-auto")}
            value={month}
            onChange={(e) => setMonth(e.target.value)}
          >
            {months.map((label, i) => (
              <option key={label} value={i ? "-" + String(i).padStart(2, "0") : ""}>
                {label}
              </option>
            ))}
          </select>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <div className="text-sm text-adm-sub">
            Izdani · {issued.length}{" "}
            <strong className="ml-2 tabular text-adm-ink">{euro(issued.reduce((s, r) => s + r.amount, 0))}</strong>
          </div>
          {issued.length ? (
            <a className={secondary} href={"/api/admin/invoices?period=" + period} download>
              <Download size={16} />
              Izvoz za računovodstvo
            </a>
          ) : (
            <button className={secondary} disabled>
              <Download size={16} />
              Izvoz za računovodstvo
            </button>
          )}
        </div>
      </div>
      <section className="min-w-0 overflow-hidden rounded-[20px] border border-adm-line bg-adm-card">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-adm-line p-4">
          <div className="grid w-full grid-cols-2 gap-1 sm:flex sm:w-auto sm:flex-wrap">
            {Object.entries(tabs).map(([v, n]) => (
              <button
                key={v}
                aria-pressed={view === v}
                onClick={() => setView(v)}
                className={cn(
                  "min-h-11 rounded-full px-3 text-sm transition hover:bg-adm-bg",
                  v === view ? "bg-adm-ink font-semibold text-adm-card hover:bg-adm-ink" : "text-adm-muted",
                )}
              >
                {v} <span className="ml-1 text-xs tabular">{n}</span>
              </button>
            ))}
          </div>
          <label className="relative w-full sm:max-w-64">
            <Search size={16} className="absolute left-3 top-3.5 text-adm-muted" />
            <input
              aria-label="Iskanje"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              className={cn(field, "bg-adm-bg pl-9")}
              placeholder={isEvents || isCash ? "Išči po dogodkih …" : "Naročnik ali številka …"}
            />
          </label>
        </div>
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-adm-line bg-adm-bg/50 px-5 py-3 text-[13px] text-adm-muted">
          {isCash
            ? "Plačano z gotovino brez novega računa v Eventaju. Obdobje velja za datum dogodka."
            : isEvents
              ? "Izberi dogodek za pripravo osnutka ali označi plačilo z gotovino."
              : "Obdobje velja za datum izdaje. Izvoz ZIP vključuje vse izdane račune za to obdobje v PDF in seznam CSV."}
          {isEvents && unlinked.some((s) => s.date <= cutoff) && (
            <label className="flex min-h-10 items-center gap-2">
              <input
                type="checkbox"
                className="size-4 appearance-auto accent-adm-ink"
                checked={includeEarlier}
                onChange={(e) => setIncludeEarlier(e.target.checked)}
              />
              Pokaži tudi dogodke do vključno 18. 12. 2026
            </label>
          )}
        </div>
        <div className="divide-y divide-adm-line">
          {isCash
            ? closed.map((s) => (
                <div key={s.id} className="flex items-center gap-3 px-5 py-4">
                  <Banknote className="hidden text-adm-ok-fg sm:block" size={18} />
                  <div className="min-w-0 flex-1">
                    <strong className="block truncate">{s.name || s.service}</strong>
                    <span className="text-sm text-adm-muted">
                      {date(s.date)} · {s.service}
                    </span>
                  </div>
                  <button className={secondary} onClick={() => select({ undo: s })}>
                    <Undo2 size={16} /> Razveljavi
                  </button>
                </div>
              ))
            : isEvents
              ? available.map((s) => (
                  <div key={s.key} className="flex items-center">
                    <Link
                      className="flex min-w-0 flex-1 flex-col gap-1 p-4 transition hover:bg-adm-bg sm:flex-row sm:items-center sm:gap-4 sm:px-5"
                      href={"/admin/racuni?vir=" + s.key}
                      prefetch={false}
                    >
                      <span className="min-w-0 flex-1">
                        <strong className="block break-words sm:truncate">{s.name || s.service}</strong>
                        <span className="text-sm text-adm-muted">
                          {date(s.date)} · {s.service}
                        </span>
                      </span>
                      {!!s.cash ? (
                        <span className="text-sm tabular text-adm-sub sm:text-right">
                          Gotovina · {euro(Math.round(s.cash * 100))}
                          {!!s.amount && <span className="block">Nakazilo · {euro(Math.round(s.amount * 100))}</span>}
                        </span>
                      ) : (
                        <span className="hidden text-sm tabular sm:block">
                          {s.amount != null ? euro(Math.round(s.amount * 100)) : ""}
                        </span>
                      )}
                      <span className="flex items-center gap-1 text-sm font-medium text-adm-accent">
                        Pripravi <ArrowUpRight size={16} />
                      </span>
                    </Link>
                    {cashButton(s)}
                  </div>
                ))
              : invoices.map((r) => {
                  const event = r.state === "draft" && r.source ? byKey.get(r.source) : undefined;
                  return (
                    <div key={r.id} className="flex items-center">
                      <Link
                        href={"/admin/racuni?id=" + r.id}
                        prefetch={false}
                        className="flex min-w-0 flex-1 flex-wrap items-center gap-3 px-5 py-4 transition hover:bg-adm-bg"
                      >
                        <FileText className="hidden text-adm-muted sm:block" size={18} />
                        <div className="min-w-0 flex-1 basis-36">
                          <strong className="block truncate">{r.name || "Brez naročnika"}</strong>
                          <span className="text-sm text-adm-muted">
                            {r.number || "Brez številke"} · {date(r.date)}
                          </span>
                        </div>
                        <span className="hidden text-sm text-adm-muted md:block">Rok {date(r.due)}</span>
                        <span
                          className={cn(
                            "rounded-full px-3 py-1 text-xs font-semibold",
                            r.state === "sent"
                              ? "bg-adm-ok text-adm-ok-fg"
                              : r.state === "issued"
                                ? "bg-adm-sand"
                                : "bg-adm-bg",
                          )}
                        >
                          {stateLabels[r.state]}
                        </span>
                        <strong className="text-right tabular sm:w-28">{euro(r.amount)}</strong>
                        <ArrowUpRight size={16} />
                      </Link>
                      {event && cashButton(event, r)}
                    </div>
                  );
                })}
          {!(isCash ? closed : isEvents ? available : invoices).length && (
            <div className="px-5 py-14 text-center text-sm text-adm-muted">
              {query
                ? "Ni zadetkov."
                : isCash
                  ? "Za to obdobje ni označenih gotovinskih plačil."
                  : isEvents
                    ? "Za izbrani filter ni dogodkov."
                    : "Za izbrano obdobje ni računov."}
            </div>
          )}
        </div>
      </section>
      {selection && <CashDialog selection={selection} close={() => select(null)} />}
    </>
  );
}
