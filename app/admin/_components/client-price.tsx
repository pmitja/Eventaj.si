import { clientPrice, feedbackText, formatEur, type StudentFeedback } from "@/lib/ledger/compute";

type Payment = { offerPrice?: number | null; transfer: number | null; cash: number | null; paid: boolean };

export function ClientPrice({ row, reports = [], compact }: { row: Payment; reports?: StudentFeedback[]; compact?: boolean }) {
  const recorded = clientPrice(row);
  const price = recorded ?? row.offerPrice ?? null;
  const extended = reports.some((r) => (r.extensionHours ?? 0) > 0);
  return (
    <span className={compact ? "block text-sm text-adm-ink" : "mt-3 block rounded-xl bg-adm-hi px-4 py-3 text-sm text-adm-ink"}>
      <span className="flex flex-wrap items-baseline gap-x-2">
        <strong className={compact ? "tabular" : "tabular text-xl"}>
          {price === null ? "Cena ni vpisana" : formatEur(price)}
        </strong>
        {price !== null && (recorded === null ? "Po ponudbi" : row.paid ? "Plačano" : "Za plačilo")}
      </span>
      {extended && (recorded === null || !row.paid) && <span className="block font-medium">Preveri ceno zaradi podaljšanja</span>}
      {!compact && reports.map((r, i) => <span className="mt-1 block" key={i}>{feedbackText(r)}</span>)}
    </span>
  );
}
