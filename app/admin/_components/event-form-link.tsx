"use client";

import { Check, Clock, ExternalLink, FileText, Link2 } from "lucide-react";
import { useState, useTransition } from "react";
import { toast } from "sonner";
import { createEventFormLink } from "../(app)/poslovanje/actions";
import type { EventDetailsRequest } from "@/lib/db/event-details";
import { cn } from "@/lib/utils";
import { formatReceived } from "./format-received";

type Props = { eventId: number; request: EventDetailsRequest | null };

// The event-details form for a Dogodki row: copying the link makes it the first time. A row made from
// an inquiry shares the inquiry's form; a row typed in by hand gets its own.
function useFormLink(eventId: number, request: EventDetailsRequest | null) {
  const [pending, startTransition] = useTransition();
  const [created, setCreated] = useState<string | null>(null);
  const token = request?.token ?? created;

  async function copy(url: string) {
    try {
      await navigator.clipboard.writeText(url);
      toast.success("Povezava do obrazca je kopirana");
    } catch {
      // Clipboard can be refused after an awaited server call; let the admin copy it by hand.
      window.prompt("Kopirajte povezavo do obrazca:", url);
    }
  }

  function copyLink() {
    const url = (value: string) => `${window.location.origin}/podatki/${value}`;
    if (token) return void copy(url(token));
    startTransition(async () => {
      const result = await createEventFormLink(eventId);
      if (!result.ok) return void toast.error(result.error);
      setCreated(result.value);
      await copy(url(result.value));
    });
  }

  return { token, pending, copyLink };
}

// Compact, for the Obrazec column in Dogodki.
export function EventFormCell({ eventId, request }: Props) {
  const { token, pending, copyLink } = useFormLink(eventId, request);
  const files = request?.files.length ?? 0;
  return (
    <div className="flex h-[44px] w-full items-center">
      <button
        type="button"
        onClick={copyLink}
        disabled={pending}
        title="Kopiraj povezavo do obrazca za ozadje, okvir in album"
        className={cn(
          "flex h-full min-w-0 flex-1 items-center gap-1.5 px-2.5 text-left outline-none transition-colors hover:bg-adm-card/70 focus-visible:bg-adm-card sm:px-3.5",
          pending && "opacity-60",
        )}
      >
        {request?.submittedAt ? (
          <>
            <Check className="size-3.5 shrink-0 text-adm-accent" />
            <span className="truncate">izpolnjen{files ? ` · ${files} prim.` : ""}</span>
          </>
        ) : token ? (
          <>
            <Clock className="size-3.5 shrink-0 text-adm-muted" />
            <span className="truncate">čaka</span>
          </>
        ) : (
          <>
            <Link2 className="size-3.5 shrink-0 text-adm-muted" />
            <span className="truncate text-adm-muted">{pending ? "Ustvarjam ..." : "Kopiraj povezavo"}</span>
          </>
        )}
      </button>
      {token && (
        <a
          href={`/podatki/${token}`}
          target="_blank"
          rel="noreferrer"
          title="Odpri obrazec"
          aria-label="Odpri obrazec"
          className="grid h-full w-9 shrink-0 place-items-center text-adm-muted transition-colors hover:bg-adm-card/70 hover:text-adm-ink"
        >
          <ExternalLink className="size-3.5" />
        </a>
      )}
    </div>
  );
}

const outlineButton =
  "flex items-center gap-1.5 rounded-full border border-adm-soft px-3 py-1 transition-colors hover:border-adm-ink disabled:opacity-50";

// For the event dialog in Koledar: state, link buttons and the examples the customer uploaded.
export function EventFormSection({ eventId, request }: Props) {
  const { token, pending, copyLink } = useFormLink(eventId, request);
  return (
    <div className="flex flex-col gap-2">
      <span className="text-[11px] font-semibold uppercase tracking-[.06em] text-adm-sub">Obrazec za dogodek</span>
      <span className="flex items-center gap-2 text-adm-muted">
        {request?.submittedAt ? (
          <>
            <Check className="size-4 text-adm-accent" />
            <span className="text-adm-ink">Izpolnjen {formatReceived(request.submittedAt)}</span>
          </>
        ) : token ? (
          <>
            <Clock className="size-4" />
            Povezava ustvarjena{request ? ` ${formatReceived(request.sentAt)}` : ""} · čaka na odgovor
          </>
        ) : (
          "Povezava še ni ustvarjena."
        )}
      </span>
      <div className="flex flex-wrap gap-2">
        <button type="button" onClick={copyLink} disabled={pending} className={outlineButton}>
          <Link2 className="size-3.5" />
          {pending ? "Ustvarjam ..." : "Kopiraj povezavo"}
        </button>
        {token && (
          <a href={`/podatki/${token}`} target="_blank" rel="noreferrer" className={outlineButton}>
            <ExternalLink className="size-3.5" />
            Odpri obrazec
          </a>
        )}
      </div>
      {token && request && request.files.length > 0 && (
        <ul className="m-0 flex list-none flex-wrap gap-2 p-0">
          {request.files.map((file) => {
            const url = `/podatki/${token}/primeri/${file.id}`;
            return (
              <li key={file.id}>
                <a
                  href={url}
                  target="_blank"
                  rel="noreferrer"
                  title={file.name}
                  className="block size-16 overflow-hidden rounded-lg border border-adm-line bg-adm-side"
                >
                  {file.contentType.startsWith("image/") ? (
                    // eslint-disable-next-line @next/next/no-img-element -- private, token-gated file
                    <img src={url} alt={file.name} loading="lazy" className="size-full object-cover" />
                  ) : (
                    <span className="grid size-full place-items-center">
                      <FileText className="size-5 text-adm-muted" />
                    </span>
                  )}
                </a>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
