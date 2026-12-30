"use client";

import { ClientPrice } from "@/app/admin/_components/client-price";
import { ArrowUpRight, CalendarPlus, Plus } from "lucide-react";
import Link from "next/link";
import type { Absence } from "@/lib/db/absences";
import { cn } from "@/lib/utils";
import { rangeLabel } from "./absences";
import { crewText, isDone, rentalWho, startTimeOf, typeLabels, whoText, type Entry, type OpenInquiry } from "./calendar-entries";
import { EntryFlagChips } from "./entry-flags";

function dayTitle(date: string) {
  return new Date(`${date}T12:00:00Z`).toLocaleDateString("sl-SI", { weekday: "long", day: "numeric", month: "long", timeZone: "UTC" });
}

function who(entry: Entry) {
  if (entry.kind === "rental") return rentalWho(entry.event) ?? "kdo gre, ni določeno";
  if (entry.kind === "planned") return crewText(entry.event.crew, entry.event.crewStudents) ?? "kdo gre, ni določeno";
  return whoText(entry.event);
}

function where(entry: Entry) {
  if (entry.kind === "planned") return [typeLabels[entry.event.type] ?? entry.event.type, entry.event.location].filter(Boolean).join(" · ");
  if (entry.kind === "rental") return ["Najem miz", entry.event.location].filter(Boolean).join(" · ");
  return [entry.event.service, entry.event.location].filter(Boolean).join(" · ");
}

type Props = {
  date: string | null;
  today: string;
  entries: Entry[];
  absences: Absence[];
  inquiries: OpenInquiry[];
  absentFor: (entry: Entry) => string[];
  onOpen: (entry: Entry) => void;
  onOpenAbsence: (absence: Absence) => void;
  onAdd: (absence: boolean) => void;
};

/**
 * The selected day beside the month: what is on, who is away, which inquiries ask for it, and the
 * buttons to add an event or an absence. Picking a day no longer opens a form by itself.
 */
export function DayPanel({ date, today, entries, absences, inquiries, absentFor, onOpen, onOpenAbsence, onAdd }: Props) {
  if (!date) {
    return (
      <aside className="flex flex-col items-center gap-3 rounded-[20px] border border-dashed border-adm-soft px-5 py-10 text-center text-sm text-adm-muted">
        <CalendarPlus className="size-6" aria-hidden />
        Izberi dan v koledarju, da vidiš, kaj je na sporedu, in dodaš dogodek ali odsotnost.
      </aside>
    );
  }

  const free = entries.length === 0 && absences.length === 0 && inquiries.length === 0;

  return (
    <aside aria-label={`Izbran dan: ${dayTitle(date)}`} className="flex flex-col gap-3 rounded-[20px] border border-adm-line bg-adm-card p-4 sm:p-5">
      <div className="flex flex-col gap-1">
        <span className="text-xs text-adm-muted">{date === today ? "Danes" : date < today ? "Pretekli dan" : "Izbran dan"}</span>
        <h3 className="m-0 font-display text-[22px] font-normal leading-tight first-letter:uppercase">{dayTitle(date)}</h3>
      </div>

      {free && <p className="m-0 rounded-xl bg-adm-ok px-3 py-2.5 text-sm text-adm-ok-fg">Ta dan je prost.</p>}

      {absences.map((absence) => (
        <button
          key={`a${absence.id}`}
          type="button"
          onClick={() => onOpenAbsence(absence)}
          className="flex flex-col gap-0.5 rounded-xl border border-dashed border-adm-sub/60 bg-adm-sand px-3 py-2.5 text-left text-sm transition-colors hover:border-adm-ink"
        >
          <span className="font-semibold">Odsotnost: {absence.people.join(", ")}</span>
          <span className="tabular text-adm-muted">
            {rangeLabel(absence)}
            {absence.note ? ` · ${absence.note}` : ""}
          </span>
        </button>
      ))}

      {entries.map((entry) => {
        const done = isDone(entry, today);
        return (
          <button
            key={entry.key}
            type="button"
            onClick={() => onOpen(entry)}
            className="flex flex-col gap-1 rounded-xl border border-adm-line bg-adm-bg/40 px-3 py-2.5 text-left text-sm transition-colors [overflow-wrap:anywhere] hover:border-adm-soft hover:bg-adm-hover"
          >
            <span className="flex items-start justify-between gap-2">
              <span className="font-semibold">
                {startTimeOf(entry) ? <span className="tabular">{startTimeOf(entry)} · </span> : null}
                {entry.title}
              </span>
              <span className={cn("shrink-0 rounded-full px-2 py-0.5 text-xs font-medium", done ? "bg-adm-ink text-adm-bg" : "bg-adm-ok text-adm-ok-fg")}>
                {done ? "Opravljeno" : "Potrjeno"}
              </span>
            </span>
            {done && entry.kind !== "planned" && <ClientPrice compact row={entry.event} reports={entry.kind === "rental" ? [] : entry.event.reports} />}
            {where(entry) && <span className="text-adm-muted">{where(entry)}</span>}
            <span className="text-adm-muted">{who(entry)}</span>
            <EntryFlagChips entry={entry} today={today} absent={absentFor(entry)} />
          </button>
        );
      })}

      {inquiries.map((inquiry) => (
        <Link
          key={`i${inquiry.id}`}
          href={`/admin#povprasevanje-${inquiry.id}`}
          className="group flex flex-col gap-0.5 rounded-xl border-[1.5px] border-dashed border-adm-accent/70 px-3 py-2.5 text-sm transition-colors hover:border-adm-accent hover:bg-adm-no/40"
        >
          <span className="flex items-center justify-between gap-2">
            <span className="font-semibold">{inquiry.name}</span>
            <ArrowUpRight className="size-4 shrink-0 text-adm-accent" aria-hidden />
          </span>
          <span className="text-adm-muted">
            Odprto povpraševanje · {[typeLabels[inquiry.type] ?? inquiry.type, inquiry.location].filter(Boolean).join(" · ")}
          </span>
        </Link>
      ))}

      <div className="flex flex-wrap gap-2 pt-1">
        <button
          type="button"
          onClick={() => onAdd(false)}
          className="flex items-center gap-1.5 rounded-full bg-adm-ink px-4 py-2 text-sm text-adm-bg transition-colors hover:bg-adm-accent"
        >
          <Plus className="size-4" aria-hidden /> Dogodek
        </button>
        <button
          type="button"
          onClick={() => onAdd(true)}
          className="flex items-center gap-1.5 rounded-full border border-dashed border-adm-sub px-4 py-2 text-sm transition-colors hover:border-solid hover:border-adm-ink"
        >
          <Plus className="size-4" aria-hidden /> Odsotnost
        </button>
      </div>
    </aside>
  );
}
