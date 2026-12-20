import { format, parseISO, subDays } from "date-fns";
import type { Lead, Status } from "@/lib/conversations/inbox";
export type { Lead, Status, Message } from "@/lib/conversations/inbox";

export const statuses: Record<Status, string> = {
  open: "Odprta ponudba",
  waiting: "Čaka na odgovor stranke",
  review: "Za pregled",
  answered: "Nov odgovor",
  manual: "Ročno vodenje",
  busy: "Termin zaseden",
  confirmed: "Potrjeno",
  reminded: "Opomnik poslan",
  declined: "Zavrnjeno",
  sending: "Pošiljanje",
  uncertain: "Preveri dostavo",
  processing: "V pripravi",
  queued: "V čakalni vrsti",
};
export const fold = (value: string) => value.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();
export const needsReview = (lead: Lead) => ["review", "answered", "uncertain"].includes(lead.status);
// Only the inquiry's final disposition closes the conversation.
export const visibleInInbox = (lead: Lead) => lead.active;
export const reminderDay = (lead: Lead, before: number) =>
  lead.validUntil ? format(subDays(parseISO(lead.validUntil), before), "d. M. yyyy") : "—";
