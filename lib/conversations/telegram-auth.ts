import { createHmac, timingSafeEqual } from "node:crypto";

export function telegramSecret(token: string) {
  return createHmac("sha256", token).update("eventaj/telegram/webhook/v1").digest("hex");
}

export function validSecret(token: string | undefined, header: string | null) {
  if (!token || !header) return false;
  const expected = Buffer.from(telegramSecret(token));
  const actual = Buffer.from(header);
  return actual.length === expected.length && timingSafeEqual(actual, expected);
}

export type TelegramMessage = {
  message_id: number;
  chat: { id: number; type: string };
  text?: string;
  from?: { id: number; is_bot: boolean };
  reply_to_message?: { message_id: number };
};
export type Update = {
  update_id: number;
  message?: TelegramMessage;
  callback_query?: { id: string; data?: string; from: TelegramMessage["from"]; message?: TelegramMessage };
};

export function privateOwner(update: Update, owner: string) {
  const cb = update.callback_query;
  const msg = cb ? cb.message : update.message;
  const user = cb ? cb.from : msg?.from;
  return Number.isSafeInteger(update.update_id) && msg?.chat?.type === "private" &&
    user?.is_bot === false && String(user.id) === owner && String(msg.chat.id) === owner;
}

export function callbackAction(data = "") {
  const match = /^(send|edit|remember|cancel|answer):(\d{1,9}):(\d{1,9})$/.exec(data);
  return match && { action: match[1], taskId: Number(match[2]), version: Number(match[3]) };
}
