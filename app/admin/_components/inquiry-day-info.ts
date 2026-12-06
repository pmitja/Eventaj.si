import { toEntries, typeLabels, type Entry } from "@/app/admin/(app)/koledar/_components/calendar-entries";
import { absencesOn } from "@/app/admin/(app)/koledar/_components/absences";
import type { Absence } from "@/lib/db/absences";
import type { CalendarEvent, InquiryWithOffers } from "@/lib/db/inquiries";
import type { DoneEvent, TableRentalEvent } from "@/lib/db/ledger";
import { toDateKey } from "@/lib/slovenian-date";

/** What else is on an inquiry's date: events, other open inquiries and who is away. */
export type DayInfo = {
  busy: { key: string; title: string; detail: string; href: string }[];
  asked: { id: number; name: string }[];
  away: { names: string[]; note: string | null }[];
};

// The inquiry's own calendar entry is not a clash with itself.
const belongsTo = (entry: Entry, id: number) =>
  entry.kind === "planned" ? entry.event.id === id : entry.event.inquiryId === id;

function describe(entry: Entry) {
  if (entry.kind === "planned") return [typeLabels[entry.event.type] ?? entry.event.type, entry.event.location].filter(Boolean).join(" · ");
  if (entry.kind === "rental") return "Najem miz";
  return "Vpisano v Dogodkih";
}

/** Only for inquiries whose date is still ahead (or today): a past date has nothing to check. */
export function dayInfoFor(
  inquiries: InquiryWithOffers[],
  all: { inquiries: InquiryWithOffers[]; planned: CalendarEvent[]; done: DoneEvent[]; rentals: TableRentalEvent[]; absences: Absence[] },
  today: string,
): Record<number, DayInfo> {
  const entries = toEntries(all.planned, all.done, all.rentals, today);
  const open = all.inquiries.flatMap((inquiry) => {
    const date = toDateKey(inquiry.formData.date);
    return inquiry.status === "new" && date ? [{ id: inquiry.id, name: inquiry.formData.name, date }] : [];
  });

  const info: Record<number, DayInfo> = {};
  for (const inquiry of inquiries) {
    const date = toDateKey(inquiry.formData.date);
    if (!date || date < today || inquiry.status === "declined") continue;
    info[inquiry.id] = {
      busy: entries
        .filter((entry) => entry.date === date && !belongsTo(entry, inquiry.id))
        .map((entry) => ({ key: entry.key, title: entry.title, detail: describe(entry), href: entry.href })),
      asked: open.filter((other) => other.date === date && other.id !== inquiry.id).map(({ id, name }) => ({ id, name })),
      away: absencesOn(all.absences, date).map((absence) => ({ names: absence.people, note: absence.note })),
    };
  }
  return info;
}
