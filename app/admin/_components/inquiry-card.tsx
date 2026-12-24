"use client";

import { AnimatePresence, motion } from "framer-motion";
import { Check, ChevronDown, ChevronRight, FileText, Send, Sparkles, StickyNote, Trash2 } from "lucide-react";
import { useTransition } from "react";
import Link from "next/link";
import { toast } from "sonner";
import { markOfferSent, removeInquiry } from "../(app)/actions";
import { albumColorLabels, albumSizeLabels } from "@/content/eventaj/album-pricing";
import type { InquiryWithOffers, OfferSummary } from "@/lib/db/inquiries";
import { formatEur } from "@/lib/offers/pricing";
import { offerServiceLabel, serviceForInquiry, services, type EventService } from "@/lib/offers/services";
import { formatSlovenianDate } from "@/lib/slovenian-date";
import { cn } from "@/lib/utils";
import { EventDetailsPanel } from "./event-details-panel";
import { formatReceived } from "./format-received";
import { InquiryCrewControl, type CrewLists } from "./inquiry-crew";
import type { DayInfo } from "./inquiry-day-info";
import { DateCheck, nextAction, NextAction, sectionId } from "./inquiry-next-action";
import { nextSteps, rowPrice, shortDate, type StepTone } from "./inquiry-next-step";
import { InquiryNote } from "./inquiry-note";
import { InquiryStatusControl } from "./inquiry-status";
import { ease, StaggerItem } from "./motion";

export const typeLabels: Record<string, string> = {
  vintage: "Vintage Photo Booth",
  retroPhoto: "Retro fotoaparati",
  retroVideo: "Retro video kamera",
  basic: "Photo Booth",
  "360": "360° Booth",
  both: "Photo Booth + 360° Booth",
  equipment: "Oprema za dogodke",
};

export const toneClass: Record<StepTone, string> = {
  todo: "bg-adm-no text-adm-no-fg",
  warn: "bg-adm-warn text-adm-warn-fg",
  wait: "bg-adm-side text-adm-sub",
  ok: "bg-adm-ok text-adm-ok-fg",
};

/** Names the booth when an offer is for another one than the client picked in the form. */
function OfferRow({ offer, otherService }: { offer: OfferSummary; otherService: string | null }) {
  const [pending, startTransition] = useTransition();

  function toggleSent() {
    const sent = !offer.sentAt;
    if (!sent && !window.confirm(`Odstranim oznako »poslano« pri ponudbi ${offer.number}?`)) return;
    startTransition(async () => {
      const result = await markOfferSent(offer.id, sent);
      if (!result.ok) toast.error(result.error);
      else toast.success(sent ? `Ponudba ${offer.number} je označena kot poslana` : `Oznaka »poslano« je odstranjena`);
    });
  }

  return (
    <li className="flex flex-wrap items-center gap-2.5">
      <a
        href={`/api/admin/offers/${offer.id}/pdf`}
        target="_blank"
        rel="noreferrer"
        className="flex items-center gap-1.5 rounded-full border border-adm-ink px-3 py-1 tabular transition-colors hover:bg-adm-ink hover:!text-adm-bg"
      >
        <FileText className="size-3.5" />
        {offer.number}
        {otherService && ` · ${otherService}`} · {formatEur(offer.total)}
      </a>
      {offer.sentAt ? (
        <button
          type="button"
          onClick={toggleSent}
          disabled={pending}
          title="Klikni za odstranitev oznake"
          className="flex items-center gap-1.5 rounded-full bg-adm-side px-3 py-1 tabular text-adm-ink transition-opacity hover:opacity-70 disabled:opacity-50"
        >
          <Check className="size-3.5 text-adm-accent" />
          Poslano {formatReceived(offer.sentAt)}
        </button>
      ) : (
        <button
          type="button"
          onClick={toggleSent}
          disabled={pending}
          className="flex items-center gap-1.5 rounded-full border border-dashed border-adm-soft px-3 py-1 text-adm-muted transition-colors hover:border-adm-ink hover:text-adm-ink disabled:opacity-50"
        >
          <Send className="size-3.5" />
          Označi kot poslano
        </button>
      )}
    </li>
  );
}

type Props = {
  inquiry: InquiryWithOffers;
  // "expand" opens the details under the row (phones, tablets); "select" shows them in the side panel (wide screens).
  mode?: "expand" | "select";
  open: boolean;
  onToggle: () => void;
  onGenerate: () => void;
  crewLists: CrewLists;
  dayInfo?: DayInfo;
};

/**
 * One inquiry as a row that reads like a to-do item: when, who, what, the next step and the amount.
 * Clicking it opens everything else (details, message, offers, status, note, crew, event form).
 */
export function InquiryCard({ inquiry, mode = "expand", open, onToggle, onGenerate, crewLists, dayInfo }: Props) {
  const select = mode === "select";
  const data = inquiry.formData;
  const date = shortDate(data.date);
  const steps = nextSteps(inquiry);
  const price = rowPrice(inquiry);
  const hours = data.type === "equipment" || !/^\d+$/.test(data.hours) ? data.hours : `${data.hours} h`;
  const summary = [typeLabels[data.type] ?? data.type, data.location, hours].filter(Boolean).join(" · ");
  const bodyId = `povprasevanje-${inquiry.id}-podrobnosti`;

  return (
    <StaggerItem
      id={`povprasevanje-${inquiry.id}`}
      className={cn(
        "scroll-mt-6 overflow-hidden rounded-[20px] border bg-adm-card transition-[border-color,box-shadow] duration-200",
        select && open
          ? "border-adm-accent bg-adm-hi shadow-[0_10px_26px_rgba(28,13,23,.07)]"
          : open
            ? "border-adm-soft shadow-[0_14px_34px_rgba(28,13,23,.08)]"
            : "border-adm-line hover:border-adm-soft",
      )}
    >
      <button
        type="button"
        onClick={onToggle}
        aria-expanded={select ? undefined : open}
        aria-controls={select ? undefined : bodyId}
        aria-current={select && open ? "true" : undefined}
        data-inquiry-row={inquiry.id}
        className={cn(
          "grid w-full scroll-my-4 items-center gap-x-4 gap-y-2 px-4 py-3.5 text-left transition-colors hover:bg-adm-hover sm:px-5",
          // Beside the panel the row is narrow: the steps go under the name instead of their own column.
          select ? "grid-cols-[60px_minmax(0,1fr)_auto_auto]" : "grid-cols-[52px_minmax(0,1fr)_auto] sm:grid-cols-[60px_minmax(0,1fr)_auto_auto_auto]",
        )}
      >
        <span className={cn("row-span-2 flex flex-col items-center leading-none", !select && "sm:row-span-1", date?.past && "text-adm-faint")}>
          <span className="font-display text-[26px]">{date ? date.day : "—"}</span>
          <span className="mt-1 text-[11px] text-adm-muted">{date ? date.label : "brez datuma"}</span>
        </span>

        <span className="flex min-w-0 flex-col gap-0.5">
          <span className="truncate text-[17px] font-semibold">{data.name}</span>
          <span className="truncate text-sm text-adm-muted">{summary}</span>
          {inquiry.note && (
            <span className="flex min-w-0 items-center gap-1.5 text-[13px] text-adm-sub">
              <StickyNote className="size-3.5 shrink-0 text-adm-accent" aria-hidden />
              <span className="truncate">{inquiry.note}</span>
            </span>
          )}
        </span>

        {select ? (
          <span
            className={cn("col-start-4 row-span-2 row-start-1 -mr-2 grid size-9 place-items-center self-center", open ? "text-adm-accent" : "text-adm-faint")}
            aria-hidden
          >
            <ChevronRight className="size-5" />
          </span>
        ) : (
          <motion.span
            animate={{ rotate: open ? 180 : 0 }}
            transition={{ duration: 0.2 }}
            className="row-span-2 grid size-9 place-items-center self-center rounded-full text-adm-muted sm:order-last sm:row-span-1"
            aria-hidden
          >
            <ChevronDown className="size-5" />
          </motion.span>
        )}

        {steps.length > 0 && (
          <span className={cn("col-start-2 flex flex-wrap gap-1.5", select ? "row-start-2" : "sm:col-start-auto sm:justify-end")}>
            {steps.map((step) => (
              <span key={step.label} className={cn("whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-medium", toneClass[step.tone])}>
                {step.label}
              </span>
            ))}
          </span>
        )}

        {price && (
          <span className={cn("hidden min-w-[92px] flex-col items-end leading-tight sm:flex", select && "col-start-3 row-span-2 row-start-1")}>
            <span className="font-display text-lg tabular">{formatEur(price.value)}</span>
            <span className="text-[11px] text-adm-faint">{price.estimate ? "okvirno" : "ponudba"}</span>
          </span>
        )}
      </button>

      <AnimatePresence initial={false}>
        {open && !select && (
          <motion.div
            id={bodyId}
            key="body"
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.25, ease }}
          >
            <InquiryDetails inquiry={inquiry} onGenerate={onGenerate} crewLists={crewLists} dayInfo={dayInfo} />
          </motion.div>
        )}
      </AnimatePresence>
    </StaggerItem>
  );
}

type DetailsProps = { inquiry: InquiryWithOffers; onGenerate: () => void; crewLists: CrewLists; dayInfo?: DayInfo; variant?: "row" | "panel" };

/** Everything about one inquiry: under its row on small screens, in the side panel on wide ones. */
export function InquiryDetails({ inquiry, onGenerate, crewLists, dayInfo, variant = "row" }: DetailsProps) {
  const data = inquiry.formData;
  const [deleting, startDelete] = useTransition();

  function handleDelete() {
    const offers = inquiry.offers.length;
    const warning = offers ? ` Izbrisane bodo tudi ponudbe (${offers}).` : "";
    if (!window.confirm(`Izbrišem povpraševanje #${inquiry.id} (${data.name})?${warning}`)) return;
    startDelete(async () => {
      const result = await removeInquiry(inquiry.id);
      if (!result.ok) toast.error(result.error);
      else toast.success(`Povpraševanje #${inquiry.id} je izbrisano`);
    });
  }

  const contacts = [data.email && { href: `mailto:${data.email}`, label: data.email }, data.phone && { href: `tel:${data.phone}`, label: data.phone }].filter(
    (contact) => Boolean(contact),
  ) as { href: string; label: string }[];
  const album = data.albumSize ? `${albumSizeLabels[data.albumSize]}${data.albumColor ? `, ${albumColorLabels[data.albumColor]}` : ""}` : null;
  const details = [
    ["Datum dogodka", formatSlovenianDate(data.date)],
    ["Lokacija", data.location || "—"],
    [data.type.startsWith("retro") ? "Paket" : "Trajanje", data.type === "equipment" || !/^\d+$/.test(data.hours) ? data.hours : `${data.hours} h`],
    ["Vrsta dogodka", data.eventType],
    ["Album", album],
    ["QR galerija", data.qrGallery ? "da" : null],
    ["Oprema", data.equipmentSummary],
  ].filter(([, value]) => Boolean(value));

  return (
    <div className={cn("flex flex-col gap-[18px]", variant === "row" ? "border-t border-adm-rule px-4 pb-6 pt-5 sm:px-5 sm:pl-[96px]" : "")}>
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="flex min-w-0 flex-col gap-1 [overflow-wrap:anywhere]">
          <span className="text-sm">
            {contacts.map((contact, index) => (
              <span key={contact.href}>
                {index > 0 && <span className="text-adm-faint"> · </span>}
                <a
                  href={contact.href}
                  className="underline decoration-adm-soft underline-offset-4 transition-colors hover:!text-adm-accent hover:decoration-adm-accent"
                >
                  {contact.label}
                </a>
              </span>
            ))}
          </span>
          <span className="text-xs text-adm-muted">
            #{inquiry.id} · prejeto {formatReceived(inquiry.createdAt)}
            {data.source === "manual" && " · ročni vnos"}
          </span>
        </div>
        <div className="flex items-center gap-2">
          {serviceForInquiry(data) && nextAction(inquiry)?.action?.kind !== "generate" && (
            <motion.button
              type="button"
              onClick={onGenerate}
              whileHover={{ scale: 1.03 }}
              whileTap={{ scale: 0.96 }}
              className="group flex items-center gap-2 rounded-full bg-adm-ink px-[18px] py-[11px] text-sm text-adm-bg transition-colors hover:bg-adm-accent"
            >
              <Sparkles className="size-4 transition-transform duration-300 group-hover:rotate-12" />
              Zgeneriraj ponudbo
            </motion.button>
          )}
          <button
            type="button"
            onClick={handleDelete}
            disabled={deleting}
            aria-label="Izbriši povpraševanje"
            title="Izbriši povpraševanje"
            className="flex size-[42px] items-center justify-center rounded-full border border-adm-soft text-adm-muted transition-colors hover:border-red-700 hover:bg-red-700 hover:text-white disabled:opacity-50"
          >
            <Trash2 className="size-4" />
          </button>
        </div>
      </div>

      <NextAction inquiry={inquiry} onGenerate={onGenerate} />
      <DateCheck info={dayInfo} />

      <dl className="m-0 grid grid-cols-[repeat(auto-fit,minmax(min(240px,100%),1fr))] gap-x-8 gap-y-2.5 text-sm">
        {details.map(([label, value]) => (
          <div key={label} className="flex min-w-0 gap-2">
            <dt className="shrink-0 text-adm-muted">{label}:</dt>
            <dd className="m-0 min-w-0 whitespace-pre-line [overflow-wrap:anywhere]">{value}</dd>
          </div>
        ))}
        {inquiry.totalPrice ? (
          <div className="flex gap-2">
            <dt className="shrink-0 text-adm-muted">Okvirna cena:</dt>
            <dd className="m-0 font-semibold tabular">{formatEur(inquiry.totalPrice)}</dd>
          </div>
        ) : null}
      </dl>

      {data.message && (
        <p className="m-0 whitespace-pre-line rounded-xl bg-adm-side px-4 py-3.5 text-sm leading-relaxed [overflow-wrap:anywhere] [text-wrap:pretty]">
          {data.message}
        </p>
      )}

      {inquiry.offers.length > 0 && (
        <div className="flex flex-wrap items-start gap-2.5 border-t border-adm-rule pt-3.5 text-sm">
          <span className="py-1 text-adm-muted">Ponudbe:</span>
          <ul className="m-0 flex list-none flex-col gap-2 p-0">
            {inquiry.offers.map((offer) => (
              <OfferRow
                key={offer.id}
                offer={offer}
                otherService={
                  offer.service && offer.service !== serviceForInquiry(data) && (offer.service in services || offer.service === "photographer")
                    ? offerServiceLabel(offer.service as EventService)
                    : null
                }
              />
            ))}
          </ul>
        </div>
      )}

      <div className="flex flex-col gap-3.5 border-t border-adm-rule pt-3.5 text-sm">
        {inquiry.status === "new" && (
          <Link className="font-semibold text-adm-accent hover:underline" href={`/admin/pogovori?id=${inquiry.id}`}>Odpri pogovor</Link>
        )}
        <InquiryStatusControl id={inquiry.id} status={inquiry.status} note={inquiry.note} />
        <InquiryNote id={inquiry.id} note={inquiry.note} />
        {inquiry.status === "confirmed" && (
          <div id={sectionId(inquiry.id, "ekipa")} className="scroll-mt-4">
            <InquiryCrewControl
              id={inquiry.id}
              crew={inquiry.crew}
              students={inquiry.crewStudents}
              needed={inquiry.studentsNeeded}
              lists={crewLists}
              tables={serviceForInquiry(data) === "tables"}
            />
          </div>
        )}
        {inquiry.status === "confirmed" && (data.type === "basic" || data.type === "both") && (
          <div id={sectionId(inquiry.id, "obrazec")} className="scroll-mt-4">
            <EventDetailsPanel
              inquiryId={inquiry.id}
              request={inquiry.eventDetails}
              backgroundReadyAt={inquiry.backgroundReadyAt}
              combo={data.type === "both"}
            />
          </div>
        )}
      </div>
    </div>
  );
}
