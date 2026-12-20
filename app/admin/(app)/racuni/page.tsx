import { notFound, redirect } from "next/navigation";
import { requireAdminPage } from "@/lib/admin-auth";
import { findInvoice, lastIssuedByYear, listSources, prefill, summaries } from "@/lib/invoices/storage";
import { getSlovenianDateString } from "@/lib/slovenian-date";
import { InvoiceList } from "./list";
import { InvoiceEditor } from "./editor";

export default async function InvoicesPage({ searchParams }: { searchParams: Promise<{ id?: string; vir?: string }> }) {
  await requireAdminPage();
  const { id, vir } = await searchParams;
  const today = getSlovenianDateString();
  if (id) {
    if (!/^\d{1,9}$/.test(id)) notFound();
    const saved = await findInvoice(Number(id));
    if (!saved) notFound();
    const source = saved.source ? (await listSources()).find((row) => row.key === saved.source) : undefined;
    return (
      <InvoiceEditor
        key={saved.id + "-" + saved.revision}
        saved={saved}
        initial={saved}
        source={source}
        lastIssued={saved.state === "draft" ? await lastIssuedByYear() : {}}
      />
    );
  }
  if (vir === "novo") return <InvoiceEditor key="novo" today={today} lastIssued={await lastIssuedByYear()} />;
  const [rows, sources] = await Promise.all([summaries(), listSources()]);
  if (vir) {
    const existing = rows.find((row) => row.source === vir);
    if (existing) redirect("/admin/racuni?id=" + existing.id);
    const source = sources.find((row) => row.key === vir);
    if (!source) notFound();
    const [initial, lastIssued] = await Promise.all([prefill(source, today), lastIssuedByYear()]);
    return <InvoiceEditor key={vir} initial={initial} source={source} lastIssued={lastIssued} />;
  }
  return <InvoiceList rows={rows} sources={sources} today={today} />;
}
