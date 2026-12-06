"use client";

import { ChevronsDownUp, ChevronsUpDown, Inbox, Search, X } from "lucide-react";
import { useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import type { InquiryWithOffers } from "@/lib/db/inquiries";
import { plural } from "./charts";
import { groupByBackground, groupByEventDate, matchesQuery } from "./inquiry-groups";
import type { CrewLists } from "./inquiry-crew";
import type { DayInfo } from "./inquiry-day-info";
import { InquiryMonthGroup } from "./inquiry-month-group";
import { Reveal, Stagger } from "./motion";
import { OfferDialog } from "./offer-dialog";
import { InquiryPanel } from "./inquiry-panel";

// Rows are short now, so a page holds more months.
const PAGE = 6;

// From this width the details open in a panel beside the list instead of under the row.
const WIDE = "(min-width: 1280px)";
function subscribeWide(onChange: () => void) {
  const query = window.matchMedia(WIDE);
  query.addEventListener("change", onChange);
  return () => query.removeEventListener("change", onChange);
}
const useWide = () =>
  useSyncExternalStore(
    subscribeWide,
    () => window.matchMedia(WIDE).matches,
    () => false,
  );

// Arrow keys belong to these while they have focus.
const OWNS_ARROWS = "input, textarea, select, [contenteditable=true], [role=dialog], [role=listbox], [role=menu], [role=radiogroup], [role=slider]";

type Props = {
  inquiries: InquiryWithOffers[];
  empty: string;
  viewLabel: string;
  crewLists: CrewLists;
  byBackground?: boolean;
  dayInfo?: Record<number, DayInfo>;
};

export function InquiryList({ inquiries, empty, viewLabel, crewLists, byBackground = false, dayInfo = {} }: Props) {
  const wide = useWide();
  // Wide screens: the inquiry shown in the panel. Null = the first one in the list.
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [active, setActive] = useState<InquiryWithOffers | null>(null);
  const [query, setQuery] = useState("");
  const [shown, setShown] = useState(PAGE);
  // Only groups the admin toggled are stored; the rest use their default (past/undated start closed).
  const [toggled, setToggled] = useState<Record<string, boolean>>({});
  // Inquiries start as one-line rows; these are the ones opened to their full card.
  const [expanded, setExpanded] = useState<Set<number>>(() => new Set());
  const toggleInquiry = (id: number) =>
    setExpanded((current) => {
      const next = new Set(current);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });

  const searching = query.trim().length > 0;
  const groups = useMemo(() => {
    const found = searching ? inquiries.filter((inquiry) => matchesQuery(inquiry, query)) : inquiries;
    return byBackground ? groupByBackground(found) : groupByEventDate(found);
  }, [inquiries, query, searching, byBackground]);
  const visible = searching ? groups : groups.slice(0, shown);
  const hidden = groups.slice(shown);
  const isOpen = (key: string, muted?: boolean) => (searching ? true : (toggled[key] ?? !muted));
  const visibleIds = visible.filter((group) => isOpen(group.key, group.muted)).flatMap((group) => group.inquiries.map((inquiry) => inquiry.id));
  const allExpanded = visibleIds.length > 0 && visibleIds.every((id) => expanded.has(id));
  const foundIds = groups.flatMap((group) => group.inquiries.map((inquiry) => inquiry.id));
  const selected = !wide ? null : selectedId !== null && foundIds.includes(selectedId) ? selectedId : (visibleIds[0] ?? null);
  const selectedInquiry = selected === null ? null : (inquiries.find((inquiry) => inquiry.id === selected) ?? null);

  // Links from the calendar (and from a clash in the date check) point at a card that may sit in a
  // closed or not yet loaded month: open it there, select it, and bring it into view.
  const groupsRef = useRef(groups);
  useEffect(() => {
    groupsRef.current = groups;
  }, [groups]);
  useEffect(() => {
    let timer = 0;
    function openFromHash() {
      const id = Number(window.location.hash.match(/^#povprasevanje-(\d+)$/)?.[1]);
      if (!id) return;
      const current = groupsRef.current;
      const index = current.findIndex((group) => group.inquiries.some((inquiry) => inquiry.id === id));
      if (index < 0) return;
      setShown((count) => Math.max(count, index + 1));
      setToggled((open) => ({ ...open, [current[index].key]: true }));
      setExpanded((open) => new Set(open).add(id));
      setSelectedId(id);
      window.clearTimeout(timer);
      timer = window.setTimeout(() => document.getElementById(`povprasevanje-${id}`)?.scrollIntoView({ behavior: "smooth", block: "start" }), 150);
    }
    openFromHash();
    window.addEventListener("hashchange", openFromHash);
    return () => {
      window.removeEventListener("hashchange", openFromHash);
      window.clearTimeout(timer);
    };
  }, []);

  // ↑ / ↓ walk the list while the panel is open, unless a field or a dialog has the keyboard.
  const order = visibleIds.join(",");
  useEffect(() => {
    if (!wide) return;
    function onKey(event: KeyboardEvent) {
      if (event.key !== "ArrowDown" && event.key !== "ArrowUp") return;
      if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
      if ((event.target as HTMLElement | null)?.closest?.(OWNS_ARROWS) || document.querySelector("[role=dialog]")) return;
      const ids = order ? order.split(",").map(Number) : [];
      if (ids.length === 0) return;
      const at = selected === null ? -1 : ids.indexOf(selected);
      const next = ids[Math.min(ids.length - 1, Math.max(0, at + (event.key === "ArrowDown" ? 1 : -1)))];
      event.preventDefault();
      setSelectedId(next);
      const row = document.querySelector<HTMLElement>(`[data-inquiry-row="${next}"]`);
      if (document.activeElement?.hasAttribute("data-inquiry-row")) row?.focus({ preventScroll: true });
      row?.scrollIntoView({ block: "nearest" });
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [wide, order, selected]);

  if (inquiries.length === 0) {
    return (
      <Reveal className="flex flex-col items-center gap-3 rounded-2xl border border-dashed border-adm-soft px-6 py-16 text-center text-adm-muted">
        <Inbox className="size-8" />
        {empty}
      </Reveal>
    );
  }

  return (
    <div className="flex flex-col gap-5 xl:grid xl:grid-cols-[minmax(0,1fr)_minmax(400px,480px)] 2xl:grid-cols-[minmax(0,1fr)_minmax(440px,540px)] xl:items-start xl:gap-6">
      <div className="flex min-w-0 flex-col gap-5">
        <div className="flex items-center gap-2">
          <label className="flex min-w-0 flex-1 items-center gap-2.5 rounded-full border border-adm-soft bg-adm-card px-4 py-2.5 text-sm transition-colors focus-within:border-adm-ink">
            <Search className="size-4 shrink-0 text-adm-muted" />
            <input
              type="search"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder={`Išči med »${viewLabel}« – ime, e-pošta, telefon, lokacija, datum ...`}
              aria-label="Išči povpraševanja"
              className="min-w-0 flex-1 bg-transparent outline-none placeholder:text-adm-faint [&::-webkit-search-cancel-button]:hidden"
            />
            {searching && (
              <>
                <span className="shrink-0 tabular text-adm-muted">
                  {plural(
                    groups.reduce((sum, group) => sum + group.inquiries.length, 0),
                    "zadetek",
                    "zadetka",
                    "zadetki",
                    "zadetkov",
                  )}
                </span>
                <button type="button" onClick={() => setQuery("")} aria-label="Počisti iskanje" className="text-adm-muted hover:text-adm-ink">
                  <X className="size-4" />
                </button>
              </>
            )}
          </label>
          {wide && visibleIds.length > 1 && (
            <span className="hidden shrink-0 items-center gap-1 text-xs text-adm-faint xl:flex" aria-hidden>
              <kbd className="rounded border border-adm-soft px-1.5 font-sans">↑</kbd>
              <kbd className="rounded border border-adm-soft px-1.5 font-sans">↓</kbd>
              premik
            </span>
          )}
          {!wide && visibleIds.length > 0 && (
            <button
              type="button"
              onClick={() => setExpanded(allExpanded ? new Set() : new Set(visibleIds))}
              aria-label={allExpanded ? "Skrči vse" : "Razširi vse"}
              className="flex shrink-0 items-center gap-1.5 rounded-full border border-adm-soft px-4 py-2.5 text-sm text-adm-muted transition-colors hover:border-adm-ink hover:text-adm-ink"
            >
              {allExpanded ? <ChevronsDownUp className="size-4" /> : <ChevronsUpDown className="size-4" />}
              <span className="hidden sm:inline">{allExpanded ? "Skrči vse" : "Razširi vse"}</span>
            </button>
          )}
        </div>

        {groups.length === 0 ? (
          <p className="m-0 rounded-2xl border border-dashed border-adm-soft px-6 py-10 text-center text-adm-muted">
            Ni zadetkov za »{query.trim()}« med »{viewLabel}«.
          </p>
        ) : (
          <Stagger className="flex flex-col gap-4">
            {visible.map((group) => (
              <InquiryMonthGroup
                key={group.key}
                group={group}
                open={isOpen(group.key, group.muted)}
                onOpenChange={(open) => setToggled((current) => ({ ...current, [group.key]: open }))}
                onGenerate={setActive}
                crewLists={crewLists}
                mode={wide ? "select" : "expand"}
                isExpanded={(id) => (wide ? id === selected : expanded.has(id))}
                onToggleInquiry={wide ? setSelectedId : toggleInquiry}
                dayInfo={dayInfo}
              />
            ))}
          </Stagger>
        )}

        {!searching && hidden.length > 0 && (
          <button
            type="button"
            onClick={() => setShown((current) => current + PAGE)}
            className="self-center rounded-full border border-adm-ink px-5 py-2.5 text-sm transition-colors hover:bg-adm-ink hover:text-adm-bg"
          >
            Prikaži več · še{" "}
            {plural(
              hidden.reduce((sum, group) => sum + group.inquiries.length, 0),
              "povpraševanje",
              "povpraševanji",
              "povpraševanja",
              "povpraševanj",
            )}
          </button>
        )}
      </div>

      {wide && (
        <InquiryPanel
          inquiry={selectedInquiry}
          dayInfo={selected === null ? undefined : dayInfo[selected]}
          onGenerate={() => selectedInquiry && setActive(selectedInquiry)}
          crewLists={crewLists}
        />
      )}

      {active && <OfferDialog key={active.id} inquiry={active} onClose={() => setActive(null)} />}
    </div>
  );
}
