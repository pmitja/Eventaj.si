import Link from "next/link";
import { Panel } from "@/app/admin/_components/panel";
import { AddYearForm } from "./add-year-form";

// Opening a new business year is a once-a-year job, so it lives in Nastavitve rather than under every ledger tab.
export function YearsPanel({ years }: { years: number[] }) {
  const next = years.length ? years[years.length - 1] + 1 : new Date().getFullYear();

  return (
    <Panel title="Poslovna leta" note="Novo leto prevzame artikle z zalogo (trenutna zaloga postane začetna) in denar v fondu kot začetno stanje.">
      {years.length > 0 && (
        <div className="flex flex-wrap gap-1.5">
          {years.map((year) => (
            <Link
              key={year}
              href={`/admin/poslovanje/${year}`}
              className="rounded-full border border-adm-soft px-3.5 py-1.5 text-sm tabular transition-colors hover:border-adm-ink"
            >
              {year}
            </Link>
          ))}
        </div>
      )}
      <AddYearForm suggested={next} />
    </Panel>
  );
}
