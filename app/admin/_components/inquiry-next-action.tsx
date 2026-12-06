"use client";

import { ArrowDown, CalendarCheck2, CalendarX2, Check, Clock, Send, Sparkles } from "lucide-react";
import Link from "next/link";
import { useTransition } from "react";
import { toast } from "sonner";
import { markOfferSent } from "../(app)/actions";
import type { InquiryWithOffers } from "@/lib/db/inquiries";
import { serviceForInquiry } from "@/lib/offers/services";
import { cn } from "@/lib/utils";
import type { DayInfo } from "./inquiry-day-info";
import { nextSteps } from "./inquiry-next-step";

/** Section ids inside the details, so a step can point at the control that settles it. */
export const sectionId = (id: number, section: "ekipa" | "obrazec") => `povprasevanje-${id}-${section}`;

// In the side panel only the panel scrolls (scrollIntoView would move the page and the list with it).
function scrollToSection(id: string) {
  const target = document.getElementById(id);
  const panel = target?.closest("aside");
  if (!target) return;
  if (!panel) return target.scrollIntoView({ behavior: "smooth", block: "start" });
  const top = panel.scrollTop + target.getBoundingClientRect().top - panel.getBoundingClientRect().top - 16;
  panel.scrollTo({ top, behavior: "smooth" });
}

type Action =
  | { kind: "generate" }
  | { kind: "send"; offerId: number; number: string }
  | { kind: "scroll"; section: "ekipa" | "obrazec"; label: string }
  | null;

/** The one thing to do next for this inquiry: a title, why, and at most one button. */
export function nextAction(inquiry: InquiryWithOffers): { title: string; text: string; action: Action; done?: boolean } | null {
  const step = nextSteps(inquiry)[0];
  if (!step) return null;

  if (inquiry.status === "new") {
    if (inquiry.offers.length === 0) {
      return serviceForInquiry(inquiry.formData)
        ? { title: "Pripravi ponudbo", text: "Cene in opis se izpolnijo iz povpraševanja; pred pošiljanjem jih lahko popraviš.", action: { kind: "generate" } }
        : { title: "Pripravi ponudbo", text: "Za to vrsto povpraševanja ponudbe ni mogoče zgenerirati samodejno.", action: null };
    }
    const unsent = [...inquiry.offers].filter((offer) => !offer.sentAt).sort((a, b) => b.id - a.id)[0];
    if (!inquiry.offers.some((offer) => offer.sentAt) && unsent) {
      return {
        title: "Pošlji ponudbo",
        text: `Ponudba ${unsent.number} je pripravljena. Ko jo pošlješ stranki, jo označi kot poslano.`,
        action: { kind: "send", offerId: unsent.id, number: unsent.number },
      };
    }
    return { title: "Čaka na odgovor", text: `${step.label.replace(/\.$/, "")}. Ko stranka odgovori, spodaj spremeni status.`, action: null };
  }

  if (step.tone === "ok") return { title: step.label, text: "", action: null, done: true };
  if (step.label.startsWith("Ekipa") || step.label.startsWith("Študenti"))
    return { title: step.label, text: "Določi, kdo izvede dogodek.", action: { kind: "scroll", section: "ekipa", label: "Na ekipo" } };
  if (step.label === "Pošlji obrazec")
    return { title: "Pošlji obrazec", text: "Stranka v obrazcu vpiše podatke za ozadje in dan dogodka.", action: { kind: "scroll", section: "obrazec", label: "Na obrazec" } };
  if (step.label === "Izdelaj ozadje")
    return { title: "Izdelaj ozadje", text: "Stranka je izpolnila obrazec, podatki so spodaj.", action: { kind: "scroll", section: "obrazec", label: "Na podatke" } };
  return { title: step.label, text: "Stranka še ni izpolnila obrazca.", action: null };
}

export function NextAction({ inquiry, onGenerate }: { inquiry: InquiryWithOffers; onGenerate: () => void }) {
  const [pending, startTransition] = useTransition();
  const next = nextAction(inquiry);
  if (!next) return null;
  const { title, text, action, done } = next;

  function run() {
    if (!action) return;
    if (action.kind === "generate") onGenerate();
    else if (action.kind === "scroll") scrollToSection(sectionId(inquiry.id, action.section));
    else
      startTransition(async () => {
        const result = await markOfferSent(action.offerId, true);
        if (!result.ok) toast.error(result.error);
        else toast.success(`Ponudba ${action.number} je označena kot poslana`);
      });
  }

  const Icon = done ? Check : action ? (action.kind === "generate" ? Sparkles : action.kind === "send" ? Send : ArrowDown) : Clock;
  return (
    <div className={cn("flex flex-wrap items-center gap-x-4 gap-y-3 rounded-2xl px-4 py-3.5", done ? "bg-adm-ok text-adm-ok-fg" : "bg-adm-hi")}>
      <div className="flex min-w-0 flex-1 basis-[220px] flex-col gap-0.5">
        <span className={cn("text-[11px] uppercase tracking-[0.08em]", done ? "text-adm-ok-fg" : "text-adm-faint")}>Naslednji korak</span>
        <span className="font-semibold">{title}</span>
        {text && <span className="text-sm text-adm-muted">{text}</span>}
      </div>
      {action && (
        <button
          type="button"
          onClick={run}
          disabled={pending}
          className="group flex shrink-0 items-center gap-2 rounded-full bg-adm-ink px-[18px] py-[11px] text-sm text-adm-bg transition-colors hover:bg-adm-accent disabled:opacity-60"
        >
          <Icon className="size-4" />
          {action.kind === "generate" ? "Zgeneriraj ponudbo" : action.kind === "send" ? "Označi kot poslano" : action.label}
        </button>
      )}
    </div>
  );
}

/** Is the date still free: other events that day, other inquiries asking for it, and who is away. */
export function DateCheck({ info }: { info: DayInfo | undefined }) {
  if (!info) return null;
  const { busy, asked, away } = info;
  if (busy.length === 0 && asked.length === 0 && away.length === 0) {
    return (
      <p className="m-0 flex items-center gap-2 text-sm text-adm-ok-fg">
        <CalendarCheck2 className="size-4 shrink-0" />
        Na ta datum ni drugih dogodkov ali odsotnosti.
      </p>
    );
  }
  return (
    <div className="flex gap-2.5 rounded-2xl border border-adm-warn bg-[#FBF3E2] px-4 py-3 text-sm text-adm-warn-fg">
      <CalendarX2 className="mt-0.5 size-4 shrink-0" />
      <div className="flex min-w-0 flex-col gap-1">
        <span className="font-semibold">Na ta datum že:</span>
        <ul className="m-0 flex list-none flex-col gap-0.5 p-0">
          {busy.map((entry) => (
            <li key={entry.key}>
              <Link href={entry.href} className="underline decoration-adm-warn-fg/30 underline-offset-4 hover:decoration-adm-warn-fg">
                {entry.title}
              </Link>
              <span className="text-adm-warn-fg/75"> · {entry.detail}</span>
            </li>
          ))}
          {asked.map((other) => (
            <li key={`i${other.id}`}>
              {/* A plain link: a hash change on the same page must reach the list, which listens for it. */}
              <a href={`/admin#povprasevanje-${other.id}`} className="underline decoration-adm-warn-fg/30 underline-offset-4 hover:decoration-adm-warn-fg">
                {other.name}
              </a>
              <span className="text-adm-warn-fg/75"> · odprto povpraševanje</span>
            </li>
          ))}
          {away.map((absence, index) => (
            <li key={`a${index}`}>
              Odsotnost: {absence.names.join(", ")}
              {absence.note && <span className="text-adm-warn-fg/75"> · {absence.note}</span>}
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
