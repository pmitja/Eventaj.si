"use client";

import { Search, SlidersHorizontal, X } from "lucide-react";
import { useState, useEffect, useTransition } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { PageHeader } from "@/app/admin/_components/page-header";
import { OfferDialog } from "@/app/admin/_components/offer-dialog";
import type { Inbox } from "@/lib/conversations/inbox";
import { cn } from "@/lib/utils";
import { Details, ConversationPanel, secondary, type Panel } from "./details";
import { fold, needsReview, statuses, type Lead } from "./model";
import { Avatar, StatusLabel, Thread } from "./thread";
import { act, syncConversations } from "./actions";

const filters = ["Vsi", "Za pregled", "Ročno"] as const;
type Filter = (typeof filters)[number];
type Draft = Pick<Lead, "note" | "draft" | "writingNote">;

export function ConversationInbox({ inbox, initialId }: { inbox: Inbox; initialId?: number }) {
  const { leads, before } = inbox;
  const [selected, setSelected] = useState(initialId ?? leads[0]?.id);
  const [mobileThread, setMobileThread] = useState(() => leads.some((item) => item.id === initialId));
  const [drafts, setDrafts] = useState<Record<number, Partial<Draft>>>({});
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<Filter>("Vsi");
  const groups = {
    Vsi: leads,
    "Za pregled": leads.filter(needsReview),
    Ročno: leads.filter((lead) => lead.status === "manual"),
  };
  const [dialog, setDialog] = useState<{ id: number; panel: Panel } | null>(null);
  const panel = dialog?.panel;
  const [pending, start] = useTransition();
  const router = useRouter();

  useEffect(() => {
    let stopped = false;
    async function refresh() {
      if (document.hidden || stopped || pending || panel) return;
      if (inbox.imap) await syncConversations().catch(() => false);
      if (!stopped) router.refresh();
    }
    const timer = setInterval(refresh, 60000);
    if (inbox.imap && !inbox.synced) void refresh();
    return () => {
      stopped = true;
      clearInterval(timer);
    };
  }, [router, inbox.imap, inbox.synced, pending, panel]);

  const shown = groups[filter].filter((item) => {
    const search = [
      item.name,
      item.email,
      item.location?.city,
      item.occasion,
      item.label,
      item.eventDate,
      statuses[item.status],
      ...item.messages.map((m) => m.text),
    ];
    return fold(search.join(" ")).includes(fold(query.trim()));
  });
  const current = dialog ? leads.find((item) => item.id === dialog.id) : (shown.find((item) => item.id === selected) ?? shown[0]);
  const selection = current?.id;
  const lead = current && { ...current, ...drafts[current.id] };
  const open = (next: Panel | null) => setDialog(next && selection ? { id: selection, panel: next } : null);

  function update(changes: Partial<Draft>) {
    if (!lead) return;
    setDrafts((previous) => ({ ...previous, [lead.id]: { ...previous[lead.id], ...changes } }));
  }

  function run(kind: Parameters<typeof act>[0]["kind"], days?: 1 | 2, hours?: string, message?: string) {
    if (!lead || pending) return;
    start(async () => {
      const field = kind === "note" ? "note" : "draft";
      const error = await act({
        id: lead.id,
        revision: lead.revision,
        kind,
        before: days,
        hours,
        offerId: lead.offer?.id,
        text: kind === "note" || kind === "reply" ? lead[field] : message,
      });
      if (typeof error === "string") {
        toast.error(error);
        return;
      }
      if (kind === "days") {
        toast.success("Nastavitev shranjena");
        return;
      }
      if (kind === "note" || kind === "reply") update({ [field]: "" });
      setFilter("Vsi");
      if (["confirmed", "busy", "decline"].includes(kind)) setMobileThread(false);
      setQuery("");
      setSelected(lead.id);
      open(null);
      if (error?.form === "failed") toast.warning("Rezervacija je potrjena. Preveri dostavo obrazca in ga po potrebi pošlji ročno.");
      else if (error?.form === "sent") toast.success("Rezervacija je potrjena. Obrazec za ozadje in okvir je poslan.");
      else if (kind === "decline") toast.success("Povpraševanje zavrnjeno brez pošiljanja.");
      else if (kind === "busy") toast.success("Odgovor poslan in povpraševanje zavrnjeno.");
      else toast.success(["reply", "offer", "reminder"].includes(kind) ? "Sporočilo poslano" : "Shranjeno");
    });
  }

  const context = { before, open, pending, enabled: inbox.enabled, reminders: inbox.enabled && inbox.imap && inbox.cron };
  const showThread = mobileThread && !!lead;
  return (
    <main className="flex h-[calc(100dvh-96px)] min-h-[480px] flex-col gap-4 sm:h-[calc(100dvh-104px)] lg:h-[calc(100dvh-52px)] lg:gap-5">
      <PageHeader
        className={cn("items-center gap-1 border-0 pb-0", showThread && "max-md:hidden")}
        title="Pogovori"
        subtitle={`Skupaj ${leads.length} · ${!inbox.enabled ? "Pošiljanje izklopljeno" : !inbox.imap ? "Prejem pošte ni povezan" : inbox.lastSync ? "Zadnja sinhronizacija " + inbox.lastSync : "Čakam na sinhronizacijo"}`}
        action={
          <button
            disabled={!lead}
            className={cn(secondary, "px-3 sm:px-4")}
            onClick={() => open("rules")}
            aria-label="Avtomatizacija"
          >
            <SlidersHorizontal className="size-4" />
            <span className="hidden sm:inline">Avtomatizacija</span>
          </button>
        }
      />
      <div className="flex min-h-0 flex-1 overflow-hidden rounded-[20px] border border-adm-line bg-adm-card">
        <aside
          aria-label="Seznam pogovorov"
          className={cn(
            "min-h-0 w-full shrink-0 flex-col md:flex md:w-[262px] md:border-r md:border-adm-line min-[1360px]:w-[304px] 2xl:w-[325px]",
            showThread ? "hidden" : "flex",
          )}
        >
          <div className="border-b border-adm-line px-3 pt-4 xl:px-4">
            <div className="flex items-center gap-2 rounded-xl border border-adm-line bg-adm-hover px-3 focus-within:ring-2 focus-within:ring-adm-ring">
              <Search className="size-4 shrink-0 text-adm-muted" />
              <input
                aria-label="Išči po pogovorih"
                placeholder="Išči po pogovorih …"
                className="h-10 min-w-0 flex-1 bg-transparent text-sm placeholder:text-adm-muted focus-visible:!outline-none"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
              />
              {query && (
                <button aria-label="Počisti iskanje" onClick={() => setQuery("")}>
                  <X className="size-4" />
                </button>
              )}
            </div>
            <div className="mt-1 flex justify-between gap-1" role="group" aria-label="Filtriraj pogovore">
              {filters.map((item) => (
                <button
                  key={item}
                  aria-pressed={filter === item}
                  onClick={() => setFilter(filter === item ? "Vsi" : item)}
                  className={cn(
                    "-mb-px flex min-h-12 items-center gap-1 whitespace-nowrap border-b-2 border-transparent text-xs font-medium text-adm-muted transition-colors hover:text-adm-accent min-[1360px]:text-[13px]",
                    filter === item && "border-adm-accent font-semibold text-adm-accent",
                  )}
                >
                  {item}
                  <span className={cn("rounded-full px-1.5 text-[11px]", item === "Za pregled" ? "bg-adm-no text-adm-no-fg" : "bg-adm-sand text-adm-muted")}>
                    {groups[item].length}
                  </span>
                </button>
              ))}
            </div>
          </div>
          <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain p-2">
            {shown.map((item) => (
              <button
                key={item.id}
                aria-current={item === current}
                onClick={() => {
                  setSelected(item.id);
                  setMobileThread(true);
                }}
                className={cn(
                  "flex w-full items-start gap-2.5 rounded-[14px] px-2.5 py-3.5 text-left transition-colors hover:bg-adm-hover xl:gap-3 xl:px-3",
                  item === current && "md:bg-adm-hi md:hover:bg-adm-hi",
                )}
              >
                <Avatar lead={item} />
                <span className="flex min-w-0 flex-1 flex-col gap-1">
                  <span className="flex items-center justify-between gap-1">
                    <span className="truncate font-semibold">{item.name}</span>
                    <span className="shrink-0 text-xs tabular text-adm-muted">{item.time}</span>
                  </span>
                  <span className="truncate text-[13px] text-adm-muted">
                    {item.occasion} · {item.location?.city ?? "Brez lokacije"}
                  </span>
                  <span className="mb-1 truncate text-[13px] text-adm-muted">{item.messages.at(-1)?.text}</span>
                  <StatusLabel status={item.status} />
                </span>
              </button>
            ))}
            {!shown.length && (
              <div className="px-3 py-8 text-center text-sm text-adm-muted">
                <p>Ni pogovorov za ta izbor.</p>
                <button
                  className="mt-2 font-semibold text-adm-accent hover:underline"
                  onClick={() => {
                    setFilter("Vsi");
                    setQuery("");
                  }}
                >
                  Počisti filtre
                </button>
              </div>
            )}
          </div>
        </aside>
        {lead ? (
          <>
            <div className={cn("min-w-0 flex-1 md:block", !showThread && "hidden")}>
              <Thread
                {...context} lead={lead}
                mobileThread={mobileThread}
                back={() => setMobileThread(false)}
                send={() => run(lead.writingNote ? "note" : "reply")}
                update={update}
              />
            </div>
            <aside
              aria-label="Podrobnosti dogodka"
              className="hidden w-[244px] shrink-0 overflow-y-auto overscroll-contain border-l border-adm-line bg-adm-hover px-5 py-6 xl:block 2xl:w-[270px]"
            >
              <Details {...context} lead={lead} />
            </aside>
          </>
        ) : (
          <div className="hidden flex-1 place-items-center text-adm-muted md:grid">Ni izbranega pogovora</div>
        )}
      </div>
      {panel === "generate" && lead && (
        <OfferDialog
          inquiry={lead.inquiry}
          onClose={() => {
            open(null);
            router.refresh();
          }}
        />
      )}
      {panel && panel !== "generate" && lead && (
        <ConversationPanel
          key={lead.id + "-" + panel + "-" + lead.revision}
          {...context} lead={lead}
          panel={panel}
          run={run}
          sync={() =>
            start(async () => {
              const success = await syncConversations(true);
              if (!success) toast.error("Prejem pošte ni uspel. Preveri nastavitve IMAP.");
              else toast.success("Pošta osvežena");
              router.refresh();
            })
          }
        />
      )}
    </main>
  );
}
