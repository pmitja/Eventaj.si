import { PageHeader } from "@/app/admin/_components/page-header";
import { requireAdminPage } from "@/lib/admin-auth";
import { listAbsences } from "@/lib/db/absences";
import { listLedgerEventForms } from "@/lib/db/event-details";
import { listConfirmedEvents } from "@/lib/db/inquiries";
import { getLists, listDoneEvents, listTableRentalEvents } from "@/lib/db/ledger";
import { splitPeople } from "@/lib/ledger/lists";
import { getSlovenianDateString } from "@/lib/slovenian-date";
import { EventCalendar } from "./_components/event-calendar";

export default async function CalendarPage() {
  await requireAdminPage();
  const [planned, done, rentals, absences, lists, forms] = await Promise.all([
    listConfirmedEvents(),
    listDoneEvents(),
    listTableRentalEvents(),
    listAbsences(),
    getLists(),
    listLedgerEventForms(),
  ]);
  // Who can be marked away: the single names in Izvedba dogodka ("Jan + Mitja" → Jan, Mitja), not Študenti.
  const people = [...new Set(lists.executions.flatMap(splitPeople))].filter((name) => name !== "Študenti");

  return (
    <div className="mx-auto flex w-full max-w-[1200px] flex-col gap-5">
      <PageHeader
        title="Koledar"
        subtitle="Potrjena povpraševanja, opravljeni dogodki, najem miz in odsotnosti, čez vsa leta. Klik na dan doda nov dogodek ali odsotnost."
      />
      <EventCalendar
        planned={planned}
        done={done}
        rentals={rentals}
        absences={absences}
        lists={{ executions: lists.executions, students: lists.students, tableDrivers: lists.tableDrivers, people }}
        today={getSlovenianDateString()}
        forms={forms}
      />
    </div>
  );
}
