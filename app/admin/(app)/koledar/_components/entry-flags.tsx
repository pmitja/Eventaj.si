import { Clock, UserX } from "lucide-react";
import { cn } from "@/lib/utils";
import { missingCrew, missingTime, type Entry } from "./calendar-entries";

// What is still missing for an entry, as short reasons: nobody set to work it, no start time on an
// upcoming event, or someone set to work it has an absence entered that day (absent = their names).
export function entryWarnings(entry: Entry, today: string, absent: string[] = []) {
  return [
    missingCrew(entry) ? "Izvedba ni določena" : null,
    absent.length ? `Odsoten: ${absent.join(", ")}` : null,
    missingTime(entry, today) ? "Začetna ura ni vpisana" : null,
  ].filter((reason): reason is string => reason !== null);
}

/** The one mark a calendar chip gets when anything is missing; the day panel and lists say what. */
export function WarnMark({ className }: { className?: string }) {
  return (
    <span
      className={cn(
        "grid size-4 shrink-0 place-items-center rounded-full bg-adm-accent text-[10px] font-bold leading-none text-white ring-2 ring-adm-card",
        className,
      )}
      aria-hidden
    >
      !
    </span>
  );
}

// The same warnings as words, for lists and the day panel where a mark alone would not say enough.
export function EntryFlagChips({ entry, today, absent = [] }: { entry: Entry; today: string; absent?: string[] }) {
  const crew = missingCrew(entry);
  const time = missingTime(entry, today);
  if (!crew && !time && absent.length === 0) return null;
  const chip = "inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-medium";
  return (
    <span className="flex flex-wrap gap-1.5 pt-0.5">
      {crew && <span className={cn(chip, "bg-adm-no text-adm-no-fg")}>Izvedba ni določena</span>}
      {absent.length > 0 && (
        <span className={cn(chip, "bg-adm-no text-adm-no-fg")}>
          <UserX className="size-3" aria-hidden /> Odsoten: {absent.join(", ")}
        </span>
      )}
      {time && (
        <span className={cn(chip, "bg-adm-warn text-adm-warn-fg")}>
          <Clock className="size-3" aria-hidden /> Začetna ura ni vpisana
        </span>
      )}
    </span>
  );
}
