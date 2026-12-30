"use client";

import {
  Archive,
  ArrowLeft,
  ChevronLeft,
  ChevronRight,
  Inbox,
  Mail,
  MailOpen,
  Paperclip,
  PenLine,
  RefreshCw,
  Reply,
  Search,
  Trash2,
  X,
} from "lucide-react";
import { useState, useTransition } from "react";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import { address, folders, outgoing, refKey, type Folder, type Ref } from "@/lib/mailbox/model";
import type { Detail, MailList } from "@/lib/mailbox/server";
import { list, open, change } from "./actions";
import { Composer } from "./composer";

const button =
  "inline-flex min-h-10 items-center justify-center gap-2 rounded-full px-3 text-sm transition-colors hover:bg-adm-sand disabled:opacity-40";
const dateFormat = new Intl.DateTimeFormat("sl-SI", { day: "numeric", month: "short", year: "numeric", timeZone: "Europe/Ljubljana" });
const fullDate = new Intl.DateTimeFormat("sl-SI", { dateStyle: "medium", timeStyle: "short", timeZone: "Europe/Ljubljana" });
const initialView = { folder: "inbox" as Folder, q: "", page: 0, unread: false };
type Props = { initial: MailList | null; error: string; sender: string; enabled: boolean };

export function Mailbox({ initial, error, sender, enabled }: Props) {
  const [view, setView] = useState(initialView);
  const [data, setData] = useState(initial);
  const [problem, setProblem] = useState(error);
  const [search, setSearch] = useState("");
  const [message, setMessage] = useState<Detail | null>(null);
  const [compose, setCompose] = useState<{ original: Detail | null } | null>(null);
  const [pending, start] = useTransition();
  const { folder, page, q, unread } = view;
  function refresh(next = view) {
    start(async () => {
      try {
        const result = await list(next.folder, next.q, next.page, next.unread);
        if (!result.ok) return setProblem(result.error);
        setData(result.data);
        setSearch(next.q);
        setView({ ...next, page: result.data.page });
        setProblem("");
        setMessage(null);
      } catch {
        setProblem("Pošte ni mogoče osvežiti. Poskusi znova.");
      }
    });
  }
  function show(row: Ref) {
    start(async () => {
      try {
        const result = await open({ uid: row.uid, validity: row.validity, folder: row.folder });
        if (!result.ok) return void toast.error(result.error);
        setMessage(result.data);
        if (window.innerWidth < 768) window.scrollTo(0, 0);
        setData((old) => old && { ...old, items: old.items.map((m) => (m.uid === row.uid ? { ...m, seen: true } : m)) });
      } catch {
        toast.error("Sporočila ni mogoče odpreti.");
      }
    });
  }
  function move(action: Parameters<typeof change>[1]) {
    if (!message) return;
    if (action === "trash" && !window.confirm("Premaknem sporočilo v koš?")) return;
    const { folder, uid, validity } = message;
    start(async () => {
      try {
        const result = await change({ folder, uid, validity }, action);
        if (!result.ok) return void toast.error(result.error);
        toast.success(action === "unread" ? "Označeno kot neprebrano" : "Premaknjeno v mapo " + folders[action]);
        setMessage(null);
        refresh();
      } catch {
        toast.error("Spremembe ni mogoče potrditi. Osveži seznam.");
      }
    });
  }
  const selected = data?.items.find((i) => i.uid === message?.uid);
  return (
    <div className="flex min-w-0 flex-col gap-4 text-adm-ink">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="m-0 font-display text-[36px] leading-tight sm:text-[44px]">E-pošta</h1>
          <div className="text-sm text-adm-muted">{address}</div>
        </div>
        <button
          className="inline-flex min-h-11 items-center gap-2 rounded-full bg-adm-ink px-5 text-sm font-medium text-adm-card"
          onClick={() => setCompose({ original: null })}
        >
          <PenLine size={16} />
          Novo sporočilo
        </button>
      </header>
      <nav className="grid grid-cols-3 gap-1 border-b border-adm-line sm:flex" aria-label="Poštne mape">
        {(Object.keys(folders) as Folder[]).map((f) => (
          <button
            key={f}
            disabled={pending}
            aria-current={f === folder ? "page" : undefined}
            onClick={() => refresh({ ...initialView, folder: f })}
            className={cn(
              "shrink-0 border-b-2 px-1 py-2 text-[13px] sm:px-3 sm:py-3 sm:text-sm",
              f === folder ? "border-adm-ink font-semibold" : "border-transparent text-adm-muted hover:text-adm-ink",
            )}
          >
            {folders[f]}
          </button>
        ))}
      </nav>
      <form
        className="flex flex-wrap items-center gap-2"
        onSubmit={(e) => {
          e.preventDefault();
          refresh({ ...view, q: search, page: 0 });
        }}
      >
        <div className="flex min-w-0 flex-[1_1_260px] items-center gap-2 rounded-full border border-adm-line bg-adm-card px-3">
          <button aria-label="Išči" disabled={pending} className="p-1">
            <Search size={17} />
          </button>
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            maxLength={120}
            className="min-w-0 flex-1 bg-transparent py-2.5 text-sm outline-none"
            aria-label="Išči po mapi"
            placeholder={"Išči v mapi " + folders[folder]}
          />
          {(search || q) && (
            <button
              type="button"
              aria-label="Počisti"
              disabled={pending}
              onClick={() => {
                setSearch("");
                refresh({ ...view, q: "", page: 0 });
              }}
            >
              <X size={16} />
            </button>
          )}
        </div>
        <button
          type="button"
          aria-label="Prikaži le neprebrana sporočila"
          className={cn(button, unread && "bg-adm-hi font-semibold")}
          aria-pressed={unread}
          disabled={pending}
          onClick={() => refresh({ ...view, page: 0, unread: !unread })}
        >
          <Mail size={16} />
          Neprebrano
        </button>
        <button type="button" aria-label="Osveži" title="Osveži" className={button} disabled={pending} onClick={() => refresh()}>
          <RefreshCw size={16} className={pending ? "animate-spin" : ""} />
        </button>
      </form>
      {problem && (
        <div role="alert" className="text-sm">
          {problem}{" "}
          <button className="underline" onClick={() => refresh()}>
            Poskusi znova
          </button>
        </div>
      )}
      <div
        aria-busy={pending}
        className="grid min-h-[420px] overflow-hidden rounded-2xl border border-adm-line bg-adm-card md:h-[max(460px,calc(100dvh-310px))] md:grid-cols-[minmax(280px,35%)_1fr]"
      >
        <section className={cn("min-h-0 min-w-0 flex-col border-adm-line md:flex md:border-r", message ? "hidden" : "flex")}>
          <div className="flex items-center justify-between border-b border-adm-line px-4 py-1 text-[13px] text-adm-muted">
            <span aria-live="polite">{pending ? "Nalagam …" : folders[folder] + " · " + (data?.total ?? 0)}</span>
            <div className="flex items-center gap-1">
              <button
                aria-label="Prejšnja stran"
                className={button}
                disabled={!page || pending}
                onClick={() => refresh({ ...view, page: page - 1 })}
              >
                <ChevronLeft size={16} />
              </button>
              {page + 1} / {(data?.last ?? 0) + 1}
              <button
                aria-label="Naslednja stran"
                className={button}
                disabled={page === (data?.last ?? 0) || pending}
                onClick={() => refresh({ ...view, page: page + 1 })}
              >
                <ChevronRight size={16} />
              </button>
            </div>
          </div>
          <div key={JSON.stringify([folder, q, page, unread])} className="min-h-0 overflow-y-auto">
            {data?.items.map((row) => (
              <button
                key={row.uid}
                className={cn(
                  "flex w-full flex-col gap-1 border-b border-adm-line px-4 py-4 text-left text-sm hover:bg-adm-hover",
                  row.uid === message?.uid && "bg-adm-hi",
                )}
                disabled={pending}
                onClick={() => show(row)}
              >
                <span className="flex w-full items-center gap-2">
                  {!row.seen && <span aria-label="Neprebrano" className="size-2 shrink-0 rounded-full bg-adm-accent" />}
                  <span className={cn("flex-1 truncate", row.seen ? "font-medium" : "font-bold")}>{row.who}</span>
                  {row.answered && <Reply size={14} aria-label="Odgovorjeno" />}
                  {row.files && <Paperclip size={14} aria-label="Priloga" />}
                  <span className="text-xs text-adm-muted">{dateFormat.format(new Date(row.date))}</span>
                </span>
                <span className={cn("w-full truncate", row.seen ? "text-adm-muted" : "font-semibold")}>{row.subject}</span>
              </button>
            ))}
            {data?.total === 0 && (
              <p className="px-5 py-10 text-center text-sm text-adm-muted">{q || unread ? "Ni zadetkov." : "Mapa je prazna."}</p>
            )}
          </div>
        </section>
        {message ? (
          <article key={refKey(message)} className="min-w-0 overflow-y-auto [overflow-wrap:anywhere]">
            <div className="sticky top-0 flex flex-wrap items-center gap-1 border-b border-adm-line bg-adm-card px-2 py-2">
              <button className={cn(button, "md:hidden")} aria-label="Nazaj na seznam" onClick={() => setMessage(null)}>
                <ArrowLeft size={18} />
              </button>
              {folder !== "drafts" && (
                <>
                  <button className={button} aria-label="Označi kot neprebrano" disabled={pending} onClick={() => move("unread")}>
                    <Mail size={16} />
                    Neprebrano
                  </button>
                  {folder === "inbox" ? (
                    <button className={button} disabled={pending} onClick={() => move("archive")}>
                      <Archive size={16} />
                      Arhiviraj
                    </button>
                  ) : (
                    folder !== "sent" && (
                      <button className={button} disabled={pending} onClick={() => move("inbox")}>
                        <Inbox size={16} />V Prejeto
                      </button>
                    )
                  )}
                </>
              )}
              {folder !== "trash" && (
                <button
                  className={button}
                  aria-label="Premakni v koš"
                  title="Premakni v koš"
                  disabled={pending}
                  onClick={() => move("trash")}
                >
                  <Trash2 size={16} />
                </button>
              )}
            </div>
            <div className="space-y-5 p-5 sm:p-7">
              <h2 className="m-0 font-display text-[28px] leading-tight">{message.subject || "(brez zadeve)"}</h2>
              <div className="space-y-1 text-sm">
                <strong>{message.name || message.from}</strong>
                {message.name && " <" + message.from + ">"}
                <div className="text-adm-muted">
                  Za {message.to || "—"}
                  {message.cc && " · Kp " + message.cc}
                </div>
                {selected && <div className="text-xs text-adm-muted">{fullDate.format(new Date(selected.date))}</div>}
                {message.answeredBy && <div className="font-medium">Odgovor · {message.answeredBy}</div>}
                {!outgoing(folder) && message.replyTo !== message.from && <div>Odgovor bo poslan na {message.replyTo}</div>}
              </div>
              {message.link && <Links link={message.link} />}
              <div className="whitespace-pre-wrap border-t border-adm-line pt-5 text-[15px] leading-relaxed">
                {message.text ? <MailText text={message.text} /> : "(brez besedila)"}
              </div>
              {message.truncated && <p>Za celotno besedilo odpri pošto pri ponudniku.</p>}
              {message.files.map((file, i) => (
                <a
                  key={i}
                  href={"/api/admin/posta?ref=" + encodeURIComponent(refKey(message)) + "&file=" + i}
                  className="flex items-center gap-2 text-sm underline underline-offset-4"
                >
                  <Paperclip className="shrink-0" size={16} />
                  {file.name} · {Math.ceil(file.size / 1024)} KB
                </a>
              ))}
              {folder === "drafts" && !message.editable ? (
                <p>Osnutek uredi pri ponudniku pošte.</p>
              ) : (
                <button
                  disabled={pending}
                  className={cn(button, "border border-adm-line")}
                  onClick={() => setCompose({ original: message })}
                >
                  <Reply size={16} />
                  {folder === "drafts" ? "Uredi osnutek" : "Odgovori"}
                </button>
              )}
            </div>
          </article>
        ) : (
          <div className="hidden flex-col items-center justify-center gap-3 text-adm-muted md:flex">
            <MailOpen size={32} strokeWidth={1.4} />
            <span className="text-sm">Izberi sporočilo za branje</span>
          </div>
        )}
      </div>
      {compose && (
        <Composer
          sender={sender}
          enabled={enabled}
          original={compose.original}
          close={() => setCompose(null)}
          saved={() => {
            setCompose(null);
            refresh();
          }}
        />
      )}
    </div>
  );
}

// Only explicit web addresses become links, never sender-supplied markup or remote images.
function MailText({ text }: { text: string }) {
  return text.split(/(https?:\/\/[^\s<>"\]]+)/gi).map((part, i) =>
    i % 2 ? (
      <a key={i} href={part} target="_blank" rel="noopener noreferrer" className="text-adm-accent underline underline-offset-2">
        {part}
      </a>
    ) : (
      part
    ),
  );
}

function Links({ link }: { link: NonNullable<Detail["link"]> }) {
  const view = link.status === "confirmed" ? "potrjena" : link.status === "declined" ? "zavrnjena" : "aktivna";
  return (
    <div className="flex flex-wrap gap-3 rounded-xl bg-adm-sand p-3 text-sm underline underline-offset-4">
      <a href={"/admin?prikaz=" + view + "#povprasevanje-" + link.id}>Povpraševanje #{link.id}</a>
      {link.state && <a href={"/admin/pogovori?id=" + link.id}>Pogovor</a>}
      {link.offerId && (
        <a href={"/api/admin/offers/" + link.offerId + "/pdf"} target="_blank" rel="noreferrer">
          Ponudba {link.number}
        </a>
      )}
      {link.eventId && <a href={"/admin/poslovanje/" + link.year + "/dogodki?odpri=" + link.eventId}>Dogodek {link.code}</a>}
      {link.rentalId && <a href={"/admin/poslovanje/" + link.rentalYear + "/najem-miz?odpri=" + link.rentalId}>Najem</a>}
    </div>
  );
}
