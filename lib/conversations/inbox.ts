import { sql } from "@/lib/db";
import { listInquiries } from "@/lib/db/inquiries";
import { offerServiceLabel, serviceForInquiry } from "@/lib/offers/services";
import { formatNumericSlovenianDate, getSlovenianDateString, toDateKey } from "@/lib/slovenian-date";
import { formatEur, type OfferItem } from "@/lib/offers/pricing";
import { declineText, mailEnabled, reminderText } from "./mail";
import { withWrittenRequest } from "./written-confirmation";
import { displayReply } from "./display-reply";
import { automationAllowed } from "./rollout";

type Row = {
  id: number;
  state:
    | "open"
    | "waiting"
    | "review"
    | "busy"
    | "reminded"
    | "answered"
    | "manual"
    | "sending"
    | "processing"
    | "queued"
    | "uncertain"
    | null;
  reason: string | null;
  revision: number | null;
  paused: boolean;
  enrolled: boolean;
  offer_id: number | null;
  selected_hours: string | null;
  latest: {
    id: number;
    number: string;
    total: number;
    choices: { hours: string; total: number }[] | null;
    sent: boolean;
    expires: string;
    items: OfferItem[];
    body: string;
    notes: string[];
  } | null;
};
type Entry = {
  inquiry_id: number;
  kind: "automatic" | "customer" | "team" | "note";
  body: string;
  created_at: Date;
  offer_id: number | null;
};

const stamp = (value: string | Date) =>
  new Date(value).toLocaleString("sl-SI", {
    timeZone: "Europe/Ljubljana",
    day: "numeric",
    month: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });

export async function getInbox() {
  const db = sql();
  const [inquiries, rows, entries, settings] = await Promise.all([
    listInquiries(),
    db`SELECT i.id,c.state,c.revision,c.reason,c.paused,c.offer_id,c.automation_date IS NOT NULL AS enrolled,
      CASE WHEN c.state='waiting' AND c.dialogue->'confirmationFor'->>'offerId'=c.offer_id::text
        THEN c.dialogue->'confirmationFor'->>'hours' END AS selected_hours,
      (SELECT json_build_object('id',o.id,'number',o.number,'total',coalesce((choice.variant->>'total')::numeric,o.total),'sent',o.sent_at IS NOT NULL,
        'expires',o.options->>'validUntil','items',coalesce(choice.variant->'items',o.items),'body',o.content->>'spremno_besedilo_emaila',
        'choices',CASE WHEN o.options->>'compareHours' IN ('2','3','4') AND o.options->>'service' IN ('photo','360','combo')
          THEN json_build_array(
            json_build_object('hours',o.options->>'hours','total',o.total),
            json_build_object('hours',o.options->>'compareHours','total',o.options->'variants'->1->'total')
          ) END,
        'notes',o.content->'opombe_za_pregled') FROM offers o
        CROSS JOIN LATERAL (SELECT CASE WHEN c.state='waiting' AND o.id=c.offer_id
          AND c.dialogue->'confirmationFor'->>'offerId'=o.id::text
          AND c.dialogue->'confirmationFor'->>'hours'=o.options->>'compareHours'
          THEN o.options->'variants'->1 END AS variant) choice
        WHERE o.inquiry_id=i.id ORDER BY o.id DESC LIMIT 1) AS latest
      FROM inquiries i LEFT JOIN conversations c ON c.inquiry_id=i.id` as unknown as Promise<Row[]>,
    db`SELECT inquiry_id,kind,body,created_at,offer_id FROM conversation_messages ORDER BY created_at,id` as unknown as Promise<
      Entry[]
    >,
    db`SELECT reminder_days,last_sync,COALESCE(last_sync > now()-interval '15 minutes',false) AS synced FROM conversation_settings` as unknown as Promise<
      { reminder_days: number; last_sync: Date | null; synced: boolean }[]
    >,
  ]);
  const today = getSlovenianDateString();
  const byId = new Map(rows.map((row) => [row.id, row]));
  const leads = inquiries
    .flatMap((inquiry) => {
      const { id, formData: data, offers } = inquiry;
      const c = byId.get(id);
      if (!c) return [];
      const latest = c.latest;
      const offer = latest && {
        ...latest,
        notes: latest.notes ?? [],
        total: formatEur(Number(latest.total)),
        expires: formatNumericSlovenianDate(latest.expires || ""),
      };
      const date = toDateKey(data.date);
      const service = serviceForInquiry(data);
      const label = service ? offerServiceLabel(service) : "Oprema";
      const hours = c.selected_hours || data.hours;
      const slot =
        [data.startTime, hours && (/^\d+$/.test(hours) ? hours + " h" : hours)].filter(Boolean).join(" · ") ||
        "Po dogovoru";
      const eventDate = date ? formatNumericSlovenianDate(date) : "Brez datuma";
      const question =
        [
          data.message,
          data.equipmentSummary,
          data.fulfillment,
          data.guests && "Gostov: " + data.guests,
          data.albumSize &&
            `Album: ${data.albumSize === "large" ? "veliki" : "mali"}${data.albumColor ? (data.albumColor === "white" ? ", bel" : ", črn") : ""}`,
        ]
          .filter(Boolean)
          .join("\n") || [label, eventDate, slot, data.location].filter(Boolean).join(" · ");
      const thread = entries.filter((entry) => entry.inquiry_id === id);
      const messages = [
        { from: "form" as const, text: question, time: stamp(inquiry.createdAt), offer: undefined },
        ...thread.map((m) => ({
          from: m.kind,
          text: m.kind === "customer" ? displayReply(m.body) : m.body,
          time: stamp(m.created_at),
          offer: offers.find((o) => o.id === m.offer_id),
        })),
      ];
      const active = inquiry.status === "new";
      const expired = !!latest && (!latest.expires || latest.expires < today || !date || date < today);
      const status =
        c.state === "uncertain" || c.state === "sending" || c.state === "answered"
          ? c.state
          : inquiry.status === "confirmed"
            ? ("confirmed" as const)
            : !active
              ? c.state === "busy"
                ? ("busy" as const)
                : ("declined" as const)
              : c.state === "open" && (expired || !latest?.sent || latest.id !== c.offer_id)
                ? ("manual" as const)
                : (c.state ?? (latest?.sent ? ("manual" as const) : ("review" as const)));
      const updated = Math.max(Date.parse(inquiry.createdAt), new Date(thread.at(-1)?.created_at ?? 0).getTime());
      const time = new Date(updated).toLocaleString("sl-SI", {
        timeZone: "Europe/Ljubljana",
        ...(getSlovenianDateString(new Date(updated)) === today
          ? { hour: "2-digit", minute: "2-digit" }
          : { day: "numeric", month: "numeric" }),
      });
      return [
        {
          id,
          status,
          active,
          expired,
          updated,
          time,
          name: data.name || "Brez imena",
          email: data.email,
          occasion: data.eventType || label,
          eventDate,
          slot,
          location: data.location ? { city: data.location } : null,
          label,
          qr: data.qrGallery,
          offer,
          messages,
          paused: c.paused,
          revision: c.revision ?? 0,
          reason: c.reason || (c.selected_hours ? "Čakamo na pisno potrditev izbrane možnosti (" + c.selected_hours + " h)."
            : status === "review" && !c.enrolled && !latest && data.source !== "manual"
              ? !mailEnabled() ? "Samodejno pošiljanje je izključeno."
                : !automationAllowed(data.email, inquiry.createdAt) ? "Povpraševanje ni vključeno v samodejno obdelavo. Preveri datum oddaje in omejitev testnih naslovov."
                : "Povpraševanje ob oddaji ni bilo vključeno v samodejno obdelavo. Preveri datum dogodka in pripravi ponudbo."
              : status === "review" ? "Preveri povpraševanje in pripravi ponudbo." : ""),
          autoForm:
            c.enrolled &&
            (data.type === "basic" || data.type === "both") &&
            !inquiry.eventDetails?.emailedAt &&
            !inquiry.eventDetails?.submittedAt,
          offerText: latest?.body && !latest.sent ? withWrittenRequest(latest.body) : latest?.body || "",
          busyText: date ? declineText(date) : "",
          reminder: latest?.expires ? reminderText(latest.expires) : "",
          validUntil: latest?.expires,
          inquiry: { ...inquiry, eventDetails: null },
          canGenerate: !!service,
          draft: "",
          note: "",
          writingNote: false,
        },
      ];
    })
    .sort((a, b) => b.updated - a.updated);
  return {
    leads,
    before: settings[0].reminder_days,
    synced: settings[0].synced,
    lastSync: settings[0].last_sync ? stamp(settings[0].last_sync) : null,
    enabled: mailEnabled() && !!process.env.RESEND_API_KEY,
    imap: !!process.env.IMAP_PASSWORD,
    cron: !!process.env.CRON_SECRET || (process.env.NODE_ENV === "development" && process.env.LOCAL_INBOX_WATCH === "true"),
  };
}

export type Inbox = Awaited<ReturnType<typeof getInbox>>;
export type Lead = Inbox["leads"][number];
export type Message = Lead["messages"][number];
export type Status = Lead["status"];
