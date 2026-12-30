"use client";

import { ClientPrice } from "@/app/admin/_components/client-price";
import { ArrowUpRight, UserX, X } from "lucide-react";
import Link from "next/link";
import { useState, type ReactNode } from "react";
import { EventFormSection } from "@/app/admin/_components/event-form-link";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import type { EventDetailsRequest } from "@/lib/db/event-details";
import type { Absence } from "@/lib/db/absences";
import { formatPlain } from "@/lib/ledger/compute";
import { splitPeople } from "@/lib/ledger/lists";
import { absenceWarning, absentAmong } from "./absences";
import { crewText, isDone, rentalWho, typeLabels, whoText, type Entry } from "./calendar-entries";
import { ExecutionPicker } from "./execution-picker";
import { QuickInfo } from "./quick-info";
import { StudentsPicker } from "./students-picker";

function dateLabel(date: string) {
  return new Date(`${date}T12:00:00Z`).toLocaleDateString("sl-SI", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  });
}

// execution, students: the current pick, which may be newer than the entry the calendar handed in.
function rows(entry: Entry, execution: string | null, students: string[]): [string, ReactNode][] {
  if (entry.kind === "rental") {
    const event = entry.event;
    return [
      ["Šifra", event.code],
      ["Storitev", "Najem miz"],
      ["Št. miz", event.tableCount !== null ? formatPlain(event.tableCount) : null],
      ["Lokacija", event.location],
      ["Kdo gre", rentalWho({ ...event, deliveredBy: execution, students }) ?? "ni določeno"],
      ["Kontakt", event.contact],
      ["Opomba", event.notes],
    ];
  }
  if (entry.kind === "planned") {
    const event = entry.event;
    const booth = event.type === "basic" || event.type === "both";
    return [
      ["Začetek", event.startTime],
      ["Lokacija", event.location || "ni znana"],
      ["Storitev", typeLabels[event.type] ?? event.type],
      ["Trajanje", event.type !== "equipment" && event.hours ? `${event.hours} h` : null],
      ["Album", !booth ? null : event.album === "Ne" ? "brez albuma" : event.album ?? "še ni znano"],
      ["Obrazec", booth ? (event.detailsSubmitted ? "oddan" : "čaka na obrazec") : null],
      ["Kdo gre", crewText(execution, students) ?? "ni določeno"],
      ["Kontakt", event.contact],
      ["Opomba", event.note],
    ];
  }
  const event = entry.event;
  return [
    ["Šifra", event.code],
    ["Začetek", event.startTime],
    ["Lokacija", event.location],
    ["Storitev", event.service],
    ["Trajanje", event.hours !== null ? `${formatPlain(event.hours)} h` : null],
    ["Kilometri", entry.kind === "done" && event.km !== null ? `${formatPlain(event.km)} km` : null],
    ["Album", entry.kind === "done" ? (event.albumUsed ? `da${event.album ? ` (${event.album})` : ""}` : "ne") : event.album],
    ["Izvedba", whoText({ ...event, execution, students })],
    ["Kontaktna oseba", event.onsiteContact],
    ["Kontakt", event.contact],
    ["Ozadje", event.background],
    ["Okvir", event.frame],
    ["Opomba", event.notes],
  ];
}

type Props = {
  entry: Entry;
  today: string;
  absences: Absence[];
  // A Dogodki row's event-details form (null = no link yet); undefined for inquiries and table rentals.
  form?: EventDetailsRequest | null;
  students: string[];
  executions: string[];
  tableDrivers: string[];
  onClose: () => void;
};

export function EventDialog({ entry, today, absences, form, students: studentOptions, executions, tableDrivers, onClose }: Props) {
  const [execution, setExecution] = useState(
    entry.kind === "planned" ? entry.event.crew : entry.kind === "rental" ? entry.event.deliveredBy : entry.event.execution,
  );
  const [students, setStudents] = useState(entry.kind === "planned" ? entry.event.crewStudents : entry.event.students);
  const linkLabel = entry.kind === "planned" ? "Odpri povpraševanje" : entry.kind === "rental" ? "Odpri v Najemu miz" : "Odpri v Dogodkih";
  const done = isDone(entry, today);
  // Follows the current pick, so choosing someone who is away warns right away.
  const pickedNames = [
    ...splitPeople(execution),
    ...(entry.kind === "rental" ? splitPeople(entry.event.pickedBy) : []),
    ...students,
  ];
  const warning = done ? null : absenceWarning(absentAmong(absences, entry.date, pickedNames));

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="admin-root block max-h-[92dvh] w-[calc(100vw-24px)] max-w-lg overflow-y-auto overscroll-contain rounded-[20px] border-0 bg-adm-bg p-5 shadow-[0_24px_60px_rgba(28,13,23,.25)] sm:rounded-[20px] sm:p-7 [&>button:last-child]:hidden">
        <div className="flex items-start justify-between gap-4">
          <div className="min-w-0">
            <DialogDescription className="flex items-center gap-2 text-xs uppercase tracking-[.08em] text-adm-muted">
              <span className={done ? "size-2 rounded-full bg-adm-ink" : "size-2 rounded-full bg-adm-ok-fg"} aria-hidden />
              {done ? "Opravljeno" : "Potrjeno"} · {dateLabel(entry.date)}
            </DialogDescription>
            <DialogTitle className="mt-1.5 break-words font-display text-[30px] font-normal leading-[1.05] tracking-normal">
              {entry.title}
            </DialogTitle>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="grid size-9 shrink-0 place-items-center rounded-full border border-adm-soft transition-[border-color,transform] hover:rotate-90 hover:border-adm-ink"
            aria-label="Zapri"
          >
            <X className="size-4" />
          </button>
        </div>

        {entry.kind === "planned" && entry.ledger && <ClientPrice row={entry.ledger} reports={entry.ledger.reports} />}
        {entry.kind !== "planned" && (
          <ClientPrice row={entry.event} reports={entry.kind === "rental" ? [] : entry.event.reports} />
        )}

        <QuickInfo entry={entry} execution={execution} students={students} />

        <dl className="m-0 mt-5 grid grid-cols-[96px_minmax(0,1fr)] gap-x-4 gap-y-2.5 text-sm">
          {rows(entry, execution, students)
            .filter(([, value]) => value)
            .map(([label, value]) => (
              <div key={label} className="contents">
                <dt className="text-adm-muted">{label}</dt>
                <dd className="m-0 whitespace-pre-line break-words [text-wrap:pretty]">{value}</dd>
              </div>
            ))}
        </dl>

        <div className="mt-5 flex flex-col gap-2 border-t border-adm-line pt-4 text-sm">
          <span className="text-[11px] font-semibold uppercase tracking-[.06em] text-adm-sub">
            {entry.kind === "rental" ? "Dostavil / peljal" : "Izvedba"}
          </span>
          <ExecutionPicker
            entry={entry}
            value={execution}
            students={students}
            executions={executions}
            tableDrivers={tableDrivers}
            onChange={setExecution}
          />
          {warning && (
            <p role="status" className="m-0 flex items-start gap-2 rounded-xl bg-adm-sand px-3 py-2 text-[13px] text-[#6E3A5A]">
              <UserX className="mt-0.5 size-4 shrink-0" />
              {warning}
            </p>
          )}
          <span className="mt-2 text-[11px] font-semibold uppercase tracking-[.06em] text-adm-sub">Študenti</span>
          <StudentsPicker entry={entry} execution={execution} value={students} options={studentOptions} onChange={setStudents} />
        </div>

        {form !== undefined && (entry.kind === "done" || entry.kind === "booked") && (
          <div className="mt-5 border-t border-adm-line pt-4 text-sm">
            <EventFormSection eventId={entry.event.id} request={form} />
          </div>
        )}

        <Link
          href={`/admin/racuni?vir=${entry.kind === "planned" ? "p" + entry.event.id : entry.event.inquiryId ? "p" + entry.event.inquiryId : (entry.kind === "rental" ? "t" : "d") + entry.event.id}`}
          className="mr-3 mt-6 inline-flex items-center gap-1.5 rounded-full bg-adm-ink px-4 py-2 text-sm text-adm-card hover:opacity-85"
        >
          Račun <ArrowUpRight className="size-4" />
        </Link>
        <Link
          href={entry.href}
          className="mt-6 inline-flex items-center gap-1.5 rounded-full border border-adm-soft px-4 py-2 text-sm transition-colors hover:border-adm-ink"
        >
          {linkLabel}
          <ArrowUpRight className="size-4" />
        </Link>
      </DialogContent>
    </Dialog>
  );
}
