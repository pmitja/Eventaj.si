import { createHash } from "node:crypto";
import { Webhook } from "standardwebhooks";

export async function receiveNotification(request: Request, secret: string | undefined, sync: () => Promise<void>,
  destinationHash = "92c17c3d8111f9e1876b22f71e74ed7d70e15756e9069a0ff0f9a5915de7479c",
) {
  if (!secret) return new Response(null, { status: 503 });
  let event;
  try {
    event = new Webhook(secret).verify(await request.text(), {
      "webhook-id": request.headers.get("svix-id") ?? "",
      "webhook-timestamp": request.headers.get("svix-timestamp") ?? "",
      "webhook-signature": request.headers.get("svix-signature") ?? "",
    }) as { type?: string; data?: { received_for?: string[]; to?: string[]; subject?: string } };
  } catch {
    return new Response(null, { status: 401 });
  }

  const data = event?.data;
  const recipients = data?.received_for?.length ? data.received_for : data?.to;
  if (
    event?.type !== "email.received" ||
    !Array.isArray(recipients) ||
    !recipients.some((address) => typeof address === "string" && createHash("sha256").update(address.trim().toLowerCase()).digest("hex") === destinationHash) ||
    typeof data?.subject !== "string" ||
    !/\[P-\d{1,9}\]|\bponudba\s+(?:št\.?\s*|#)?\d{4}-\d+\b/i.test(data.subject)
  ) return new Response(null, { status: 204 });

  // Anyone can email the receiving address. Only import originals from the trusted mailbox.
  try {
    await sync();
    return new Response(null, { status: 204 });
  } catch {
    console.error("Resend notification: mailbox sync failed");
    return new Response(null, { status: 503 });
  }
}
