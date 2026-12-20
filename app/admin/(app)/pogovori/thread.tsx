import {
  ArrowLeft,
  ArrowUpRight,
  CalendarCheck2,
  CalendarClock,
  CalendarX2,
  CheckCheck,
  FileText,
  Info,
  LockKeyhole,
  Mail,
  Send,
  Zap,
} from "lucide-react";
import { useEffect, useRef } from "react";
import { formatEur } from "@/lib/offers/pricing";
import { cn } from "@/lib/utils";
import { primary, secondary, type Context } from "./details";
import { EmailBody } from "./email-body";
import { statuses, type Lead, type Message, type Status } from "./model";

const colors: Record<Status, string> = {
  open: "bg-adm-ok text-adm-ok-fg",
  waiting: "bg-adm-sand text-adm-muted",
  confirmed: "bg-adm-ok text-adm-ok-fg",
  review: "bg-adm-warn text-adm-warn-fg",
  busy: "bg-adm-sand text-adm-muted",
  answered: "bg-adm-no text-adm-no-fg",
  reminded: "bg-adm-warn text-adm-warn-fg",
  manual: "bg-adm-sand text-adm-muted",
  declined: "bg-adm-sand text-adm-muted",
  sending: "bg-adm-sand",
  queued: "bg-adm-sand",
  processing: "bg-adm-sand",
  uncertain: "bg-adm-no text-adm-no-fg",
};

export function StatusLabel({ status }: { status: Status }) {
  return (
    <span
      className={cn(
        "inline-flex w-fit items-center gap-1.5 rounded-full px-2 py-1 text-[11px] font-semibold leading-none",
        colors[status],
      )}
    >
      <span className="size-1.5 rounded-full bg-current" />
      {statuses[status]}
    </span>
  );
}

export function Avatar({ lead }: { lead: Lead }) {
  const tones = [
    "bg-adm-no text-adm-no-fg",
    "bg-adm-ok text-adm-ok-fg",
    "bg-adm-sand text-adm-sub",
    "bg-adm-warn text-adm-warn-fg",
  ];
  return (
    <span
      aria-hidden
      className={cn("grid size-10 shrink-0 place-items-center rounded-full text-sm font-semibold", tones[lead.id % tones.length])}
    >
      {lead.name
        .trim()
        .split(/\s+/)
        .slice(0, 2)
        .map((part) => part[0] ?? "")
        .join("")
        .toUpperCase()}
    </span>
  );
}

function Bubble({ message, lead }: Pick<Context, "lead"> & { message: Message }) {
  const { from, text, time, offer } = message;
  const incoming = from === "form" || from === "customer";
  const note = from === "note";
  const sender = {
    form: lead.inquiry.formData.source === "manual" ? "Ročni vnos" : "Spletni obrazec",
    customer: lead.name,
    automatic: "Samodejni odgovor",
    team: "Ekipa Eventaj",
    note: "Interna opomba",
  };
  return (
    <div className={cn("flex max-w-[94%] flex-col gap-1.5 sm:max-w-[87%]", !incoming && "ml-auto items-end")}>
      <div className="flex items-center gap-1.5 text-xs text-adm-muted">
        {from === "automatic" && <Zap className="size-3.5 text-adm-accent" />}
        {note && <LockKeyhole className="size-3.5" />}
        <span className="font-medium">{sender[from]}</span>
        <span>·</span>
        {time}
        {!incoming && !note && <CheckCheck className="size-4 text-adm-ok-fg" />}
      </div>
      <div
        className={cn(
          "min-w-0 max-w-full rounded-[18px] px-4 py-3 text-sm leading-[1.55] [overflow-wrap:anywhere]",
          incoming ? "rounded-tl-[4px] bg-adm-bg" : note ? "bg-adm-warn" : "rounded-tr-[4px] bg-adm-sand",
        )}
      >
        {incoming || note ? <p className="whitespace-pre-wrap">{text}</p> : <EmailBody text={text} />}
        {offer && (
          <a
            href={`/api/admin/offers/${offer.id}/pdf`}
            target="_blank"
            rel="noreferrer"
            className="mt-3 flex w-full items-center gap-3 rounded-xl bg-adm-card p-3 text-left transition-shadow hover:shadow-sm"
          >
            <span className="grid size-9 shrink-0 place-items-center rounded-lg bg-adm-no text-adm-accent">
              <FileText className="size-5" />
            </span>
            <span className="flex min-w-0 flex-1 flex-col">
              <span className="font-semibold">Ponudba {offer.number}</span>
              <span className="text-xs text-adm-muted">PDF · {formatEur(offer.total)}</span>
            </span>
            <ArrowUpRight className="size-4 shrink-0 text-adm-muted" />
          </a>
        )}
      </div>
    </div>
  );
}

type Props = Context & {
  mobileThread: boolean;
  back: () => void;
  update: (changes: Partial<Lead>) => void;
  send: () => void;
};

export function Thread({ lead, open, back, update, send, mobileThread, pending, enabled }: Props) {
  const log = useRef<HTMLDivElement>(null);
  const { status, messages, writingNote } = lead;
  const field = writingNote ? "note" : "draft";
  const review = status === "review" || status === "uncertain" || status === "answered";
  const busy = status === "busy";
  const Icon = review || status === "waiting" ? CalendarClock : busy ? CalendarX2 : CalendarCheck2;

  useEffect(() => {
    if (log.current) log.current.scrollTop = log.current.scrollHeight;
  }, [lead.id, messages.length, status, mobileThread]);

  const blocked =
    pending || !lead[field].trim() || (!writingNote && (!enabled || status === "sending" || status === "uncertain"));
  return (
    <section className="flex h-full min-w-0 flex-1 flex-col" aria-label={`Pogovor · ${lead.name}`}>
      <header className="flex items-center gap-2.5 border-b border-adm-line px-3 py-4 sm:px-5">
        <button
          className="grid size-10 shrink-0 place-items-center rounded-full hover:bg-adm-sand md:hidden"
          onClick={back}
          aria-label="Nazaj na pogovore"
        >
          <ArrowLeft className="size-5" />
        </button>
        <div className="hidden sm:block">
          <Avatar lead={lead} />
        </div>
        <div className="min-w-0 flex-1">
          <h2 className="truncate text-base font-semibold">{lead.name}</h2>
          <p className="truncate text-[13px] text-adm-muted">{lead.email}</p>
        </div>
        <div className="hidden min-[1200px]:block">
          <StatusLabel status={status} />
        </div>
        <button
          className="grid size-10 shrink-0 place-items-center rounded-full border border-adm-line hover:bg-adm-sand xl:hidden"
          onClick={() => open("event")}
          aria-label="Podrobnosti dogodka"
        >
          <Info className="size-5" />
        </button>
      </header>
      <button
        onClick={() => open("event")}
        className="flex flex-wrap items-center justify-center gap-x-2 gap-y-1 border-b border-adm-line bg-adm-hover px-3 py-2 text-xs text-adm-muted hover:bg-adm-sand xl:hidden"
      >
        <span>
          {lead.eventDate} · {lead.location?.city ?? "Brez lokacije"}
        </span>
        <span className="min-[1200px]:hidden">
          <StatusLabel status={status} />
        </span>
        <ArrowUpRight className="size-3.5" />
      </button>
      <div
        ref={log}
        role="log"
        aria-label="Sporočila"
        className="min-h-0 flex-1 space-y-4 overflow-y-auto overscroll-contain px-3 py-4 sm:px-5 min-[1400px]:px-7 [@media(max-height:800px)]:space-y-2 [@media(max-height:800px)]:py-2"
      >
        {messages.map((message, index) => (
          <div className="space-y-4 [@media(max-height:800px)]:space-y-2" key={index}>
            <Bubble message={message} lead={lead} />
            {index === messages.length - 1 && lead.reason && (
              <div
                className={cn(
                  "flex gap-2 text-[13px] leading-5",
                  review || busy ? "rounded-xl p-3" : "items-center justify-center text-adm-muted",
                  review && "bg-adm-warn text-adm-warn-fg",
                  busy && "bg-adm-no text-adm-no-fg",
                )}
              >
                <Icon className={cn("size-4 shrink-0", (review || busy) && "mt-0.5")} />
                <div>
                  {(review || busy) && (
                    <p className="mb-1 font-semibold">{review ? "Potreben je ročni pregled" : "Termin ni na voljo"}</p>
                  )}
                  <p>{lead.reason}</p>
                  {status === "review" && (
                    <div className="mt-3 flex flex-wrap gap-2 text-adm-ink">
                      {lead.offer ? (
                        <button className={primary} onClick={() => open("offer")}>
                          Preglej ponudbo
                        </button>
                      ) : (
                        lead.canGenerate && (
                          <button className={primary} onClick={() => open("generate")}>
                            Pripravi ponudbo
                          </button>
                        )
                      )}
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>
        ))}
        {status === "confirmed" && (
          <p className="text-center text-sm font-medium text-adm-ok-fg">Rezervacija potrjena · Opomniki ustavljeni</p>
        )}
      </div>
      {lead.active && !["sending", "processing", "queued", "uncertain"].includes(status) && (
        <div className="flex flex-wrap items-center justify-end gap-2 border-t border-adm-line px-3 py-3 sm:px-5">
          {lead.offer?.sent && <span className="mr-auto hidden text-sm text-adm-muted sm:block">Ponudba {lead.offer.number}</span>}
          <button type="button" className={cn(secondary,"border-adm-no-fg/30 text-adm-no-fg hover:bg-adm-no")} disabled={pending} onClick={() => open("decline")}>
            <CalendarX2 className="size-4" /> Zavrni
          </button>
          {lead.offer?.sent && (
            <button type="button" className={primary} disabled={pending} onClick={() => open("confirm")}>
              <CalendarCheck2 className="size-4" /> Ročno potrdi
            </button>
          )}
        </div>
      )}
      <form
        className={cn(
          "m-3 mt-0 rounded-2xl border border-adm-soft p-3 focus-within:ring-2 focus-within:ring-adm-ring sm:mx-5 sm:mb-5",
          writingNote && "bg-adm-warn/50",
        )}
        onSubmit={(event) => {
          event.preventDefault();
          if (!blocked) send();
        }}
      >
        {!enabled && !writingNote && <p className="mb-1 px-1 text-xs text-adm-muted">Pošiljanje je izklopljeno</p>}
        <textarea
          className="block w-full resize-none bg-transparent px-1 text-base leading-5 placeholder:text-adm-muted focus-visible:!outline-none sm:text-sm"
          aria-label={writingNote ? "Interna opomba" : "Odgovor stranki"}
          placeholder={writingNote ? "Opomba, vidna samo ekipi …" : "Napiši odgovor …"}
          rows={2}
          maxLength={10000}
          disabled={pending}
          value={lead[field]}
          onChange={(event) => update({ [field]: event.target.value })}
          onKeyDown={(event) => {
            if (!blocked && (event.ctrlKey || event.metaKey) && event.key === "Enter") send();
          }}
        />
        <div className="mt-1 flex flex-wrap items-center justify-between gap-1">
          <div className="flex gap-0.5">
            {[
              { note: false, icon: Mail, text: "E-pošta" },
              { note: true, icon: LockKeyhole, text: "Opomba" },
            ].map(({ note, icon: Mode, text }) => (
              <button
                type="button"
                key={text}
                onClick={() => update({ writingNote: note })}
                aria-pressed={writingNote === note}
                className={cn(
                  "flex min-h-9 items-center gap-1 rounded-full px-2 text-xs font-medium text-adm-muted hover:text-adm-ink",
                  writingNote === note && "bg-adm-sand text-adm-ink",
                )}
              >
                <Mode className="size-3.5" />
                {text}
              </button>
            ))}
          </div>
          <button
            type="submit"
            className={cn(primary, "ml-auto px-3")}
            disabled={blocked}
            aria-label={writingNote ? "Shrani opombo" : "Pošlji odgovor"}
          >
            <span className="hidden min-[380px]:inline">{writingNote ? "Shrani" : "Pošlji"}</span>
            {writingNote ? <LockKeyhole className="size-4" /> : <Send className="size-4" />}
          </button>
        </div>
      </form>
    </section>
  );
}
