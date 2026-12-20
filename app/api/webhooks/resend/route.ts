import { after } from "next/server";
import { syncMailbox } from "@/lib/conversations/imap";
import { receiveNotification } from "@/lib/conversations/resend-hook";

export const maxDuration = 300;

export async function POST(request: Request) {
  // Acknowledge after the import commits. AI work may outlast the webhook timeout.
  return receiveNotification(request, process.env.RESEND_WEBHOOK_SECRET, () => syncMailbox(true, after));
}
