import { PageHeader } from "@/app/admin/_components/page-header";
import { requireAdminPage } from "@/lib/admin-auth";
import { listAbsences } from "@/lib/db/absences";
import { listLedgerEventForms } from "@/lib/db/event-details";
import { listConfirmedEvents, listInquiries } from "@/lib/db/inquiries";
import { serviceForInquiry } from "@/lib/offers/services";
import { toDateKey } from "@/lib/slovenian-date";
import type { OpenInquiry } from "./_components/calendar-entries";
import { getLists, listDoneEvents, listTableRentalEvents } from "@/lib/db/ledger";
import { splitPeople } from "@/lib/ledger/lists";
import { getSlovenianDateString } from "@/lib/slovenian-date";
import { EventCalendar } from "./_components/event-calendar";

export default async function CalendarPage() {
  await requireAdminPage();
  const [planned, done, rentals, absences, lists, forms, allInquiries] = await Promise.all([
    listConfirmedEvents(),
    listDoneEvents(),
    listTableRentalEvents(),
    listAbsences(),
    getLists(),
    listLedgerEventForms(),
    listInquiries(),
  ]);
  // Inquiries still waiting for an answer, on their date: shown dashed so a date already asked for is
  // visible before it is confirmed. Only what the calendar needs goes to the browser.
  const inquiries: OpenInquiry[] = allInquiries.flatMap((inquiry) => {
    const date = toDateKey(inquiry.formData.date);
    if (inquiry.status !== "new" || !date || !serviceForInquiry(inquiry.formData)) return [];
    return [{ id: inquiry.id, date, name: inquiry.formData.name, type: inquiry.formData.type, location: inquiry.formData.location ?? "" }];
  });
  // Who can be marked away: the single names in Izvedba dogodka ("Jan + Mitja" → Jan, Mitja), not Študenti.
  const people = [...new Set(lists.executions.flatMap(splitPeople))].filter((name) => name !== "Študenti");

  return (
    <div className="mx-auto flex w-full max-w-[1400px] flex-col gap-5">
      <PageHeader
        title="Koledar"
        subtitle="Potrjeni in opravljeni dogodki, najem miz, odsotnosti in odprta povpraševanja. Klik na dan pokaže njegove podrobnosti."
      />
      <EventCalendar
        planned={planned}
        done={done}
        rentals={rentals}
        absences={absences}
        inquiries={inquiries}
        lists={{ executions: lists.executions, students: lists.students, tableDrivers: lists.tableDrivers, people }}
        today={getSlovenianDateString()}
        forms={forms}
      />
    </div>
  );
}
