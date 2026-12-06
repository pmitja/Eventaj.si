import type { InquiryWithOffers } from "@/lib/db/inquiries";
import { STUDENTS_NEEDED } from "@/lib/ledger/lists";
import { getSlovenianDateString, toDateKey } from "@/lib/slovenian-date";
import { formatReceived } from "./format-received";
import { backgroundStage } from "./inquiry-groups";

export type StepTone = "todo" | "warn" | "wait" | "ok";
export type Step = { label: string; tone: StepTone };

const WEEKDAYS = ["ned", "pon", "tor", "sre", "čet", "pet", "sob"];
const MONTHS = ["jan", "feb", "mar", "apr", "maj", "jun", "jul", "avg", "sep", "okt", "nov", "dec"];

/** Day number plus a short weekday and month for the collapsed row; null when there is no date. */
export function shortDate(value: string | null | undefined) {
  const key = toDateKey(value);
  if (!key) return null;
  const [year, month, day] = key.split("-").map(Number);
  const weekday = new Date(Date.UTC(year, month - 1, day)).getUTCDay();
  return { day, label: `${WEEKDAYS[weekday]} · ${MONTHS[month - 1]}`, past: key < getSlovenianDateString() };
}

/** "danes", "včeraj", "pred 3 dnevi" since the inquiry came in (Slovenian calendar days). */
export function receivedAgo(iso: string) {
  const today = Date.parse(getSlovenianDateString());
  const received = Date.parse(getSlovenianDateString(new Date(iso)));
  const days = Math.round((today - received) / 86_400_000);
  if (days <= 0) return "danes";
  if (days === 1) return "včeraj";
  if (days === 2) return "pred 2 dnevoma";
  return `pred ${days} dnevi`;
}

const isBoothWithPrints = (inquiry: InquiryWithOffers) => inquiry.formData.type === "basic" || inquiry.formData.type === "both";

/**
 * What still has to happen for this inquiry, most urgent first, so the collapsed list reads as a to-do list.
 * Mirrors the controls inside the card: offers, crew and students, the event-details form and the background.
 */
export function nextSteps(inquiry: InquiryWithOffers): Step[] {
  const steps: Step[] = [];

  if (inquiry.status === "new") {
    const sent = inquiry.offers.filter((offer) => offer.sentAt).sort((a, b) => (b.sentAt ?? "").localeCompare(a.sentAt ?? ""));
    if (inquiry.offers.length === 0) steps.push({ label: `Brez ponudbe · ${receivedAgo(inquiry.createdAt)}`, tone: "todo" });
    else if (sent.length === 0) steps.push({ label: "Ponudba ni poslana", tone: "warn" });
    else steps.push({ label: `Ponudba poslana ${formatReceived(sent[0].sentAt!).split(",")[0].replace(/ \d{4}$/, "")}`, tone: "wait" });
    return steps;
  }

  if (inquiry.status !== "confirmed") return steps;

  const date = toDateKey(inquiry.formData.date);
  const upcoming = !date || date >= getSlovenianDateString();
  if (!upcoming) return [{ label: "Opravljeno", tone: "ok" }];

  const students = inquiry.crewStudents.length;
  const needed = inquiry.studentsNeeded ?? STUDENTS_NEEDED;
  if (!inquiry.crew && students === 0) steps.push({ label: "Ekipa ni določena", tone: "warn" });
  else if ((inquiry.crew === "Študenti" || !inquiry.crew) && students < needed) steps.push({ label: `Študenti ${students}/${needed}`, tone: "warn" });

  if (isBoothWithPrints(inquiry)) {
    const stage = backgroundStage(inquiry);
    if (stage === "no-link") steps.push({ label: "Pošlji obrazec", tone: "warn" });
    else if (stage === "waiting") steps.push({ label: "Čaka na podatke", tone: "wait" });
    else if (stage === "to-make") steps.push({ label: "Izdelaj ozadje", tone: "todo" });
  }

  return steps.length ? steps : [{ label: "Vse pripravljeno", tone: "ok" }];
}

/** The amount worth seeing in the row: the newest offer, else the estimate from the form. */
export function rowPrice(inquiry: InquiryWithOffers): { value: number; estimate: boolean } | null {
  const latest = [...inquiry.offers].sort((a, b) => b.id - a.id)[0];
  if (latest) return { value: latest.total, estimate: false };
  return inquiry.totalPrice ? { value: inquiry.totalPrice, estimate: true } : null;
}
