import type { ReactNode } from "react";
import { PageHeader } from "@/app/admin/_components/page-header";
import { listStudentAccounts, requireAdminPage } from "@/lib/admin-auth";
import { getLists, listYears } from "@/lib/db/ledger";
import { ListsForm } from "../_components/lists-form";
import { StudentAccounts } from "../_components/student-accounts";
import { YearsPanel } from "../_components/years-panel";

const SECTIONS = [
  { id: "seznami", title: "Spustni seznami", note: "Izbire v tabelah Poslovanja (nekdanji list »Pomožni podatki«)." },
  { id: "dostopi", title: "Dostopi za študente", note: "Študent se prijavi na isti strani in vidi samo svoje dogodke, podatke za izvedbo in svoj zaslužek." },
  { id: "leta", title: "Poslovna leta", note: "Novo leto prevzame artikle z zalogo (trenutna zaloga postane začetna) in denar v fondu kot začetno stanje." },
] as const;

function Section({ id, children }: { id: (typeof SECTIONS)[number]["id"]; children: ReactNode }) {
  const section = SECTIONS.find((item) => item.id === id)!;
  return (
    <section id={id} aria-labelledby={`${id}-naslov`} className="flex scroll-mt-6 flex-col gap-4">
      <div className="flex flex-col gap-1">
        <h2 id={`${id}-naslov`} className="m-0 font-display text-[26px] font-normal leading-tight">
          {section.title}
        </h2>
        <p className="m-0 text-sm text-adm-muted">{section.note}</p>
      </div>
      {children}
    </section>
  );
}

export default async function LedgerSettingsPage() {
  await requireAdminPage();
  const [lists, accounts, years] = await Promise.all([getLists(), listStudentAccounts(), listYears()]);

  return (
    <>
      <PageHeader eyebrow="Poslovanje" title="Nastavitve" subtitle="Seznami za tabele, prijave študentov in poslovna leta." />

      <div className="flex flex-col gap-10 xl:grid xl:grid-cols-[200px_minmax(0,1fr)] xl:items-start xl:gap-10">
        <nav aria-label="Deli nastavitev" className="flex gap-1.5 text-sm max-xl:-mx-4 max-xl:overflow-x-auto max-xl:px-4 max-xl:[scrollbar-width:none] xl:sticky xl:top-6 xl:flex-col">
          {SECTIONS.map((section) => (
            <a
              key={section.id}
              href={`#${section.id}`}
              className="shrink-0 whitespace-nowrap rounded-full border border-adm-soft px-3.5 py-1.5 text-adm-muted transition-colors hover:border-adm-ink hover:!text-adm-ink xl:rounded-xl xl:border-transparent xl:px-3 xl:py-2 xl:hover:border-transparent xl:hover:bg-adm-sand"
            >
              {section.title}
              {section.id === "dostopi" && <span className="ml-2 text-xs tabular text-adm-faint">{accounts.length}</span>}
              {section.id === "leta" && <span className="ml-2 text-xs tabular text-adm-faint">{years.length}</span>}
            </a>
          ))}
        </nav>

        <div className="flex min-w-0 flex-col gap-12">
          <Section id="seznami">
            <ListsForm lists={lists} />
          </Section>
          <Section id="dostopi">
            <StudentAccounts accounts={accounts} students={lists.students} />
          </Section>
          <Section id="leta">
            <YearsPanel years={years} />
          </Section>
        </div>
      </div>
    </>
  );
}
