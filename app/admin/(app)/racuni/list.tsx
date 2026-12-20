"use client";

import { ArrowUpRight, Download, FileText, Plus, Search } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { PageHeader } from "@/app/admin/_components/page-header";
import { formatNumericSlovenianDate as date } from "@/lib/slovenian-date";
import { euro, stateLabels, type InvoiceSummary, type Source } from "@/lib/invoices/model";
import { cn } from "@/lib/utils";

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

export function InvoiceList({ rows, sources, today }: { rows: InvoiceSummary[]; sources: Source[]; today: string }) {
  const [year, setYear] = useState(today.slice(0, 4));
  const [month, setMonth] = useState("");
  const [query, setQuery] = useState("");
  const [view, setView] = useState(rows.length ? "Računi" : "Dogodki");
  const [includeEarlier, setIncludeEarlier] = useState(false);
  const period = year + month;
  const years = Array.from(
    new Set([today.slice(0, 4), ...rows.map((r) => r.date.slice(0, 4)), ...sources.map((s) => s.date.slice(0, 4))]),
  )
    .sort()
    .reverse();
  const filtered = rows.filter((r) => r.date.startsWith(period));
  const issued = filtered.filter((r) => r.state !== "draft");
  const linked = new Set(rows.map((r) => r.source));
  const unlinked = sources.filter((s) => !linked.has(s.key) && s.date.startsWith(period));
  // The earlier period was handled externally. This filter never changes a ledger entry.
  const cutoff = "2026-12-18";
  const events = includeEarlier ? unlinked : unlinked.filter((s) => s.date > cutoff);
  const tabs = { Računi: filtered.length, Osnutki: filtered.length - issued.length, Dogodki: events.length };
  const match = (value: string) => value.toLowerCase().includes(query.trim().toLowerCase());
  const invoices = filtered.filter((r) => (view !== "Osnutki" || r.state === "draft") && match(r.name + " " + r.number));
  const available = events.filter((s) => match(s.name + " " + s.service));
  const isEvents = view === "Dogodki";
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
          <div className="flex flex-wrap gap-1">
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
              placeholder={isEvents ? "Išči po dogodkih …" : "Naročnik ali številka …"}
            />
          </label>
        </div>
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-adm-line bg-adm-bg/50 px-5 py-3 text-[13px] text-adm-muted">
          {isEvents
            ? "Izberi dogodek ali najem za pripravo osnutka."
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
          {isEvents
            ? available.map((s) => (
                <Link
                  className="flex items-center gap-4 px-5 py-4 transition hover:bg-adm-bg"
                  key={s.key}
                  href={"/admin/racuni?vir=" + s.key}
                  prefetch={false}
                >
                  <span className="min-w-0 flex-1">
                    <strong className="block truncate">{s.name || s.service}</strong>
                    <span className="text-sm text-adm-muted">
                      {date(s.date)} · {s.service}
                    </span>
                  </span>
                  <span className="hidden text-sm tabular sm:block">
                    {s.amount != null ? euro(Math.round(s.amount * 100)) : ""}
                  </span>
                  <span className="flex items-center gap-1 text-sm font-medium text-adm-accent">
                    Pripravi <ArrowUpRight size={16} />
                  </span>
                </Link>
              ))
            : invoices.map((r) => (
                <Link
                  key={r.id}
                  href={"/admin/racuni?id=" + r.id}
                  prefetch={false}
                  className="flex flex-wrap items-center gap-3 px-5 py-4 transition hover:bg-adm-bg"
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
                      r.state === "sent" ? "bg-adm-ok text-adm-ok-fg" : r.state === "issued" ? "bg-adm-sand" : "bg-adm-bg",
                    )}
                  >
                    {stateLabels[r.state]}
                  </span>
                  <strong className="w-28 text-right tabular">{euro(r.amount)}</strong>
                  <ArrowUpRight size={16} />
                </Link>
              ))}
          {!(isEvents ? available : invoices).length && (
            <div className="px-5 py-14 text-center text-sm text-adm-muted">
              {query ? "Ni zadetkov." : isEvents ? "Za izbrani filter ni dogodkov." : "Za izbrano obdobje ni računov."}
            </div>
          )}
        </div>
      </section>
    </>
  );
}
