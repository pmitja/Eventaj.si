import { absentAmong } from "@/app/admin/(app)/koledar/_components/absences";
import { crewNames, isDone, missingCrew, missingTime, toEntries } from "@/app/admin/(app)/koledar/_components/calendar-entries";
import { backgroundStage, needsBackground } from "@/app/admin/_components/inquiry-groups";
import { receivedAgo } from "@/app/admin/_components/inquiry-next-step";
import { plural } from "@/app/admin/_components/plural";
import type { Absence } from "@/lib/db/absences";
import type { CalendarEvent, InquiryWithOffers } from "@/lib/db/inquiries";
import type { DoneEvent, TableRentalEvent } from "@/lib/db/ledger";
import { computeOverview, formatEur, unpaidAmount } from "@/lib/ledger/compute";
import type { LedgerYear } from "@/lib/ledger/schema";
import { toDateKey } from "@/lib/slovenian-date";

export type AttentionItem = {
  key: string;
  value: string;
  label: string;
  detail: string;
  href: string;
  // Nothing left to do: the tile is shown quietly.
  clear: boolean;
};

// How far ahead the calendar tile looks for events that still miss crew, time or have someone away.
const DAYS_AHEAD = 30;

// The word form for n without the number ("povpraševanji čakata" for 2).
const form = (n: number, one: string, two: string, few: string, many: string) => plural(n, one, two, few, many).replace(/^\d+ /, "");
const short = (date: string) => `${Number(date.slice(8))}. ${Number(date.slice(5, 7))}.`;

function addDays(date: string, days: number) {
  const d = new Date(`${date}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

type Input = {
  today: string;
  ledger: LedgerYear;
  inquiries: InquiryWithOffers[];
  planned: CalendarEvent[];
  done: DoneEvent[];
  rentals: TableRentalEvent[];
  absences: Absence[];
};

/**
 * The four things the Pregled to-do row counts: inquiries still waiting for an offer, upcoming events
 * the calendar flags, backgrounds to make and money not paid yet. Same rules as the pages they link to.
 */
export function attentionItems({ today, ledger, inquiries, planned, done, rentals, absences }: Input): AttentionItem[] {
  // Povpraševanja: new ones with no offer sent yet (none made, or made but not marked sent).
  const waiting = inquiries
    .filter((inquiry) => inquiry.status === "new" && !inquiry.offers.some((offer) => offer.sentAt))
    .sort((a, b) => a.createdAt.localeCompare(b.createdAt));
  const unsent = waiting.filter((inquiry) => inquiry.offers.length > 0).length;

  // Koledar: the same flags as the calendar chips, for the next DAYS_AHEAD days.
  const until = addDays(today, DAYS_AHEAD);
  const flagged = toEntries(planned, done, rentals, today)
    .filter((entry) => entry.date >= today && entry.date <= until && !isDone(entry, today))
    .map((entry) => {
      const away = absentAmong(absences, entry.date, crewNames(entry));
      const reason = missingCrew(entry) ? "izvedba ni določena" : away.length ? `odsoten: ${away.join(", ")}` : missingTime(entry, today) ? "ni začetne ure" : null;
      return { entry, reason };
    })
    .filter((item) => item.reason !== null);
  const first = flagged[0];

  // Ozadja: confirmed photo booth events whose customer sent the form, background not made yet.
  const booths = inquiries.filter((inquiry) => needsBackground(inquiry, today));
  const toMake = booths
    .filter((inquiry) => backgroundStage(inquiry) === "to-make")
    .sort((a, b) => (toDateKey(a.formData.date) ?? "9999").localeCompare(toDateKey(b.formData.date) ?? "9999"));
  const noLink = booths.filter((inquiry) => backgroundStage(inquiry) === "no-link").length;
  const nextBackground = toMake[0] ? toDateKey(toMake[0].formData.date) : null;

  // Neplačano: this year's Dogodki and Najem miz rows marked unpaid.
  const { unpaid } = computeOverview(ledger);
  const unpaidEvents = ledger.events.filter((row) => row.date && unpaidAmount(row) !== null).length;
  const unpaidRentals = ledger.tables.filter((row) => row.date && unpaidAmount(row) !== null).length;
  const unpaidWhat = [
    unpaidEvents ? plural(unpaidEvents, "dogodek", "dogodka", "dogodki", "dogodkov") : null,
    unpaidRentals ? plural(unpaidRentals, "najem", "najema", "najemi", "najemov") : null,
  ].filter(Boolean).join(" + ");

  return [
    {
      key: "offers",
      value: String(waiting.length),
      label: form(waiting.length, "povpraševanje čaka ponudbo", "povpraševanji čakata ponudbo", "povpraševanja čakajo ponudbo", "povpraševanj čaka ponudbo"),
      detail: waiting.length
        ? [`najstarejše prejeto ${receivedAgo(waiting[0].createdAt)}`, unsent ? plural(unsent, "ponudba ni poslana", "ponudbi nista poslani", "ponudbe niso poslane", "ponudb ni poslanih") : null].filter(Boolean).join(" · ")
        : "Na vsa povpraševanja je odgovorjeno.",
      href: "/admin",
      clear: waiting.length === 0,
    },
    {
      key: "calendar",
      value: String(flagged.length),
      label: `${form(flagged.length, "dogodek", "dogodka", "dogodki", "dogodkov")} v ${DAYS_AHEAD} dneh brez ekipe, ure ali z odsotnim`,
      detail: first ? `Najprej ${short(first.entry.date)} ${first.entry.title}: ${first.reason}` : "Vsi prihajajoči dogodki imajo ekipo in uro.",
      href: first ? `/admin/koledar?mesec=${first.entry.date.slice(0, 7)}` : "/admin/koledar",
      clear: flagged.length === 0,
    },
    {
      key: "backgrounds",
      value: String(toMake.length),
      label: form(toMake.length, "ozadje za izdelavo", "ozadji za izdelavo", "ozadja za izdelavo", "ozadij za izdelavo"),
      detail: [
        toMake.length ? `prvo za ${nextBackground ? short(nextBackground) : "dogodek brez datuma"}` : noLink ? null : "Nobeno ozadje ne čaka.",
        noLink ? `${noLink} ${form(noLink, "obrazec še ni poslan", "obrazca še nista poslana", "obrazci še niso poslani", "obrazcev še ni poslanih")}` : null,
      ].filter(Boolean).join(" · "),
      href: "/admin?prikaz=ozadja",
      clear: toMake.length === 0 && noLink === 0,
    },
    {
      key: "unpaid",
      value: formatEur(unpaid),
      label: "neplačano",
      detail: unpaidWhat ? `Čaka na plačilo: ${unpaidWhat}` : `Vse v ${ledger.year} je plačano.`,
      href: `/admin/poslovanje/${ledger.year}/dogodki`,
      clear: !unpaidWhat,
    },
  ];
}
