import { addYear } from "../actions";

export function AddYearForm({ suggested }: { suggested: number }) {
  return (
    <form action={addYear} className="flex items-center gap-2 text-sm">
      <input
        name="year"
        type="number"
        defaultValue={suggested}
        min={2000}
        max={2100}
        aria-label="Leto"
        className="h-10 w-24 rounded-full border border-adm-soft bg-adm-card px-3.5 tabular outline-none transition-colors hover:border-adm-faint focus:border-adm-ink"
      />
      <button type="submit" className="h-10 rounded-full bg-adm-ink px-4 text-adm-bg transition-colors hover:bg-adm-night-3">
        Odpri novo leto
      </button>
    </form>
  );
}
