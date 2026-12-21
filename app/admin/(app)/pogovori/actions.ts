"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireAdminAction } from "@/lib/admin-auth";
import { audit } from "@/lib/audit";
import { sql } from "@/lib/db";
import { syncMailbox } from "@/lib/conversations/imap";
import { ensureThread, sendMessage } from "@/lib/conversations/send";
import { changeInquiryStatus } from "../actions";

export async function knowledge() {
  await requireAdminAction();
  return await sql()`SELECT id,body FROM conversation_knowledge ORDER BY id DESC` as { id: number; body: string }[];
}

export async function changeKnowledge(id: number, previous: string, value: string | null) {
  await requireAdminAction();
  z.number().int().positive().parse(id);
  const db = sql();
  const changed = value === null
    ? await db`DELETE FROM conversation_knowledge WHERE id=${id} AND body=${previous} RETURNING id`
    : await db`UPDATE conversation_knowledge SET body=${z.string().trim().min(1).max(400).parse(value)}
        WHERE id=${id} AND body=${previous} RETURNING id`;
  return Array.isArray(changed) && changed.length > 0;
}

const schema = z.object({
  id: z.number().int().positive(),
  revision: z.number().int().nonnegative(),
  kind: z.enum(["offer", "reminder", "reply", "busy", "decline", "note", "pause", "days", "confirmed", "unlock"]),
  offerId: z.number().int().positive().optional(),
  hours: z.string().regex(/^[234]$/).optional(),
  text: z.string().trim().min(1).max(10000).optional(),
  before: z.union([z.literal(1), z.literal(2)]).optional(),
});

export async function syncConversations(force = false) {
  await requireAdminAction();
  try {
    await syncMailbox(force);
    return true;
  } catch {
    return false;
  }
}

export async function act(request: z.input<typeof schema>) {
  await requireAdminAction();
  const input = schema.parse(request);
  const { id, revision, kind, text, before } = input;
  const db = sql();
  try {
    if (kind === "days" && before) {
      await db`UPDATE conversation_settings SET reminder_days=${before}`;
    } else if (kind === "note" && text) {
      await db`INSERT INTO conversation_messages(inquiry_id,kind,body) VALUES(${id},'note',${text})`;
    } else if (kind === "pause" || kind === "unlock") {
      const result = (await db`UPDATE conversations SET revision=revision+1, updated_at=now(),
        paused=NOT paused, state=CASE WHEN state='uncertain' THEN 'manual' ELSE state END, reason=''
        WHERE inquiry_id=${id} AND revision=${revision} AND state=${kind === "pause" ? "open" : "uncertain"} RETURNING inquiry_id`) as unknown[];
      if (!result.length) return "Pogovor se je spremenil. Osveži stran.";
    } else if (kind === "decline") {
      await ensureThread(id);
      const closed = (await db`WITH eligible AS (
        SELECT i.id FROM inquiries i JOIN conversations c ON c.inquiry_id=i.id
        WHERE i.id=${id} AND i.status='new' AND c.revision=${revision}
          AND c.state NOT IN ('sending','uncertain','processing','queued')
        FOR UPDATE OF c,i
      ), rejected AS (
        UPDATE inquiries SET status='declined' WHERE id IN (SELECT id FROM eligible) RETURNING id
      )
      UPDATE conversations SET state='manual',paused=true,revision=revision+1,updated_at=now(),
        pending_reply_id=NULL,dialogue=NULL,reason='',waiting_for=NULL
        WHERE inquiry_id IN (SELECT id FROM rejected) RETURNING inquiry_id`) as unknown[];
      if (!closed.length) return "Pogovor se je spremenil. Preveri zadnja sporočila.";
      await audit({action:"update",area:"inquiries",entity:"inquiry",entityId:id,
        summary:`Povpraševanje #${id} zavrnjeno brez pošiljanja.`});
    } else if (kind === "confirmed") {
      await ensureThread(id);
      // Only accept a choice on the latest sent offer, before the existing booking workflow reads it.
      const hours = input.hours ?? null;
      const result = (await db`WITH claimed AS (
        UPDATE conversations c SET revision=revision+1, state='manual',paused=true,
          pending_reply_id=NULL, dialogue=NULL, reason='', updated_at=now()
        FROM inquiries i JOIN offers o ON o.inquiry_id=i.id
        WHERE c.inquiry_id=i.id AND i.id=${id} AND i.status='new' AND c.revision=${revision}
          AND c.state NOT IN ('sending','uncertain','processing','queued')
          AND o.id=${input.offerId ?? null} AND o.sent_at IS NOT NULL
          AND o.id=(SELECT max(id) FROM offers WHERE inquiry_id=i.id)
          AND CASE WHEN o.options->>'compareHours' IN ('2','3','4') AND o.options->>'service' IN ('photo','360','combo')
            THEN ${hours}::text IN (o.options->>'hours',o.options->>'compareHours')
              AND jsonb_typeof(o.options->'variants'->1->'total')='number'
            ELSE ${hours}::text IS NULL END
        RETURNING c.inquiry_id,o.id AS offer_id
      )
      UPDATE inquiries i SET form_data=CASE WHEN ${hours}::text IS NULL THEN i.form_data ELSE
        i.form_data || jsonb_build_object('hours',${hours}::text,'selectedOfferId',claimed.offer_id)
        || CASE WHEN i.form_data->>'type'='basic' AND ${hours}::text IN ('3','4')
          AND coalesce(i.form_data->>'albumSize','')='' THEN '{"albumSize":"small"}'::jsonb ELSE '{}'::jsonb END END
      FROM claimed WHERE i.id=claimed.inquiry_id AND i.status='new' RETURNING i.id`) as unknown[];
      if (!result.length) return "Pogovor se je spremenil. Preveri zadnja sporočila.";
      const changed = await changeInquiryStatus(id, "confirmed");
      if (!changed.ok) return changed.error;
      return { form: changed.value };
    } else if (kind === "offer" || kind === "busy" || kind === "reminder" || kind === "reply") {
      await sendMessage({ id, revision, kind, text, offerId: input.offerId });
    } else return "Manjkajo podatki.";
    return null;
  } catch (error) {
    return error instanceof Error && !("code" in error) ? error.message : "Dejanja ni bilo mogoče dokončati. Preveri pogovor.";
  } finally {
    revalidatePath("/admin", "layout");
  }
}
