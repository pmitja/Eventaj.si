import { PageHeader } from "@/app/admin/_components/page-header";
import { listAbsences } from "@/lib/db/absences";
import { listConfirmedEvents, listInquiries } from "@/lib/db/inquiries";
import { listDoneEvents, listTableRentalEvents } from "@/lib/db/ledger";
import { equipmentItems } from "@/lib/ledger/equipment-items";
import { getSlovenianDateString } from "@/lib/slovenian-date";
import { attentionItems } from "../_components/attention";
import { AttentionRow } from "../_components/attention-row";
import { loadYear } from "../_components/load";
import { OverviewDashboard } from "../_components/overview-dashboard";

export default async function OverviewPage({ params }: { params: Promise<{ year: string }> }) {
  const { ledger, lists } = await loadYear(params);
  const today = getSlovenianDateString();
  // »Za narediti« is about today, so only the current year's Pregled shows it.
  const current = ledger.year === Number(today.slice(0, 4));
  const attention = current
    ? await Promise.all([listInquiries(), listConfirmedEvents(), listDoneEvents(), listTableRentalEvents(), listAbsences()]).then(
        ([inquiries, planned, done, rentals, absences]) => attentionItems({ today, ledger, inquiries, planned, done, rentals, absences }),
      )
    : null;

  return (
    <>
      <PageHeader eyebrow={`Poslovanje ${ledger.year}`} title="Pregled" />
      {attention && <AttentionRow items={attention} />}
      {/* The to-do row already shows what is unpaid; the red banner would say it twice. */}
      <OverviewDashboard ledger={ledger} services={lists.services} equipment={equipmentItems()} today={today} showUnpaid={!attention} />
    </>
  );
}
