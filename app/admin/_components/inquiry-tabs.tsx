import Link from "next/link";
import { cn } from "@/lib/utils";
import { INQUIRY_VIEWS, viewHref, type InquiryView, type InquiryViewSlug } from "./inquiry-views";

type Props = { active: InquiryView; counts: Record<InquiryViewSlug, number> };

// The dot says how urgent the stage is: berry = act now, champagne = half done, grey = waiting on the client, green = done.
const stageDot: Partial<Record<InquiryViewSlug, string>> = {
  "brez-ponudbe": "bg-adm-accent",
  "ni-poslana": "bg-adm-champagne",
  "caka-odgovor": "bg-adm-faint",
  "v-pripravi": "bg-adm-champagne",
  pripravljeno: "bg-adm-ok-fg",
};

const phaseOf = (slug: InquiryViewSlug) => (slug === "v-pripravi" || slug === "pripravljeno" ? "Dogodek" : "Ponudba");

/**
 * The way from a first message to a ready event as five stages with counts, so the page says at a glance
 * where the work is. Under it the plain lists (everything active, confirmed, declined, backgrounds).
 */
export function InquiryTabs({ active, counts }: Props) {
  const stages = INQUIRY_VIEWS.filter((view) => view.stage);
  const lists = INQUIRY_VIEWS.filter((view) => !view.stage);

  return (
    <nav aria-label="Prikaz povpraševanj" className="flex flex-col gap-3">
      <div className="max-sm:-mx-4 max-sm:overflow-x-auto max-sm:px-4 max-sm:[scrollbar-width:none]">
        <ol className="m-0 grid list-none grid-cols-[repeat(5,minmax(128px,1fr))] overflow-hidden rounded-[20px] border border-adm-line bg-adm-card p-0">
          {stages.map((view, index) => {
            const current = view.slug === active.slug;
            const count = counts[view.slug];
            const newPhase = index === 0 || phaseOf(stages[index - 1].slug) !== phaseOf(view.slug);
            return (
              <li key={view.slug} className={cn("min-w-0", index > 0 && (newPhase ? "border-l-2 border-adm-line" : "border-l border-adm-rule"))}>
                <Link
                  href={viewHref(view)}
                  aria-current={current ? "page" : undefined}
                  className={cn(
                    "flex h-full flex-col gap-1.5 px-4 py-3.5 transition-colors",
                    current ? "bg-adm-ink !text-adm-bg" : "hover:bg-adm-hover",
                  )}
                >
                  <span className={cn("flex items-center gap-1.5 text-[11px] uppercase tracking-[0.08em]", current ? "text-adm-soft" : "text-adm-faint")}>
                    <span className={cn("size-1.5 rounded-full", stageDot[view.slug])} aria-hidden />
                    {phaseOf(view.slug)}
                  </span>
                  <span className={cn("font-display text-[30px] leading-none tabular", !current && count === 0 && "text-adm-faint")}>{count}</span>
                  <span className={cn("text-sm leading-tight", current ? "text-adm-bg" : "text-adm-muted")}>{view.label}</span>
                </Link>
              </li>
            );
          })}
        </ol>
      </div>

      <div className="flex gap-1.5 text-sm max-sm:-mx-4 max-sm:overflow-x-auto max-sm:px-4 max-sm:[scrollbar-width:none] sm:flex-wrap">
        {lists.map((view) => {
          const current = view.slug === active.slug;
          return (
            <Link
              key={view.slug}
              href={viewHref(view)}
              aria-current={current ? "page" : undefined}
              className={cn(
                "flex shrink-0 items-center gap-2 rounded-full border px-3.5 py-1.5 transition-colors",
                current ? "border-adm-ink bg-adm-ink !text-adm-bg" : "border-adm-soft text-adm-muted hover:border-adm-ink hover:!text-adm-ink",
              )}
            >
              {view.label}
              <span className={cn("tabular text-xs", current ? "text-adm-soft" : "text-adm-faint")}>{counts[view.slug]}</span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
