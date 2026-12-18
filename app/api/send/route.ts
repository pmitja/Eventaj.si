import type { FormField } from "@/components/forms/booking-form";
import ConfirmationEmail from "@/emails/confirmation";
import NotificationEmail from "@/emails/notification";
import { audit, customerActor, inquiryLabel } from "@/lib/audit";
import { recentInquiryCounts, saveInquiry } from "@/lib/db/inquiries";
import { inquiryRequestSchema } from "@/lib/inquiry-payload";
import { Resend } from "resend";

const resend = new Resend(process.env.RESEND_API_KEY);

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

const tooMany = () => Response.json({ error: "Preveč povpraševanj v kratkem času. Poskusite znova čez eno uro." }, { status: 429 });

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
  try {
    const id = await saveInquiry(formData, totalPrice ?? null);
    saved = true;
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
  const notified = await send("notification", {
    from: "Eventaj.si <info@eventaj.si>",
    to: "eventaj.si@gmail.com",
    subject: "Novo povpraševanje - Eventaj.si",
    react: NotificationEmail({ formData: emailData, totalPrice: totalPrice ?? 0 }) as React.ReactElement,
  });
  // A typo in the customer's address must not show them an error: the inquiry is already with us,
  // and sending it again would only make a duplicate.
  await send("confirmation", {
    from: "Eventaj.si <info@eventaj.si>",
    to: formData.email,
    subject: "Hvala za vaše povpraševanje - Eventaj.si",
    react: ConfirmationEmail({ formData: emailData }) as React.ReactElement,
  });

  if (!saved && !notified) return Response.json({ error: "Povpraševanja ni bilo mogoče oddati" }, { status: 500 });
  return Response.json({ success: true });
}

// Resend reports most failures as `{ error }` rather than throwing; both count as not sent.
async function send(kind: string, email: Parameters<typeof resend.emails.send>[0]) {
  try {
    const { error } = await resend.emails.send(email);
    if (error) {
      console.error(`Error sending ${kind} email:`, error);
      return false;
    }
    return true;
  } catch (error) {
    console.error(`Error sending ${kind} email:`, error);
    return false;
  }
}
