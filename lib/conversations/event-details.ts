import { render } from "@react-email/components";
import { z } from "zod";
import EventDetailsRequestEmail from "@/emails/event-details-request";
import { audit, inquiryLabel, SYSTEM_ACTOR } from "@/lib/audit";
import { sql } from "@/lib/db";
import { ensureEventDetailsRequest } from "@/lib/db/event-details";
import { getInquiry } from "@/lib/db/inquiries";
import { formatSlovenianDate, getSlovenianDateString, toDateKey } from "@/lib/slovenian-date";
import { buildMail, deliver, mailEnabled } from "./mail";
import { notifyOwner } from "./telegram";

export type FormDelivery = "sent" | "skipped" | "failed";

export function customerFormUrl(token: string) {
  // A localhost link in an actual email would point to the customer's own machine.
  const base = new URL(process.env.EVENT_DETAILS_BASE_URL || process.env.NEXT_PUBLIC_BASE_URL || "https://www.eventaj.si");
  const origin = ["localhost", "127.0.0.1", "[::1]"].includes(base.hostname) ? "https://www.eventaj.si" : base.origin;
  if (!origin.startsWith("https://")) throw new Error("Preveri javni naslov obrazca.");
  return new URL("/podatki/" + encodeURIComponent(token), origin).href;
}

export async function sendEventForm(id: number, mode: "automatic" | "manual" | "resend"): Promise<FormDelivery> {
  const automatic = mode === "automatic";
  const db = sql();
  const inquiry = await getInquiry(id);
  if (!inquiry || inquiry.status !== "confirmed") return "skipped";
  const data = inquiry.formData;
  if (data.type !== "basic" && data.type !== "both") return "skipped";
  const date = toDateKey(data.date);
  if (automatic) {
    if (!mailEnabled() || !date || date < getSlovenianDateString()) return "skipped";
    const eligible = (await db`SELECT 1 FROM conversations c WHERE c.inquiry_id=${id}
      AND c.automation_date=${date} AND NOT EXISTS (
        SELECT 1 FROM event_details d WHERE d.inquiry_id=c.inquiry_id AND (d.emailed_at IS NOT NULL OR d.submitted_at IS NOT NULL)
      )`) as unknown[];
    if (!eligible.length) return "skipped";
  } else {
    await db`INSERT INTO conversations (inquiry_id) VALUES (${id}) ON CONFLICT DO NOTHING`;
  }
  if (!process.env.RESEND_API_KEY || !z.email().safeParse(data.email).success)
    throw new Error("Preveri e-poštni naslov in nastavitve pošiljanja.");
  const token = await ensureEventDetailsRequest({ inquiryId: id });
  const url = customerFormUrl(token);
  const component = EventDetailsRequestEmail({
    name: data.name?.trim().split(/\s+/)[0] ?? "",
    date: date ? formatSlovenianDate(date) : "",
    url,
    combo: data.type === "both",
  });
  const body = await render(component, { plainText: true });
  const mail = await buildMail(id, data.email, body);
  mail.subject = `Ozadje in okvir za vaš dogodek – Eventaj.si [P-${id}]`;
  mail.html = await render(component);

  // Serialize the initial send and explicit resends. A failed delivery never marks the form as emailed.
  const [claim] = (await db`UPDATE conversations c SET details_started_at=now()
    FROM inquiries i JOIN event_details d ON d.inquiry_id=i.id
    WHERE c.inquiry_id=i.id AND i.id=${id} AND i.status='confirmed' AND d.token=${token}
      AND i.form_data=${JSON.stringify(data)}::jsonb
      AND (c.details_started_at IS NULL OR c.details_started_at < now()-interval '5 minutes')
      AND (NOT ${automatic} OR (c.automation_date=${date} AND d.submitted_at IS NULL))
      AND (${mode === "resend"} OR d.emailed_at IS NULL)
    RETURNING d.emailed_at`) as { emailed_at: Date | null }[];
  if (!claim) return "skipped";
  try {
    const key = `event-form/${id}/${claim.emailed_at?.getTime() ?? "first"}`;
    const providerId = await deliver(mail, key);
    await db.transaction([
      db`UPDATE event_details SET emailed_at=now() WHERE inquiry_id=${id}`,
      db`UPDATE conversations SET details_started_at=NULL, revision=revision+1, updated_at=now() WHERE inquiry_id=${id}`,
      db`INSERT INTO conversation_messages(inquiry_id,kind,provider_id,body)
        VALUES(${id},${automatic ? "automatic" : "team"},${providerId},${body.replaceAll(url, "[povezava do obrazca]")})
        ON CONFLICT (provider_id) DO NOTHING`,
    ]);
  } catch (error) {
    await db`UPDATE conversations SET details_started_at=NULL WHERE inquiry_id=${id}`;
    throw error;
  }
  await audit({
    by: automatic ? SYSTEM_ACTOR : undefined,
    action: "send",
    area: "inquiries",
    entity: "inquiry",
    entityId: id,
    summary: `Obrazec za ozadje in okvir poslan stranki ${inquiryLabel(inquiry)}`,
  });
  return "sent";
}

export async function onBookingConfirmed(id: number): Promise<FormDelivery> {
  let result: FormDelivery = "failed";
  try {
    result = await sendEventForm(id, "automatic");
  } catch (error) {
    console.error("Event form delivery failed", id, error instanceof Error ? error.name : "error");
  }
  await notifyOwner(id, "booked", result === "failed" ? "Preveri dostavo obrazca." :
    result === "sent" ? "Obrazec za ozadje in okvir je poslan." : "");
  return result;
}
