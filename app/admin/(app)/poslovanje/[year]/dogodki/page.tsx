import { listLedgerEventForms } from "@/lib/db/event-details";
import { type StudentFeedback, cartridgeNames, isCash } from "@/lib/ledger/compute";
import { getSlovenianDateString } from "@/lib/slovenian-date";
import { EventsWorkspace } from "../../_components/events-workspace";
import { loadYear } from "../../_components/load";

export default async function EventsPage({ params }: { params: Promise<{ year: string }> }) {
  const { ledger, lists } = await loadYear(params);
  const forms = await listLedgerEventForms(ledger.year);
  const albums = ledger.stock.filter((item) => item.type === "Album" && item.name).map((item) => item.name as string);
  const reports: Record<number, StudentFeedback[]> = {};
  const studentsByEvent: Record<number, string[]> = {};
  // What the students were paid on the spot from the event's cash (Plačal = Skupni fond (gotovina)).
  const studentCash: Record<number, number> = {};
  for (const row of ledger.students) {
    const id = row.link?.startsWith("e:") ? Number(row.link.slice(2)) : null;
    if (id && (row.extensionHours != null || row.reportedCartridge != null)) {
      const { student, extensionHours, reportedCartridge } = row;
      (reports[id] ??= []).push({ student, extensionHours, reportedCartridge });
    }
    if (id && row.student) (studentsByEvent[id] ??= []).push(row.student);
    if (id && row.paid && isCash(row.payer) && row.amount) studentCash[id] = (studentCash[id] ?? 0) + row.amount;
  }
  return <EventsWorkspace reports={reports} year={ledger.year} rows={ledger.events} lists={lists} albums={albums} cartridges={cartridgeNames(ledger.stock)} studentsByEvent={studentsByEvent} studentCash={studentCash} forms={forms} today={getSlovenianDateString()} />;
}
