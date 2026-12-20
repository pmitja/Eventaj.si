import type { FormField } from "@/components/forms/booking-form";
import ConfirmationEmail from "@/emails/confirmation";
import NotificationEmail from "@/emails/notification";
import { audit, customerActor, inquiryLabel } from "@/lib/audit";
import { recentInquiryCounts, saveInquiry } from "@/lib/db/inquiries";
import { inquiryRequestSchema } from "@/lib/inquiry-payload";
import { render } from "@react-email/components";
import { randomUUID } from "node:crypto";
import { after } from "next/server";
import { brandImages, deliver, mailEnabled, replyTo } from "@/lib/conversations/mail";
import { automationAllowed } from "@/lib/conversations/rollout";
import { sql } from "@/lib/db";

export const maxDuration = 60;

// Per address in the last hour, and in all: far above a real day, low enough that the confirmation
// e-mail (sent from info@eventaj.si to whatever address is typed) cannot be used to spam people.
const MAX_PER_EMAIL = 3;
const MAX_PER_HOUR = 30;
// Per IP on a warm server instance; a best effort on top of the database limits above.
const IP_WINDOW_MS = 10 * 60 * 1000;
const MAX_PER_IP = 5;
const byIp = new Map<string, number[]>();

function tooManyFromIp(request: Request) {
  const ip = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || request.headers.get("x-real-ip") || "unknown";
  const now = Date.now();
  const recent = (byIp.get(ip) ?? []).filter((time) => now - time < IP_WINDOW_MS);
  recent.push(now);
  byIp.set(ip, recent);
  if (byIp.size > 5000) byIp.clear();
  return recent.length > MAX_PER_IP;
}

const tooMany = () =>
  Response.json({ error: "Preveč povpraševanj v kratkem času. Poskusite znova čez eno uro." }, { status: 429 });

export async function POST(request: Request) {
  const parsed = inquiryRequestSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return Response.json({ error: "Neveljavni podatki" }, { status: 400 });
  const { formData, totalPrice, website } = parsed.data;

  // A bot filled the hidden field: answer as if it worked, so it does not learn to skip it.
  if (website) return Response.json({ success: true });
  if (tooManyFromIp(request)) return tooMany();

  try {
    const counts = await recentInquiryCounts(formData.email);
    if (counts.sameEmail >= MAX_PER_EMAIL || counts.total >= MAX_PER_HOUR) return tooMany();
  } catch (error) {
    // Without the database the limits cannot be checked, but the inquiry still reaches us by e-mail.
    console.error("Error checking inquiry limits:", error);
  }

  let saved = false;
  let inquiryId: number | undefined;
  try {
    const queue = mailEnabled() && automationAllowed(formData.email);
    const id = await saveInquiry(formData, totalPrice ?? null, queue);
    saved = true;
    inquiryId = id;
    if (queue) {
      after(async () => {
        const { automate } = await import("@/lib/conversations/automation");
        await automate(id);
      });
    }
    await audit({
      by: customerActor(formData.name),
      action: "create",
      area: "inquiries",
      entity: "inquiry",
      entityId: id,
      summary: `Novo povpraševanje s spletne strani ${inquiryLabel({ id, formData })}`,
    });
  } catch (error) {
    // Emails still go out so the inquiry is never lost.
    console.error("Error saving inquiry:", error);
  }

  const emailData = formData as unknown as FormField;
  const receiptKey = inquiryId ?? randomUUID();
  async function send(kind: "notification" | "confirmation") {
    const internal = kind === "notification";
    try {
      const component = internal
        ? NotificationEmail({ formData: emailData, id: inquiryId, totalPrice: totalPrice ?? 0 })
        : ConfirmationEmail({ formData: emailData, id: inquiryId });
      const providerId = await deliver(
        {
          from: "Eventaj.si <info@eventaj.si>",
          to: [internal ? "eventaj.si@gmail.com" : formData.email],
          reply_to: replyTo,
          subject:
            (internal ? "Novo povpraševanje" : "Hvala za vaše povpraševanje") +
            " – Eventaj.si" +
            (inquiryId ? " [P-" + inquiryId + "]" : ""),
          html: await render(component),
          text: await render(component, { plainText: true }),
          attachments: await brandImages(),
        },
        `inquiry/${receiptKey}/${kind}`,
      );
      return providerId;
    } catch (error) {
      console.error("Receipt delivery failed", kind, inquiryId, error instanceof Error ? error.message : "error");
      return false;
    }
  }
  const notified = await send("notification");
  const receipt = await send("confirmation");
  if (inquiryId) {
    try {
      const note = receipt
        ? "Resend je sprejel potrdilo o prejemu povpraševanja za " + formData.email + "."
        : "Pošiljanja potrdila na " + formData.email + " ni mogoče potrditi. Pred ponovitvijo preveri dnevnik Resend.";
      await sql()`INSERT INTO conversation_messages(inquiry_id,kind,body,provider_id)
        VALUES (${inquiryId},'note',${note},${receipt || null}) ON CONFLICT (provider_id) DO NOTHING`;
    } catch {
      console.error("Receipt status could not be saved", inquiryId);
    }
  }
  if (!saved && !notified) return Response.json({ error: "Povpraševanja ni bilo mogoče oddati" }, { status: 500 });
  return Response.json({ success: true });
}
