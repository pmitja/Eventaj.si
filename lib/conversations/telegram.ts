import { sql } from "@/lib/db";
import { displayReply } from "./display-reply";
import { formatNumericSlovenianDate, toDateKey } from "@/lib/slovenian-date";

export async function telegram(method: string, payload: object) {
  const token = process.env.TELEGRAM_BOT_TOKEN;
  if (!token) throw new Error("Telegram is disabled");
  const response = await fetch("https://api.telegram.org/bot" + token + "/" + method, {
    method: "POST", headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload), signal: AbortSignal.timeout(6000),
  });
  const body = await response.json();
  if (!response.ok || !body.ok) throw new Error("Telegram request failed");
  return body.result;
}

export async function ownerChat() {
  const [owner] = await sql()`SELECT chat_id::text FROM telegram_owner WHERE id=1` as { chat_id: string }[];
  return owner?.chat_id;
}

export type Task = { id: number; inquiry_id: number; revision: number; version: number; draft: string | null;
  instruction: string | null; recipient: string; status: string };

export function button(text: string, action: string, task: Pick<Task,"id"|"version">) {
  return { text, callback_data: [action, task.id, task.version].join(":") };
}

export async function tell(chat: string, text: string, markup?: object) {
  const message = await telegram("sendMessage", { chat_id: chat, text, reply_markup: markup,
    link_preview_options: { is_disabled: true }, protect_content: true });
  return message.message_id as number;
}

export async function prompt(chat: string, text: string, task: Task, mode: string, markup?: object) {
  const id = await tell(chat, text, markup ?? { force_reply: true, selective: true });
  await sql()`INSERT INTO telegram_prompts (message_id,task_id,version,mode)
    VALUES (${id},${task.id},${task.version},${mode})`;
}

// Notifications are independent of mail delivery. A Telegram failure must never retry an email.
export async function notifyOwner(id: number, kind: "review" | "booked", warning = "") {
  if (!process.env.TELEGRAM_BOT_TOKEN || process.env.VERCEL_ENV === "preview") return;
  try {
    const chat = await ownerChat();
    if (!chat) return;
    const db = sql();
    const [row] = await db`SELECT i.form_data AS form, c.revision, c.reason, o.number, o.total,
      (SELECT body FROM conversation_messages WHERE inquiry_id=i.id AND kind='customer' ORDER BY id DESC LIMIT 1) AS reply
      FROM inquiries i LEFT JOIN conversations c ON c.inquiry_id=i.id LEFT JOIN offers o ON o.id=c.offer_id
      WHERE i.id=${id} AND ((${kind}='booked' AND i.status='confirmed') OR
        (${kind}='review' AND i.status='new' AND c.state IN ('review','answered') AND c.automation_date IS NOT NULL))` as {
          form: Record<string,string>; revision: number | null; reason: string; number: string; total: string; reply: string
        }[];
    if (!row) return;
    const form = row.form;
    const [task] = await db`INSERT INTO telegram_tasks(inquiry_id,revision,kind,recipient)
      VALUES (${id},${row.revision ?? 0},${kind},${form.email}) ON CONFLICT DO NOTHING RETURNING *` as Task[];
    if (!task) return;
    const link = { text: "Odpri P-" + id, url: "https://www.eventaj.si/admin/pogovori?id=" + id };
    const event = [formatNumericSlovenianDate(toDateKey(form.date) || ""), form.startTime, form.location,
      form.hours && form.hours + " h"].filter(Boolean).join(" · ").slice(0,250);
    const title = ["P-" + id, form.name, row.number && "Ponudba " + row.number + " · " + row.total + " €"]
      .filter(Boolean).join(" · ").slice(0,250);
    if (kind === "booked") {
      await tell(chat, ["Rezervacija potrjena", title, event, warning].filter(Boolean).join("\n"));
      return;
    }
    const question = displayReply(row.reply || form.message || "").slice(0,900);
    const text = ["Potrebujem tvojo pomoč", title, event, "", question && "Stranka sprašuje\n" + question,
      "", (row.reason || "Preveri dogovor.").slice(0,450),
      "", "Kako naj odgovorim? Odgovori na to sporočilo. Najprej ti pokažem osnutek."].join("\n");
    await prompt(chat, text, task, "answer", { inline_keyboard: [[button("Odgovori", "answer", task), link]] });
  } catch {
    console.error("Telegram notification failed", id, kind);
  }
}
