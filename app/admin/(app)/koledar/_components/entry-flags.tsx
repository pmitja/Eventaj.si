import { Clock, UserX } from "lucide-react";
import { cn } from "@/lib/utils";
import { missingCrew, missingTime, type Entry } from "./calendar-entries";

const badge = "grid size-4 shrink-0 place-items-center rounded-full text-white shadow-[0_2px_6px_rgba(0,0,0,.25)] ring-2 ring-adm-bg";

export function CrewMark({ className }: { className?: string }) {
  return <span className={cn(badge, "bg-red-500 text-[10px] font-bold leading-none", className)}>!</span>;
}

export function TimeMark({ className }: { className?: string }) {
  return (
    <span className={cn(badge, "bg-amber-500", className)}>
      <Clock className="size-2.5" strokeWidth={3} />
    </span>
  );
}

export function AbsentMark({ className }: { className?: string }) {
  return (
    <span className={cn(badge, "bg-[#6E3A5A]", className)}>
      <UserX className="size-2.5" strokeWidth={3} />
    </span>
  );
}

// Notification-style badges pinned to the top-left corner of the parent (which must be `relative`):
// red "!" when nobody is set to work the event, amber clock when an upcoming event has no start time,
// plum when someone set to work it has an absence entered that day (absent = their names).
// The same three warnings as words, for lists where a corner badge would float away from its row.
export function EntryFlagChips({ entry, today, absent = [] }: { entry: Entry; today: string; absent?: string[] }) {
  const crew = missingCrew(entry);
  const time = missingTime(entry, today);
  if (!crew && !time && absent.length === 0) return null;
  const chip = "inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-medium";
  return (
    <span className="flex flex-wrap gap-1.5 pt-0.5">
      {crew && <span className={cn(chip, "bg-red-50 text-red-700")}>Izvedba ni določena</span>}
      {absent.length > 0 && (
        <span className={cn(chip, "bg-adm-sand text-[#6E3A5A]")}>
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

export function EntryFlags({ entry, today, absent = [], className }: { entry: Entry; today: string; absent?: string[]; className?: string }) {
  const crew = missingCrew(entry);
  const time = missingTime(entry, today);
  if (!crew && !time && absent.length === 0) return null;
  return (
    <span className={cn("pointer-events-none absolute -left-1.5 -top-1.5 z-10 flex gap-0.5", className)}>
      {crew && (
        <span title="Izvedba ni določena" className="relative grid">
          <span className="absolute inset-0 animate-ping rounded-full bg-red-500/60 motion-reduce:hidden" aria-hidden />
          <CrewMark className="relative" />
          <span className="sr-only">Izvedba ni določena</span>
        </span>
      )}
      {absent.length > 0 && (
        <span title={`Vpisana odsotnost: ${absent.join(", ")}`}>
          <AbsentMark />
          <span className="sr-only">Vpisana odsotnost: {absent.join(", ")}</span>
        </span>
      )}
      {time && (
        <span title="Začetna ura ni vpisana">
          <TimeMark />
          <span className="sr-only">Začetna ura ni vpisana</span>
        </span>
      )}
    </span>
  );
}
