import { Minus, Plus } from "lucide-react";
import { vintageExtraHourPrice, vintagePackages } from "@/content/eventaj/vintage";

export function VintageHours({ hours, onChange }: { hours: string; onChange: (hours: string) => void }) {
  const count = Number(hours);
  const included = Number(vintagePackages[1].hours);
  const button = "grid size-11 place-items-center rounded-full border border-current transition hover:bg-black/5 disabled:opacity-30";
  return (
    <div className="mt-4 flex flex-wrap items-center justify-between gap-2 text-sm">
      <span>Dodatne ure (+{vintageExtraHourPrice} €/uro)</span>
      <div className="flex items-center gap-2">
        <button type="button" className={button} aria-label="Odstrani dodatno uro" disabled={count <= included}
          onClick={() => onChange(String(count - 1))}><Minus size={16} aria-hidden /></button>
        <span aria-live="polite" className="min-w-6 text-center font-semibold tabular-nums">{count - included}</span>
        <button type="button" className={button} aria-label="Dodaj dodatno uro" disabled={count >= 24}
          onClick={() => onChange(String(count + 1))}><Plus size={16} aria-hidden /></button>
      </div>
    </div>
  );
}
