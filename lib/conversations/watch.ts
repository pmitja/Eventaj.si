import { sql } from "@/lib/db";
import { getSlovenianDateString } from "@/lib/slovenian-date";
import { syncMailbox } from "./imap";

export function watchReplies() {
  const local = globalThis as typeof globalThis & { eventajWatching?: boolean };
  if (local.eventajWatching || !process.env.IMAP_PASSWORD || process.env.CONVERSATIONS_SEND !== "true") return;
  local.eventajWatching = true;
  console.info("Eventaj local inbox watcher enabled");
  let nextDueCheck = 0;
  async function poll() {
    try {
      const active = (await sql()`SELECT 1 FROM conversations c JOIN inquiries i ON i.id=c.inquiry_id
        LEFT JOIN offers o ON o.id=c.offer_id
        WHERE c.automation_date >= ${getSlovenianDateString()} AND i.status='new'
          AND (c.state IN ('queued','processing','sending') OR c.dialogue IS NOT NULL OR c.pending_reply_id IS NOT NULL OR
            (o.sent_at IS NOT NULL AND o.options->>'validUntil' >= ${getSlovenianDateString()})) LIMIT 1`) as unknown[];
      if (active.length) {
        const due = Date.now() >= nextDueCheck;
        if (due) nextDueCheck = Date.now() + 60_000;
        let checked = false;
        try {
          await syncMailbox(due);
          checked = true;
        } finally {
          if (due) {
            const { runDue } = await import("./automation");
            await runDue(checked);
          }
        }
      }
    } catch (error) {
      console.error("Local inbox sync failed", error instanceof Error ? error.name : "error");
    } finally {
      setTimeout(poll, 15000).unref();
    }
  }
  void poll();
}
