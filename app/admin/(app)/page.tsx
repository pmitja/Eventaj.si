import { requireAdminPage } from "@/lib/admin-auth";
import { listAbsences } from "@/lib/db/absences";
import { listConfirmedEvents, listInquiries } from "@/lib/db/inquiries";
import { getLists, listDoneEvents, listTableRentalEvents } from "@/lib/db/ledger";
import { getSlovenianDateString } from "@/lib/slovenian-date";
import { dayInfoFor } from "../_components/inquiry-day-info";
import { backgroundStage } from "../_components/inquiry-groups";
import { InquiryList } from "../_components/inquiry-list";
import { InquiryTabs } from "../_components/inquiry-tabs";
import { countInView, findView, inView, INQUIRY_VIEWS, type InquiryViewSlug } from "../_components/inquiry-views";
import { ManualInquiryButton } from "../_components/manual-inquiry";
import { PageHeader } from "../_components/page-header";

type Props = { searchParams: Promise<{ prikaz?: string | string[] }> };

// What each stage means, for the line under the title.
const stageHints: Partial<Record<InquiryViewSlug, string>> = {
  "brez-ponudbe": "Povpraševanja, za katera ponudba še ni pripravljena",
  "ni-poslana": "Ponudba je pripravljena, a še ni označena kot poslana",
  "caka-odgovor": "Ponudba je poslana, stranka še ni odgovorila",
  "v-pripravi": "Potrjeni prihajajoči dogodki, pri katerih še nekaj manjka",
  pripravljeno: "Potrjeni prihajajoči dogodki z ekipo, obrazcem in ozadjem",
};

export default async function AdminPage({ searchParams }: Props) {
  await requireAdminPage();
  const [inquiries, lists, planned, done, rentals, absences, { prikaz }] = await Promise.all([
    listInquiries(),
    getLists(),
    listConfirmedEvents(),
    listDoneEvents(),
    listTableRentalEvents(),
    listAbsences(),
    searchParams,
  ]);
  const today = getSlovenianDateString();
  const view = findView(prikaz);
  const counts = Object.fromEntries(INQUIRY_VIEWS.map((item) => [item.slug, countInView(item, inquiries, today)])) as Record<InquiryViewSlug, number>;
  const shown = inquiries.filter((inquiry) => inView(view, inquiry, today));
  const dayInfo = dayInfoFor(shown, { inquiries, planned, done, rentals, absences }, today);

  const withoutOffer = shown.filter((inquiry) => inquiry.offers.length === 0).length;
  const stages = shown.map(backgroundStage);
  const stageCount = (stage: ReturnType<typeof backgroundStage>) => stages.filter((item) => item === stage).length;
  const subtitle =
    view.slug === "ozadja"
      ? `${stageCount("no-link")} brez poslane povezave · ${stageCount("waiting")} čaka na želje stranke · ${stageCount("to-make")} za izdelavo · ${stageCount("ready")} pripravljenih`
      : [
          stageHints[view.slug] ?? `${shown.length} v prikazu »${view.label}«`,
          view.slug === "aktivna" && withoutOffer ? `${withoutOffer} brez ponudbe` : null,
          `${inquiries.length} prejetih skupaj`,
        ]
          .filter(Boolean)
          .join(" · ");

  return (
    <div className="mx-auto flex w-full max-w-[1040px] flex-col gap-5 xl:max-w-[1400px]">
      <PageHeader title="Povpraševanja" subtitle={subtitle} action={<ManualInquiryButton onActiveView={view.status === "new"} />} />
      <InquiryTabs active={view} counts={counts} />
      <InquiryList
        key={view.slug}
        inquiries={shown}
        empty={view.empty}
        viewLabel={view.label}
        byBackground={view.slug === "ozadja"}
        dayInfo={dayInfo}
        crewLists={{ executions: lists.executions, students: lists.students, tableDrivers: lists.tableDrivers }}
      />
    </div>
  );
}
