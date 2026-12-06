"use client";

import { ChevronLeft, ChevronRight, Plus } from "lucide-react";
import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { useMemo, useRef, useState, useSyncExternalStore, type CSSProperties } from "react";
import { MONTHS_FULL } from "@/app/admin/_components/charts";
import { plural } from "@/app/admin/_components/plural";
import type { Absence } from "@/lib/db/absences";
import type { EventDetailsRequest } from "@/lib/db/event-details";
import type { CalendarEvent } from "@/lib/db/inquiries";
import type { DoneEvent, TableRentalEvent } from "@/lib/db/ledger";
import { cn } from "@/lib/utils";
import { AbsenceDialog } from "./absence-dialog";
import { absenceTitle, absencesOn, absentAmong, rangeLabel } from "./absences";
import { ABSENCE, AddEventDialog, type CalendarLists } from "./add-event-dialog";
import { crewNames, crewText, isDone, plannedFacts, rentalFacts, rentalWho, startTimeOf, toEntries, typeLabels, whoShort, whoText, type Entry, type OpenInquiry } from "./calendar-entries";
import { DayPanel } from "./day-panel";
import { entryWarnings, WarnMark } from "./entry-flags";
import { EventDialog } from "./event-dialog";
import { MonthList, MonthSummary } from "./month-list";

const WEEKDAYS = ["Po", "To", "Sr", "Če", "Pe", "So", "Ne"];
const INQUIRIES_KEY = "eventaj.koledar.povprasevanja";

type Props = {
  planned: CalendarEvent[];
  done: DoneEvent[];
  rentals: TableRentalEvent[];
  absences: Absence[];
  inquiries: OpenInquiry[];
  lists: CalendarLists;
  today: string;
  // The event-details form of each Dogodki row, by row id.
  forms: Record<number, EventDetailsRequest>;
};

const pad = (value: number) => String(value).padStart(2, "0");

function shift(month: string, by: number) {
  const date = new Date(Date.UTC(Number(month.slice(0, 4)), Number(month.slice(5)) - 1 + by, 1));
  return `${date.getUTCFullYear()}-${pad(date.getUTCMonth() + 1)}`;
}

function chipTitle(entry: Entry) {
  if (entry.kind === "rental") {
    const { location, contact, notes } = entry.event;
    return [
      `Najem miz: ${entry.title}`,
      [rentalFacts(entry.event).join(" · "), location].filter(Boolean).join(" · "),
      `Kdo gre: ${rentalWho(entry.event) ?? "ni določeno"}`,
      contact ? `Kontakt: ${contact}` : null,
      notes ? `Opomba: ${notes}` : null,
    ].filter(Boolean).join("\n");
  }
  if (entry.kind === "planned") {
    const { startTime, location, crew, crewStudents, note, contact } = entry.event;
    return [
      `Potrjeno: ${entry.title}`,
      [startTime, location].filter(Boolean).join(" · "),
      `Kdo gre: ${crewText(crew, crewStudents) ?? "ni določeno"}`,
      plannedFacts(entry.event).join(" · "),
      contact ? `Kontakt: ${contact}` : null,
      note ? `Opomba: ${note}` : null,
    ].filter(Boolean).join("\n");
  }
  const title = `${entry.kind === "booked" ? "Potrjeno: " : ""}${entry.title} · ${whoText(entry.event)}`;
  const { contact, notes } = entry.event;
  return [title, contact ? `Kontakt: ${contact}` : null, notes ? `Opomba: ${notes}` : null].filter(Boolean).join("\n");
}

type Bar = { absence: Absence; start: number; end: number; lane: number };

// Absences touching this week as bars from their first to their last day in it, stacked in lanes
// so two overlapping absences never sit on top of each other.
function weekBars(week: (string | null)[], absences: Absence[]): { bars: Bar[]; lanes: number } {
  const days = week.flatMap((date, index) => (date ? [{ date, index }] : []));
  if (days.length === 0) return { bars: [], lanes: 0 };
  const first = days[0].date;
  const last = days[days.length - 1].date;
  const ends: number[] = [];
  const bars = absences
    .filter((a) => a.from <= last && a.to >= first)
    .sort((a, b) => a.from.localeCompare(b.from) || b.to.localeCompare(a.to))
    .map((absence) => {
      const start = days.find((day) => day.date >= absence.from)!.index;
      const end = [...days].reverse().find((day) => day.date <= absence.to)!.index;
      let lane = ends.findIndex((taken) => taken < start);
      if (lane < 0) lane = ends.push(end) - 1;
      else ends[lane] = end;
      return { absence, start, end, lane };
    });
  return { bars, lanes: ends.length };
}

// Whether open inquiries show on the calendar, remembered in this browser. A tiny store, so the server
// render (always shown) and the remembered choice never disagree during hydration.
const inquiryListeners = new Set<() => void>();
function subscribeInquiries(listener: () => void) {
  inquiryListeners.add(listener);
  return () => {
    inquiryListeners.delete(listener);
  };
}
function storeShowInquiries(show: boolean) {
  try {
    window.localStorage.setItem(INQUIRIES_KEY, show ? "1" : "0");
  } catch {
    // Private mode: the choice is just not remembered.
  }
  inquiryListeners.forEach((listener) => listener());
}

function readShowInquiries() {
  try {
    return window.localStorage.getItem(INQUIRIES_KEY) !== "0";
  } catch {
    return true;
  }
}

export function EventCalendar({ planned, done, rentals, absences, inquiries, lists, today, forms }: Props) {
  const entries = useMemo(() => toEntries(planned, done, rentals, today), [planned, done, rentals, today]);
  const [open, setOpen] = useState<Entry | null>(null);
  const [openAbsence, setOpenAbsence] = useState<Absence | null>(null);
  // The day to add on; service preselects the kind (the "Odsotnost" buttons).
  const [adding, setAdding] = useState<{ date: string; service?: string } | null>(null);
  const [picked, setPicked] = useState<string | null>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  // On a phone the day panel sits under the month, out of sight: bring it up when a day is tapped.
  function pick(date: string, reveal = false) {
    setPicked(date);
    if (reveal && window.matchMedia("(max-width: 639px)").matches) {
      requestAnimationFrame(() => panelRef.current?.scrollIntoView({ behavior: "smooth", block: "start" }));
    }
  }
  const showInquiries = useSyncExternalStore(subscribeInquiries, readShowInquiries, () => true);
  // Who set to work an upcoming entry has an absence that day.
  const absentFor = (entry: Entry) => (isDone(entry, today) ? [] : absentAmong(absences, entry.date, crewNames(entry)));
  const pathname = usePathname();
  const param = useSearchParams().get("mesec");

  // The URL is the only source of the month, so a refresh or "back" from an inquiry returns to it.
  // Next.js syncs history.replaceState into useSearchParams without a server round trip.
  const month = param && /^\d{4}-(0[1-9]|1[0-2])$/.test(param) ? param : today.slice(0, 7);
  function setMonth(next: string) {
    window.history.replaceState(null, "", next === today.slice(0, 7) ? pathname : `${pathname}?mesec=${next}`);
  }

  // The picked day while its month is shown; otherwise today, when today is in this month.
  const selected = picked?.startsWith(month) ? picked : today.startsWith(month) ? today : null;

  const year = Number(month.slice(0, 4));
  const monthIndex = Number(month.slice(5)) - 1;
  const leading = (new Date(Date.UTC(year, monthIndex, 1)).getUTCDay() + 6) % 7; // Monday first
  const days = new Date(Date.UTC(year, monthIndex + 1, 0)).getUTCDate();
  const cells: (string | null)[] = [...Array(leading).fill(null), ...Array.from({ length: days }, (_, i) => `${month}-${pad(i + 1)}`)];
  while (cells.length % 7) cells.push(null);
  const weeks = Array.from({ length: cells.length / 7 }, (_, w) => cells.slice(w * 7, w * 7 + 7));

  const inMonth = entries.filter((entry) => entry.date.startsWith(month));
  const monthAbsences = absences.filter((a) => a.from.slice(0, 7) <= month && month <= a.to.slice(0, 7));
  const monthInquiries = showInquiries ? inquiries.filter((inquiry) => inquiry.date.startsWith(month)) : [];
  const byDay = new Map<string, Entry[]>();
  for (const entry of inMonth) byDay.set(entry.date, [...(byDay.get(entry.date) ?? []), entry]);
  const inquiriesOn = (date: string) => monthInquiries.filter((inquiry) => inquiry.date === date);
  const flagged = inMonth.filter((entry) => !isDone(entry, today) && entryWarnings(entry, today, absentFor(entry)).length > 0).length;
  const openCount = inquiries.filter((inquiry) => inquiry.date.startsWith(month)).length;

  return (
    <section className="flex min-w-0 flex-col gap-5 rounded-[20px] border border-adm-line bg-adm-card p-4 sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-col gap-1.5">
          <h2 className="m-0 font-display text-[32px] font-normal leading-none">
            {MONTHS_FULL[monthIndex]} <span className="text-adm-muted">{year}</span>
          </h2>
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
            <MonthSummary entries={inMonth} today={today} />
            {flagged > 0 && (
              <span className="flex items-center gap-1.5 text-sm font-medium text-adm-no-fg">
                <WarnMark className="ring-0" />
                {plural(flagged, "potrebuje pozornost", "potrebujeta pozornost", "potrebujejo pozornost", "potrebuje pozornost")}
              </span>
            )}
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => storeShowInquiries(!showInquiries)}
            aria-pressed={showInquiries}
            className={cn(
              "flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-sm transition-colors",
              showInquiries ? "border-adm-accent bg-adm-no text-adm-no-fg" : "border-adm-soft hover:border-adm-ink",
            )}
          >
            <span className="size-2.5 rounded-[3px] border-[1.5px] border-dashed border-adm-accent" aria-hidden />
            Povpraševanja{openCount ? ` · ${openCount}` : ""}
          </button>
          <button
            type="button"
            onClick={() => setMonth(today.slice(0, 7))}
            className="rounded-full border border-adm-soft px-3 py-1.5 text-sm transition-colors hover:border-adm-ink"
          >
            Danes
          </button>
          {[
            { by: -1, label: "Prejšnji mesec", Icon: ChevronLeft },
            { by: 1, label: "Naslednji mesec", Icon: ChevronRight },
          ].map(({ by, label, Icon }) => (
            <button
              key={by}
              type="button"
              onClick={() => setMonth(shift(month, by))}
              aria-label={label}
              className="grid size-9 place-items-center rounded-full border border-adm-soft transition-colors hover:border-adm-ink"
            >
              <Icon className="size-4" />
            </button>
          ))}
        </div>
      </div>

      <div className="grid items-start gap-5 xl:grid-cols-[minmax(0,1fr)_300px]">
        <div className="flex min-w-0 flex-col gap-3">
          <div className="overflow-hidden rounded-xl border border-adm-line text-sm">
            <div className="grid grid-cols-7 border-b border-adm-line bg-adm-side">
              {WEEKDAYS.map((day) => (
                <div key={day} className="px-2 py-1.5 text-xs uppercase tracking-[.06em] text-adm-muted">
                  {day}
                </div>
              ))}
            </div>
            {weeks.map((week, w) => {
              const { bars, lanes } = weekBars(week, monthAbsences);
              return (
                <div
                  key={week.find(Boolean) ?? w}
                  style={{ "--lanes": lanes } as CSSProperties}
                  className={cn("relative grid grid-cols-7", w < weeks.length - 1 && "border-b border-adm-line")}
                >
                  {week.map((date, i) => (
                    <div
                      key={date ?? `empty-${w}-${i}`}
                      onClick={date ? () => pick(date, true) : undefined}
                      className={cn(
                        "group relative flex min-h-[64px] min-w-0 flex-col gap-1 p-1 pt-[calc(30px+var(--lanes)*8px)] sm:min-h-[104px] sm:p-1.5 sm:pt-[calc(32px+var(--lanes)*22px)]",
                        i < 6 && "border-r border-adm-line",
                        date ? "cursor-pointer transition-colors hover:bg-adm-hover/60" : "bg-adm-hover/60",
                        date === selected && "bg-adm-hi ring-2 ring-inset ring-adm-accent hover:bg-adm-hi",
                      )}
                    >
                      {date && (
                        <span className="absolute inset-x-1 top-1 flex items-center justify-between sm:inset-x-1.5 sm:top-1.5">
                          <button
                            type="button"
                            onClick={(event) => {
                              event.stopPropagation();
                              pick(date, true);
                            }}
                            aria-pressed={date === selected}
                            aria-label={`${Number(date.slice(8))}. ${Number(date.slice(5, 7))}.`}
                            className={cn(
                              "grid size-6 place-items-center rounded-full text-xs tabular",
                              date === today && "bg-adm-accent font-semibold text-adm-bg",
                              date !== today && date < today && "text-adm-faint",
                            )}
                          >
                            {Number(date.slice(8))}
                          </button>
                          <button
                            type="button"
                            onClick={(event) => {
                              event.stopPropagation();
                              setPicked(date);
                              setAdding({ date });
                            }}
                            aria-label={`Dodaj dogodek ${Number(date.slice(8))}. ${Number(date.slice(5, 7))}.`}
                            className="hidden size-6 place-items-center rounded-full text-adm-muted opacity-0 transition-opacity hover:bg-adm-ink hover:text-adm-bg focus-visible:opacity-100 group-hover:opacity-100 sm:grid"
                          >
                            <Plus className="size-3.5" />
                          </button>
                        </span>
                      )}
                      {(date ? byDay.get(date) ?? [] : []).map((entry) => {
                        const warnings = entryWarnings(entry, today, absentFor(entry));
                        return (
                          <button
                            key={entry.key}
                            type="button"
                            onClick={(event) => {
                              event.stopPropagation();
                              setPicked(entry.date);
                              setOpen(entry);
                            }}
                            title={[chipTitle(entry), ...warnings.map((warning) => `Pozor: ${warning}`)].join("\n")}
                            aria-label={[entry.title, ...warnings].join(", ")}
                            className={cn(
                              "relative flex w-full items-center gap-1 rounded-md text-left transition-opacity hover:opacity-75 sm:px-1.5 sm:py-0.5",
                              isDone(entry, today) ? "bg-adm-ink !text-adm-bg" : entry.kind === "rental" ? "bg-adm-warn !text-adm-warn-fg" : "bg-adm-ok !text-adm-ok-fg",
                            )}
                          >
                            {/* Phones only get a marker; the day panel carries the details. */}
                            <span className="block h-1.5 sm:hidden" aria-hidden />
                            <span className="hidden min-w-0 flex-1 flex-col sm:flex">
                              <span className="truncate text-xs leading-tight">
                                {startTimeOf(entry) ? `${startTimeOf(entry)} ` : ""}
                                {entry.kind === "rental" ? "Mize · " : ""}
                                {entry.title}
                              </span>
                              {whoShort(entry) && <span className="truncate text-[11px] leading-tight opacity-75">{whoShort(entry)}</span>}
                            </span>
                            {warnings.length > 0 && <WarnMark className="absolute -right-1 -top-1.5 size-3.5 ring-adm-card sm:static sm:size-4 sm:ring-0" />}
                          </button>
                        );
                      })}
                      {(date ? inquiriesOn(date) : []).map((inquiry) => (
                        <Link
                          key={`i${inquiry.id}`}
                          href={`/admin#povprasevanje-${inquiry.id}`}
                          onClick={(event) => event.stopPropagation()}
                          title={`Odprto povpraševanje: ${inquiry.name}\n${[typeLabels[inquiry.type] ?? inquiry.type, inquiry.location].filter(Boolean).join(" · ")}`}
                          className="block w-full rounded-md border-[1.5px] border-dashed border-adm-accent/70 text-adm-no-fg transition-colors hover:border-adm-accent hover:bg-adm-no/50 sm:px-1.5 sm:py-0.5"
                        >
                          <span className="block h-1 sm:hidden" aria-hidden />
                          <span className="hidden truncate text-xs leading-tight sm:block">{inquiry.name}</span>
                        </Link>
                      ))}
                    </div>
                  ))}
                  {bars.map(({ absence, start, end, lane }) => (
                    <button
                      key={absence.id}
                      type="button"
                      onClick={() => setOpenAbsence(absence)}
                      title={absenceTitle(absence)}
                      aria-label={`Odsotnost: ${absence.people.join(", ")}, ${rangeLabel(absence)}`}
                      style={{ left: `calc(100% / 7 * ${start} + 4px)`, width: `calc(100% / 7 * ${end - start + 1} - 8px)`, "--lane": lane } as CSSProperties}
                      className="absolute top-[calc(28px+var(--lane)*8px)] h-1.5 truncate rounded-md border border-dashed border-adm-sub/60 bg-adm-sand text-left text-[11px] leading-[18px] text-adm-sub transition-colors hover:border-adm-ink sm:top-[calc(31px+var(--lane)*22px)] sm:h-5 sm:px-1.5"
                    >
                      <span className="hidden sm:inline">Odsotnost: {absence.people.join(", ")}</span>
                    </button>
                  ))}
                </div>
              );
            })}
          </div>

          <div className="flex flex-wrap gap-x-4 gap-y-1 text-[13px] text-adm-muted">
            <Legend className="bg-adm-ok" label="Potrjeno" />
            <Legend className="bg-adm-ink" label="Opravljeno" />
            <Legend className="bg-adm-warn" label="Najem miz" />
            <Legend className="border-[1.5px] border-dashed border-adm-accent" label="Odprto povpraševanje" />
            <Legend className="border border-dashed border-adm-sub bg-adm-sand" label="Odsotnost" />
            <span className="flex items-center gap-1.5">
              <WarnMark className="ring-0" /> Manjka izvedba ali ura, ali je izvajalec odsoten
            </span>
          </div>
        </div>

        <div ref={panelRef} className="scroll-mt-20 xl:sticky xl:top-6">
          <DayPanel
            date={selected}
            today={today}
            entries={selected ? byDay.get(selected) ?? [] : []}
            absences={selected ? absencesOn(absences, selected) : []}
            inquiries={selected ? inquiriesOn(selected) : []}
            absentFor={absentFor}
            onOpen={setOpen}
            onOpenAbsence={setOpenAbsence}
            onAdd={(absence) => selected && setAdding({ date: selected, service: absence ? ABSENCE : undefined })}
          />
        </div>
      </div>

      <MonthList entries={inMonth} today={today} absentFor={absentFor} onOpen={setOpen} />
      {open && (
        <EventDialog
          key={open.key}
          entry={open}
          today={today}
          absences={absences}
          form={open.kind === "done" || open.kind === "booked" ? (forms[open.event.id] ?? null) : undefined}
          students={lists.students}
          executions={lists.executions}
          tableDrivers={lists.tableDrivers}
          onClose={() => setOpen(null)}
        />
      )}
      {openAbsence && <AbsenceDialog key={openAbsence.id} absence={openAbsence} onClose={() => setOpenAbsence(null)} />}
      <AddEventDialog date={adding?.date ?? null} service={adding?.service} lists={lists} absences={absences} onClose={() => setAdding(null)} />
    </section>
  );
}

function Legend({ className, label }: { className: string; label: string }) {
  return (
    <span className="flex items-center gap-1.5">
      <span className={cn("size-2.5 rounded-[3px]", className)} aria-hidden />
      {label}
    </span>
  );
}
