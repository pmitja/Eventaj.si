import { after } from "next/server";
import { sql } from "@/lib/db";
import { ownerChat, tell } from "@/lib/conversations/telegram";
import { privateOwner, validSecret, type Update } from "@/lib/conversations/telegram-auth";
import { handleTelegram } from "@/lib/conversations/telegram-actions";

export const maxDuration = 60;

export async function POST(request: Request) {
  const token = process.env.TELEGRAM_BOT_TOKEN;
  if (!token || process.env.VERCEL_ENV === "preview") return new Response(null, { status: 503 });
  if (!validSecret(token, request.headers.get("x-telegram-bot-api-secret-token"))) return new Response(null, { status: 401 });
  const update: Update = await request.json().catch(() => null);
  const chat = await ownerChat();
  if (!chat || !update || !privateOwner(update, chat)) return new Response(null, { status: 204 });
  const claimed = await sql()`INSERT INTO telegram_updates(id) VALUES (${update.update_id})
    ON CONFLICT DO NOTHING RETURNING id` as unknown[];
  if (claimed.length) after(async () => {
    try {
      await handleTelegram(chat, update);
    } catch {
      console.error("Telegram update failed", update.update_id);
      await tell(chat, "Dejanja ni mogoče potrditi. Preveri Pogovore pred ponovitvijo.").catch(() => undefined);
    }
  });
  return new Response(null, { status: 204 });
}
