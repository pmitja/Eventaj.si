import nodemailer from "nodemailer";
import { z } from "zod";
import { address, maxUpload, safeFile } from "./model";

export type Part = { filename: string; content: Buffer };
export const recipient = z.email().max(254);
export function fields(data: FormData, draft: boolean) {
  const to = String(data.get("to") ?? "").trim();
  const subject = String(data.get("subject") ?? "").trim();
  const text = String(data.get("text") ?? "").trim();
  const key = String(data.get("key") ?? "");
  if (!z.uuid().safeParse(key).success || ((to || !draft) && !recipient.safeParse(to).success))
    throw new Error("Preveri naslov prejemnika.");
  if (/[\x00-\x1f]/.test(subject) || subject.length > 500 || text.length > 100000 || (!draft && (!subject || !text)))
    throw new Error("Preveri zadevo in besedilo.");
  return { to, subject, text, key };
}

export async function build(input: ReturnType<typeof fields>, sender: string, files: Part[], parent?: string) {
  const { to, subject, text, key } = input;
  const messageId = "<" + key + "@eventaj.si>";
  if (files.reduce((sum, f) => sum + f.content.length, 0) > maxUpload) throw new Error("Priloge so prevelike.");
  const transport = nodemailer.createTransport({ streamTransport: true, buffer: true, newline: "windows" });
  const result = await transport.sendMail({
    from: { name: sender + " · Eventaj", address },
    to: to ? { name: "", address: to } : undefined,
    subject,
    text,
    messageId,
    disableFileAccess: true,
    disableUrlAccess: true,
    ...(parent && /^<[^<>\s]+>$/.test(parent) ? { inReplyTo: parent, references: [parent] } : {}),
    attachments: files.map((file, i) => ({ filename: safeFile(file.filename, i), content: file.content })),
  });
  if (!Buffer.isBuffer(result.message)) throw new Error("Napaka pri sestavljanju.");
  return { raw: result.message, messageId };
}
