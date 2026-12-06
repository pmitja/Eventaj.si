import { notFound } from "next/navigation";
import type { ReactNode } from "react";
import { listYears } from "@/lib/db/ledger";

// Adding a new year moved to Nastavitve (YearsPanel).
export default async function LedgerYearLayout({ children, params }: { children: ReactNode; params: Promise<{ year: string }> }) {
  const year = Number((await params).year);
  const years = await listYears();
  if (!years.includes(year)) notFound();

  return <>{children}</>;
}
