import { syncMailbox } from "@/lib/conversations/imap";
import { runDue } from "@/lib/conversations/automation";

export const maxDuration = 300;
export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret || request.headers.get("authorization") !== `Bearer ${secret}`) return new Response(null, { status: 401 });
  try {
    await syncMailbox(true);
  } catch {
    await runDue(false);
    return Response.json({ error: "Prejem pošte ni uspel. Opomniki ustavljeni." }, { status: 503 });
  }
  await runDue(true);
  return Response.json({ ok: true });
}
