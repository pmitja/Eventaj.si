import { z } from "zod";
import { automationAllowed } from "./rollout";
import { audit, SYSTEM_ACTOR } from "@/lib/audit";
import { sql } from "@/lib/db";
import { getInquiry } from "@/lib/db/inquiries";
import { getOffer } from "@/lib/db/offers";
import { getSlovenianDateString, toDateKey } from "@/lib/slovenian-date";
import type { Dialogue } from "./dialogue";
import { checkCalendar } from "./schedule";
import { withWrittenRequest } from "./written-confirmation";
import { buildMail, declineText, deliver, mailEnabled, reminderText, timingText } from "./mail";

export type SendRequest = {
  id: number;
  revision: number;
  kind: "offer" | "busy" | "reminder" | "timing" | "reply" | "assistant";
  dialogue?: Dialogue;
  offerId?: number;
  text?: string;
  telegramRecipient?: string;
};

export async function ensureThread(id: number) {
  await sql()`INSERT INTO conversations (inquiry_id) VALUES (${id}) ON CONFLICT DO NOTHING`;
}

export async function sendMessage(input: SendRequest, automatic = false, extraHours = 0) {
  const { id, revision, kind, offerId } = input;
  if (!mailEnabled() || !process.env.RESEND_API_KEY) throw new Error("Pošiljanje v tem okolju ni omogočeno.");
  const db = sql();
  const inquiry = await getInquiry(id);
  if (input.telegramRecipient && (kind !== "reply" || inquiry?.formData.email !== input.telegramRecipient))
    throw new Error("Prejemnik se je spremenil.");
  if (automatic && inquiry && !automationAllowed(inquiry.formData.email, inquiry.createdAt))
    throw new Error("Samodejno pošiljanje za to povpraševanje ni omogočeno.");
  if (!inquiry || !z.email().safeParse(inquiry.formData.email).success) throw new Error("Manjka veljaven e-naslov.");
  const date = toDateKey(inquiry.formData.date);
  const today = getSlovenianDateString();
  const needsOffer = kind === "offer" || kind === "reminder" || kind === "timing";
  const offer = offerId && needsOffer ? await getOffer(offerId) : null;
  if (needsOffer) {
    if (
      !offer ||
      offer.inquiryId !== id ||
      !offer.options.validUntil ||
      offer.options.validUntil < today ||
      !date ||
      date < today
    )
      throw new Error("Ponudba ne obstaja ali ni več veljavna.");
  }
  const body =
    kind === "offer"
      ? withWrittenRequest(offer!.content.spremno_besedilo_emaila, !!offer!.options.compareHours)
      : kind === "reminder"
        ? reminderText(offer!.options.validUntil)
        : kind === "timing" && date
          ? timingText(date)
          : kind === "busy" && automatic && date
            ? declineText(date)
            : input.text?.trim();
  if (!body) throw new Error("Manjka besedilo sporočila.");
  await ensureThread(id);
  const [last] =
    (await db`SELECT provider_id FROM conversation_messages WHERE inquiry_id=${id} AND kind='customer' ORDER BY id DESC LIMIT 1`) as {
      provider_id: string;
    }[];
  const mail = await buildMail(id, inquiry.formData.email, body, kind === "offer" ? offer! : undefined, last?.provider_id);
  if (offer) mail.subject = `Eventaj.si · Ponudba ${offer.number} [P-${id}]`;
  if (kind === "assistant") {
    if (!automatic || !date || date <= today || !input.dialogue) throw new Error("Preveri pogovor.");
    mail.subject = `Eventaj.si · ${offerId ? "Odgovor na ponudbo" : "Dopolnitev povpraševanja"} [P-${id}]`;
    if (offerId) {
      const current = await getOffer(offerId);
      if (!current || current.inquiryId !== id || current.options.validUntil < today) throw new Error("Preveri ponudbo.");
      mail.subject = `Eventaj.si · Ponudba ${current.number} [P-${id}]`;
    }
  } else if (automatic) {
    const longer = Math.max(0, Number(offer?.options.compareHours || 0) - Number(inquiry.formData.hours));
    const decision = await checkCalendar(inquiry, (offer?.options.extraHours ?? extraHours) + longer);
    if (kind === "busy" ? decision.state !== "busy" : decision.state !== "free")
      throw new Error("Razpored se je spremenil. Preveri termin.");
  }

  // Claim the revision only after the PDF is ready. A reply, pause, reassignment or
  // second click while rendering invalidates it. No external send before this succeeds.
  const [claim] = (await db`
    UPDATE conversations c SET state='sending', updated_at=now(), revision=revision+1
    FROM inquiries i WHERE i.id=c.inquiry_id AND c.inquiry_id=${id} AND c.revision=${revision}
      AND c.state NOT IN ('sending','uncertain')
      AND (${!input.telegramRecipient} OR (i.status='new' AND c.state IN ('review','answered')
        AND i.form_data->>'email'=${input.telegramRecipient ?? null}))
      AND (${kind}='reply' OR ${automatic} OR c.state NOT IN ('queued','processing'))
      AND (${kind}='reply' OR i.status='new')
      AND (${kind} <> 'busy' OR ${automatic} OR i.form_data=${JSON.stringify(inquiry.formData)}::jsonb)
      AND (NOT ${automatic} OR (c.automation_date=${date} AND (NOT c.paused OR (${kind}='assistant' AND c.state='answered')) AND
        (CASE WHEN ${kind}='assistant' THEN c.state IN ('processing','answered') WHEN ${kind}='timing' THEN c.state IN ('open','reminded')
          WHEN ${kind}='reminder' THEN c.state='open' ELSE c.state='processing' END)))
      AND (${kind} <> 'assistant' OR (c.offer_id IS NOT DISTINCT FROM ${offerId ?? null}::int
        AND c.offer_id IS NOT DISTINCT FROM (SELECT max(o.id) FROM offers o WHERE o.inquiry_id=i.id)
        AND i.form_data=${JSON.stringify(inquiry.formData)}::jsonb))
      AND (${kind} <> 'timing' OR (
        ${automatic} AND c.time_requested_at IS NULL AND NULLIF(i.form_data->>'startTime','') IS NULL
        AND c.offer_id=${offerId ?? null} AND c.offer_id=(SELECT id FROM offers WHERE inquiry_id=i.id ORDER BY id DESC LIMIT 1)
        AND EXISTS (SELECT 1 FROM offers WHERE id=c.offer_id AND sent_at IS NOT NULL)
        AND EXISTS (SELECT 1 FROM conversation_messages WHERE inquiry_id=i.id AND kind='automatic' AND offer_id=c.offer_id)
        AND EXISTS (SELECT 1 FROM conversation_settings WHERE last_sync > now()-interval '15 minutes')
        AND EXISTS (SELECT 1 FROM conversations w JOIN inquiries j ON j.id=w.inquiry_id
          WHERE w.waiting_for=i.id AND w.automation_date=c.automation_date AND w.state='review'
            AND j.status='new' AND j.id>i.id AND lower(trim(j.form_data->>'email'))<>lower(trim(i.form_data->>'email')))
      ))
      AND (${kind} <> 'busy' OR NOT ${automatic} OR NOT EXISTS (SELECT 1 FROM offers WHERE inquiry_id=i.id AND sent_at IS NOT NULL))
      AND (${kind} <> 'offer' OR (
        ${offerId ?? null}::int=(SELECT id FROM offers WHERE inquiry_id=i.id ORDER BY id DESC LIMIT 1)
        AND EXISTS (SELECT 1 FROM offers WHERE id=${offerId ?? null} AND sent_at IS NULL)
        AND (NOT ${automatic} OR NOT EXISTS (SELECT 1 FROM offers WHERE inquiry_id=i.id AND sent_at IS NOT NULL)
          OR (c.dialogue->>'previousOfferId'=c.offer_id::text AND c.offer_id=(SELECT max(id) FROM offers WHERE inquiry_id=i.id AND sent_at IS NOT NULL)))
      ))
      AND (${kind} <> 'reminder' OR (c.state='open' AND NOT c.paused AND c.offer_id=${offerId ?? null}
        AND c.offer_id=(SELECT id FROM offers WHERE inquiry_id=i.id ORDER BY id DESC LIMIT 1)
        AND EXISTS (SELECT 1 FROM offers WHERE id=c.offer_id AND sent_at IS NOT NULL)
        AND (NOT ${automatic} OR EXISTS (SELECT 1 FROM conversation_settings s JOIN offers o ON o.id=c.offer_id
          WHERE s.last_sync > now()-interval '15 minutes' AND (o.options->>'validUntil')::date - s.reminder_days <= ${today}::date))))
    RETURNING c.revision`) as { revision: number }[];
  if (!claim) throw new Error("Pogovor se je spremenil ali pa je bilo sporočilo že poslano. Osveži pogovor.");
  const state = { assistant: "waiting", offer: "open", timing: "review", reminder: "reminded", busy: automatic ? "busy" : "manual", reply: "manual" }[
    kind
  ];
  try {
    const key = `conversation/${id}/${kind}/${needsOffer ? offerId : claim.revision}`;
    const providerId = await deliver(mail, key);
    await db.transaction([
      db`INSERT INTO conversation_messages (inquiry_id,kind,body,provider_id,offer_id)
          VALUES (${id},${automatic ? "automatic" : "team"},${body},${providerId},${kind === "offer" ? offerId! : null})`,
      db`UPDATE conversations SET state=${state}, revision=revision+1, updated_at=now(),
        reason=CASE WHEN ${kind}='busy' AND ${automatic} THEN reason WHEN ${kind}='timing' THEN 'Poslano vprašanje o uri najema zaradi drugega povpraševanja. Po odgovoru preveri oba termina.' ELSE '' END,
        pending_reply_id=NULL, dialogue=CASE WHEN ${kind}='assistant' THEN ${JSON.stringify(input.dialogue ?? null)}::jsonb
          WHEN ${kind} IN ('offer','reply','busy') THEN NULL ELSE dialogue END,
        time_requested_at=CASE WHEN ${kind}='timing' THEN now() ELSE time_requested_at END,
        offer_id=COALESCE(${kind === "offer" ? offerId! : null},offer_id), paused=false
        WHERE inquiry_id=${id} AND revision=${claim.revision} AND state='sending'`,
      ...(kind === "offer" ? [db`UPDATE offers SET sent_at=now() WHERE id=${offerId!} AND inquiry_id=${id}`] : []),
      ...(kind === "busy" ? [db`UPDATE inquiries SET status='declined' WHERE id=${id} AND status='new'`] : []),
    ]);
  } catch {
    // A timeout may happen after acceptance. Never automatically repeat such a send.
    await db`UPDATE conversations SET state='uncertain', reason='Preveri dostavo v Resend pred nadaljevanjem.', updated_at=now(), revision=revision+1
      WHERE inquiry_id=${id} AND revision=${claim.revision}`;
    throw new Error("Dostave ni mogoče potrditi. Preveri Resend.");
  }
  await audit({
    by: automatic ? SYSTEM_ACTOR : input.telegramRecipient ? { name: "Skrbnik prek Telegrama", email: null } : undefined,
    action: "send",
    area: "inquiries",
    entity: "inquiry",
    entityId: id,
    summary: `Pogovor #${id} · ${{ assistant: "Samodejni odgovor stranki", offer: "Poslana ponudba " + offer?.number, reminder: "Poslan opomnik", timing: "Poslano vprašanje o uri najema", busy: automatic ? "Sporočena zasedenost" : "Zavrnjeno z odgovorom", reply: "Poslan odgovor" }[kind]}`,
  });
}
