import { notFound, redirect } from "next/navigation";
import { requireAdminPage } from "@/lib/admin-auth";
import { findInvoice, lastIssuedByYear, listSources, prefill, summaries } from "@/lib/invoices/storage";
import { getSlovenianDateString } from "@/lib/slovenian-date";
import { InvoiceList } from "./list";
import { InvoiceEditor } from "./editor";

export default async function InvoicesPage({
  searchParams,
}: {
  searchParams: Promise<{ id?: string; vir?: string; gotovina?: string }>;
}) {
  await requireAdminPage();
  const { id, vir, gotovina } = await searchParams;
  const today = getSlovenianDateString();
  if (id) {
    if (!/^\d{1,9}$/.test(id)) notFound();
    const saved = await findInvoice(Number(id));
    if (!saved) {
      const closed = (await summaries()).cash.find((row) => row.id === Number(id));
      if (closed) redirect("/admin/racuni?gotovina=" + closed.date.slice(0, 4));
      notFound();
    }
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
  const [{ invoices: rows, cash }, sources] = await Promise.all([summaries(), listSources()]);
  if (vir) {
    const closed = cash.find((row) => row.source === vir);
    if (closed) redirect("/admin/racuni?gotovina=" + closed.date.slice(0, 4));
    const existing = rows.find((row) => row.source === vir);
    if (existing) redirect("/admin/racuni?id=" + existing.id);
    const source = sources.find((row) => row.key === vir);
    if (!source) notFound();
    const [initial, lastIssued] = await Promise.all([prefill(source, today), lastIssuedByYear()]);
    return <InvoiceEditor key={vir} initial={initial} source={source} lastIssued={lastIssued} />;
  }
  return (
    <InvoiceList
      rows={rows}
      cash={cash}
      sources={sources}
      today={today}
      cashYear={gotovina && /^\d{4}$/.test(gotovina) ? gotovina : undefined}
    />
  );
}
