import { ImapFlow } from "imapflow";
import PostalMime from "postal-mime";
import { sql } from "@/lib/db";

export function threadId(subject: string) {
  const match = subject.match(/\[P-(\d{1,9})\]/i);
  return match ? Number(match[1]) : null;
}

type Candidate = { id: number; email: string; created_at: Date };

// Read only INBOX. Inspect envelopes first and download a body only for a
// matching inquiry. Never assign arbitrary messages solely by sender address.
export async function syncMailbox(force = false, defer?: (task: () => Promise<void>) => void) {
  const pass = process.env.IMAP_PASSWORD;
  if (!pass) throw new Error("Manjka IMAP_PASSWORD.");
  const db = sql();
  const [settings] = (await db`SELECT last_sync FROM conversation_settings`) as { last_sync: Date | null }[];
  const now = new Date();
  const previous = settings.last_sync?.getTime();
  if (!force && previous && now.getTime() - previous < 12000) return;
  const since = new Date((previous ?? now.getTime() - 30 * 86400000) - 86400000);
  const client = new ImapFlow({
    host: process.env.IMAP_HOST || "mail.eventaj.si",
    port: 993,
    secure: true,
    auth: { user: "info@eventaj.si", pass },
    logger: false,
    disableAutoIdle: true,
    connectionTimeout: 10000,
    greetingTimeout: 10000,
    socketTimeout: 30000,
  });
  client.on("error", () => console.error("IMAP connection failed"));
  try {
    await client.connect();
    const box = await client.mailboxOpen("INBOX", { readOnly: true });
    const leads = (await db`SELECT id, lower(trim(form_data->>'email')) AS email, created_at FROM inquiries`) as Candidate[];
    const offers = (await db`SELECT number,inquiry_id FROM offers WHERE sent_at IS NOT NULL`) as {
      number: string;
      inquiry_id: number;
    }[];
    const byNumber = new Map(offers.map((o) => [o.number, o.inquiry_id]));
    const ids = await client.search({ since, or: [{ subject: "[P-" }, { subject: "ponudba" }] }, { uid: true });
    if (!ids) throw new Error("IMAP search failed.");
    if (ids.length) {
      const headers = await client.fetchAll(ids, { envelope: true, size: true, internalDate: true }, { uid: true });
      const known = (await db`SELECT provider_id FROM conversation_messages WHERE kind='customer'`) as { provider_id: string }[];
      const seen = new Set(known.map((row) => row.provider_id));
      for (const header of headers.sort((a, b) => a.uid - b.uid)) {
        const envelope = header.envelope;
        const subject = envelope?.subject ?? "";
        const number = subject.match(/\bponudba\s+(?:št\.?\s*|#)?(\d{4}-\d+)\b/i)?.[1];
        const id = threadId(subject) ?? (number && byNumber.get(number));
        const from = envelope?.from?.[0]?.address?.toLowerCase();
        const lead = leads.find((item) => item.id === id && item.email === from);
        const received = new Date(header.internalDate ?? now);
        if (!lead || received < lead.created_at) continue;
        const key = envelope?.messageId || `imap:${box.uidValidity}:${header.uid}`;
        if (seen.has(key)) continue;
        let text = "Sporočilo s prilogo ali brez besedila. Preveri nabiralnik info@eventaj.si.";
        let direct = false;
        if ((header.size ?? 0) <= 5_000_000) {
          const message = await client.fetchOne(header.uid, { source: true }, { uid: true });
          if (!message || !message.source) throw new Error("IMAP body unavailable.");
          const parsed = await PostalMime.parse(message.source);
          const content = parsed.text?.trim().replaceAll("\0", "").slice(0, 20000);
          direct =
            !!content &&
            content.length < 20000 &&
            !parsed.attachments.some((a) => !a.contentId) &&
            !parsed.headers.some(
              (h) =>
                (h.key === "auto-submitted" && h.value.toLowerCase() !== "no") ||
                ["x-autoreply", "x-autorespond", "list-id"].includes(h.key),
            ) &&
            !/^(?:fw|fwd|posr|samodejni odgovor|automatic reply):/i.test(subject) &&
            !parsed.headers.some((h) => h.key === "authentication-results" && /\bdmarc=fail\b/i.test(h.value));
          if (content) text = content;
          if (parsed.attachments.some((a) => !a.contentId)) text += "\n\n[Priloga je v nabiralniku info@eventaj.si.]";
        }
        await db`WITH added AS (
          INSERT INTO conversation_messages(inquiry_id,kind,provider_id,body,created_at)
          VALUES (${lead.id},'customer',${key},${text},${received.toISOString()})
          ON CONFLICT (provider_id) DO NOTHING RETURNING inquiry_id,id
        )
        INSERT INTO conversations (inquiry_id,state,revision,pending_reply_id) SELECT inquiry_id,'answered',1,NULL::integer FROM added
        ON CONFLICT (inquiry_id) DO UPDATE SET revision=conversations.revision+1,
          state=CASE WHEN conversations.state='uncertain' THEN 'uncertain' ELSE 'answered' END,
          pending_reply_id=CASE WHEN ${direct} AND conversations.automation_date IS NOT NULL
            AND conversations.state IN ('open','reminded','manual','answered','review','waiting')
            AND NOT (conversations.state='open' AND conversations.paused)
            -- A manual mailbox reply can precede this delayed IMAP import.
            AND NOT EXISTS (SELECT 1 FROM mailbox_sends WHERE parent=${key} AND sent_at IS NOT NULL)
            AND ((conversations.offer_id IS NULL AND conversations.dialogue IS NOT NULL AND ${!number}
              AND EXISTS(SELECT 1 FROM conversation_messages m WHERE m.inquiry_id=conversations.inquiry_id
                AND m.kind='automatic' AND m.created_at <= ${received.toISOString()}::timestamptz))
            OR EXISTS (SELECT 1 FROM offers o JOIN inquiries i ON i.id=o.inquiry_id
              WHERE o.id=conversations.offer_id AND i.id=conversations.inquiry_id AND i.status='new'
              AND o.sent_at <= ${received.toISOString()}::timestamptz
              AND (o.number=${number ?? null} OR (${!number} AND
                (SELECT count(*) FROM offers WHERE inquiry_id=i.id AND sent_at IS NOT NULL)=1))))
            THEN (SELECT id FROM added) ELSE NULL END,
          updated_at=now(), paused=true`;
      }
    }
    await db`UPDATE conversation_settings SET last_sync=GREATEST(last_sync,${now.toISOString()}::timestamptz)`;
  } finally {
    await client.logout().catch(() => client.close());
  }
  // Process only after importing the full batch, including any later change or withdrawal.
  const handleReplies = async () => {
    const { processReplies } = await import("./confirm");
    await processReplies();
  };
  if (defer) defer(handleReplies);
  else await handleReplies();
}
