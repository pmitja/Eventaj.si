"use client";

import { motion } from "framer-motion";
import { MousePointerClick } from "lucide-react";
import type { InquiryWithOffers } from "@/lib/db/inquiries";
import { formatEur } from "@/lib/offers/pricing";
import { formatSlovenianDate } from "@/lib/slovenian-date";
import { cn } from "@/lib/utils";
import { InquiryDetails, toneClass, typeLabels } from "./inquiry-card";
import type { CrewLists } from "./inquiry-crew";
import type { DayInfo } from "./inquiry-day-info";
import { nextSteps, rowPrice } from "./inquiry-next-step";
import { ease } from "./motion";

type Props = { inquiry: InquiryWithOffers | null; dayInfo?: DayInfo; onGenerate: () => void; crewLists: CrewLists };

/** The selected inquiry beside the list on wide screens; it stays in view while the list scrolls. */
export function InquiryPanel({ inquiry, dayInfo, onGenerate, crewLists }: Props) {
  return (
    <aside
      aria-label="Izbrano povpraševanje"
      className="sticky top-6 max-h-[calc(100vh-3rem)] overflow-y-auto overscroll-contain rounded-[24px] border border-adm-line bg-adm-card [scrollbar-width:thin]"
    >
      {inquiry ? (
        <motion.div
          key={inquiry.id}
          id={`povprasevanje-${inquiry.id}-panel`}
          initial={{ opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.2, ease }}
          className="flex flex-col gap-[18px] px-6 pb-7 pt-6"
        >
          <PanelHeader inquiry={inquiry} />
          <InquiryDetails inquiry={inquiry} onGenerate={onGenerate} crewLists={crewLists} dayInfo={dayInfo} variant="panel" />
        </motion.div>
      ) : (
        <div className="flex flex-col items-center gap-3 px-6 py-20 text-center text-sm text-adm-muted">
          <MousePointerClick className="size-6 text-adm-faint" />
          Izberi povpraševanje na seznamu.
        </div>
      )}
    </aside>
  );
}

function PanelHeader({ inquiry }: { inquiry: InquiryWithOffers }) {
  const data = inquiry.formData;
  const steps = nextSteps(inquiry);
  const price = rowPrice(inquiry);
  const hours = data.type === "equipment" || !/^\d+$/.test(data.hours) ? data.hours : `${data.hours} h`;
  const summary = [typeLabels[data.type] ?? data.type, data.location, hours].filter(Boolean).join(" · ");

  return (
    <header className="flex flex-col gap-3 border-b border-adm-rule pb-5">
      <div className="flex items-start justify-between gap-4">
        <div className="flex min-w-0 flex-col gap-1">
          <span className="text-sm text-adm-muted first-letter:uppercase">{data.date ? formatSlovenianDate(data.date) : "Brez datuma"}</span>
          <h2 className="m-0 font-display text-[26px] font-normal leading-tight [overflow-wrap:anywhere]">{data.name}</h2>
          <span className="text-sm text-adm-muted">{summary}</span>
        </div>
        {price && (
          <div className="flex shrink-0 flex-col items-end leading-tight">
            <span className="font-display text-[22px] tabular">{formatEur(price.value)}</span>
            <span className="text-[11px] text-adm-faint">{price.estimate ? "okvirno" : "ponudba"}</span>
          </div>
        )}
      </div>
      {steps.length > 0 && (
        <div className="flex flex-wrap gap-1.5">
          {steps.map((step) => (
            <span key={step.label} className={cn("whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-medium", toneClass[step.tone])}>
              {step.label}
            </span>
          ))}
        </div>
      )}
    </header>
  );
}
