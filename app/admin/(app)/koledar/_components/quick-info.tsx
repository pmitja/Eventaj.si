"use client";

import { ArrowUpRight, Check, ChevronDown, Copy, Phone, Zap } from "lucide-react";
import { AnimatePresence, motion } from "framer-motion";
import { useState, type ReactNode } from "react";
import { toast } from "sonner";
import { mapsUrl, telUrl, timeText } from "@/app/admin/(student)/razpored/_components/shift-format";
import { plural } from "@/app/admin/_components/plural";
import { formatPlain } from "@/lib/ledger/compute";
import { crewText, rentalWho, type Entry } from "./calendar-entries";

type Fact = { label: string; text: string; node?: ReactNode };

const linkClass = "inline-flex items-center gap-1 !text-adm-bg underline decoration-adm-soft decoration-1 underline-offset-[3px] transition-opacity hover:opacity-70";

function tablesText(tables: number | null, tablecloth: string | null) {
  if (!tables) return null;
  return [plural(tables, "miza", "mizi", "mize", "miz"), tablecloth].filter(Boolean).join(" · ");
}

// "3", "3,5" or "1 dan" from an inquiry; only a number gives the end time.
const hoursOf = (hours: string | number | null) => (typeof hours === "number" ? hours : Number((hours ?? "").replace(",", ".")) || null);

/** What the day needs at a glance, like a student's shift card: time, place, whom to call, background, album, tables. */
function facts(entry: Entry, execution: string | null, students: string[]): Fact[] {
  const location = (text: string | null): Fact | null =>
    text
      ? {
          label: "Lokacija",
          text,
          node: (
            <a href={mapsUrl(text)} target="_blank" rel="noreferrer" className={linkClass}>
              {text}
              <ArrowUpRight className="size-3.5 shrink-0" />
            </a>
          ),
        }
      : null;
  const contact = (name: string | null, phone: string | null): Fact | null =>
    name || phone
      ? {
          label: "Kontakt",
          text: [name, phone].filter(Boolean).join(", "),
          node: (
            <span className="flex flex-wrap items-center gap-x-2">
              {name}
              {phone && !(name ?? "").includes(phone) && (
                <a href={telUrl(phone)} className={linkClass}>
                  <Phone className="size-3.5 shrink-0" />
                  {phone}
                </a>
              )}
            </span>
          ),
        }
      : null;
  const plain = (label: string, text: string | null | undefined): Fact | null => (text ? { label, text } : null);

  let list: (Fact | null)[];
  if (entry.kind === "rental") {
    const event = entry.event;
    list = [
      location(event.location),
      contact(event.client, event.phone),
      plain("Mize", tablesText(event.tableCount, event.tablecloth) ?? (event.tableCount !== null ? formatPlain(event.tableCount) : null)),
      plain("Kdo gre", rentalWho({ ...event, deliveredBy: execution, students })),
      plain("Posebnosti", event.notes),
    ];
  } else if (entry.kind === "planned") {
    const event = entry.event;
    const booth = event.type === "basic" || event.type === "both";
    list = [
      plain("Ura", timeText({ startTime: event.startTime, hours: event.type === "equipment" ? null : hoursOf(event.hours) })),
      location(event.location || null),
      contact(event.contactName, event.phone),
      plain("Ozadje", booth ? (event.background ?? (event.detailsSubmitted ? null : "čaka na obrazec")) : null),
      plain("Album", !booth ? null : event.album === "Ne" ? "brez albuma" : (event.album ?? "še ni znano")),
      plain("Mize", tablesText(event.tables, event.tablecloth)),
      plain("Kdo gre", crewText(execution, students)),
      plain("Posebnosti", event.note),
    ];
  } else {
    const event = entry.event;
    list = [
      plain("Ura", timeText({ startTime: event.startTime, hours: event.hours })),
      location(event.location),
      contact(event.onsiteContact ?? event.client, event.phone),
      plain("Ozadje", event.background),
      plain("Album", event.albumUsed ? (event.album ?? "da") : entry.kind === "done" ? "brez albuma" : event.album),
      plain("Mize", tablesText(event.tables, event.tablecloth)),
      plain("Kdo gre", crewText(execution, students)),
      plain("Posebnosti", event.notes),
    ];
  }
  return list.filter((fact): fact is Fact => fact !== null);
}

export function QuickInfo({ entry, execution, students }: { entry: Entry; execution: string | null; students: string[] }) {
  const [open, setOpen] = useState(false);
  const [copied, setCopied] = useState(false);
  const list = facts(entry, execution, students);

  const copy = async () => {
    const text = [entry.title, ...list.map((fact) => `${fact.label}: ${fact.text}`)].join("\n");
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 1600);
    } catch {
      toast.error("Kopiranje ni uspelo");
    }
  };

  return (
    <div className="mt-4">
      <button
        type="button"
        onClick={() => setOpen(!open)}
        aria-expanded={open}
        className="inline-flex items-center gap-1.5 rounded-full bg-adm-ink px-4 py-2 text-sm font-medium text-adm-bg transition-opacity hover:opacity-90"
      >
        <Zap className="size-4" />
        Hitre informacije
        <ChevronDown className={`size-4 transition-transform ${open ? "rotate-180" : ""}`} />
      </button>
      <AnimatePresence initial={false}>
        {open && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
            className="overflow-hidden"
          >
            <div className="mt-3 flex flex-col gap-4 rounded-[18px] bg-adm-ink p-5 text-adm-bg">
              {list.length ? (
                <dl className="m-0 grid grid-cols-[84px_minmax(0,1fr)] gap-x-4 gap-y-2.5 text-[15px]">
                  {list.map((fact) => (
                    <div key={fact.label} className="contents">
                      <dt className="text-adm-soft">{fact.label}</dt>
                      <dd className="m-0 whitespace-pre-line break-words [text-wrap:pretty]">{fact.node ?? fact.text}</dd>
                    </div>
                  ))}
                </dl>
              ) : (
                <p className="m-0 text-sm text-adm-soft">Za ta dogodek še ni vpisanih podatkov.</p>
              )}
              {list.length > 0 && (
                <button
                  type="button"
                  onClick={copy}
                  className="inline-flex items-center gap-1.5 self-start rounded-full border border-adm-bg/25 px-3 py-1.5 text-xs font-medium transition-colors hover:border-adm-bg"
                >
                  {copied ? <Check className="size-3.5" /> : <Copy className="size-3.5" />}
                  {copied ? "Kopirano" : "Kopiraj"}
                </button>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
