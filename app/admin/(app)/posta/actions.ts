"use server";

import nodemailer from "nodemailer";
import { requireAdminAction } from "@/lib/admin-auth";
import { sql } from "@/lib/db";
import { mailEnabled } from "@/lib/conversations/mail";
import { build, fields, type Part } from "@/lib/mailbox/compose";
import { address, maxUpload, parseRef, safeFile, type Folder, type Ref } from "@/lib/mailbox/model";
import { connect, credentials, errorText, listMail, MailError, openMail, read, related, select } from "@/lib/mailbox/server";

async function handle<T>(run: () => Promise<T>) {
  try {
    return { ok: true as const, data: await run() };
  } catch (e) {
    return { ok: false as const, error: errorText(e) };
  }
}

export async function list(folder: Folder, q: string, page: number, unread: boolean) {
  await requireAdminAction();
  return handle(() => listMail(folder, q, page, unread));
}

export async function open(ref: Ref) {
  await requireAdminAction();
  return handle(() => openMail(ref));
}

export async function change(ref: Ref, action: "inbox" | "archive" | "trash" | "unread") {
  await requireAdminAction();
  return handle(() =>
    connect(async (client, paths) => {
      await select(client, paths, ref, true);
      const uid = String(ref.uid);
      if (action === "unread") {
        if (!(await client.messageFlagsRemove(uid, ["\\Seen"], { uid: true }))) throw new MailError("Oznaka ni shranjena.");
      } else {
        if (!["inbox", "archive", "trash"].includes(action) || action === ref.folder || !paths[action] || !client.capabilities.has("MOVE"))
          throw new MailError("Premik ni na voljo.");
        if (!(await client.messageMove(uid, paths[action], { uid: true }))) throw new MailError("Premik ni uspel.");
      }
    }),
  );
}

export async function submit(data: FormData) {
  const user = await requireAdminAction();
  return handle(async () => {
    const draft = data.get("mode") === "draft";
    if (!draft && (data.get("mode") !== "send" || !mailEnabled())) throw new MailError("Pošiljanje v tem okolju ni omogočeno.");
    let input;
    try {
      input = fields(data, draft);
    } catch {
      throw new MailError("Preveri naslov, zadevo in besedilo.");
    }
    const source = String(data.get("ref") || "");
    const ref = source ? parseRef(source) : null;
    const editing = ref?.folder === "drafts";
    const uploads = data.getAll("files").filter((f): f is File => typeof f !== "string" && !!f.name);
    if (uploads.reduce((sum, f) => sum + f.size, 0) > maxUpload) throw new MailError("Priloge lahko skupaj obsegajo do 4 MB.");
    return connect(async (client, paths) => {
      const original = ref ? await read(client, paths, ref, true) : null;
      const parent = (editing ? original?.inReplyTo : original?.messageId) || null;
      const files: Part[] = [];
      if (editing && original) {
        if (original.cc?.length || original.bcc?.length || (original.to?.length ?? 0) > 1)
          throw new MailError("Osnutek z več prejemniki uredi pri ponudniku.");
        for (const [i, a] of original.attachments.entries()) {
          if (data.getAll("keep").includes(String(i)))
            files.push({ filename: safeFile(a.filename, i), content: Buffer.from(new Uint8Array(a.content as ArrayBuffer)) });
        }
      }
      for (const file of uploads) files.push({ filename: file.name, content: Buffer.from(await file.arrayBuffer()) });
      if (files.reduce((sum, f) => sum + f.content.length, 0) > maxUpload) throw new MailError("Priloge lahko skupaj obsegajo do 4 MB.");
      const { raw, messageId } = await build(input, user.name, files, parent ?? undefined);
      if (!paths[draft ? "drafts" : "sent"]) throw new MailError("Ciljna mapa manjka.");
      const warnings: string[] = [];
      if (draft) {
        if (!(await client.append(paths.drafts, raw, ["\\Draft", "\\Seen"]))) throw new MailError("Osnutek ni shranjen.");
      } else {
        const db = sql();
        const link = await related(input.subject, input.to);
        if (link && link.revision != null && String(link.revision) !== data.get("revision"))
          throw new MailError("Pogovor se je spremenil. Pred pošiljanjem ga ponovno odpri v Pogovorih.");
        const reserved =
          await db`INSERT INTO mailbox_sends(id,parent,actor) VALUES(${input.key},${parent},${user.name}) ON CONFLICT DO NOTHING RETURNING id`;
        if (!Array.isArray(reserved) || !reserved.length) throw new MailError("Pošiljanje je že bilo sproženo. Preveri mapo Poslano.");
        if (link?.revision != null) {
          const locked = await db`UPDATE conversations SET state='sending',revision=revision+1,updated_at=now()
            WHERE inquiry_id=${link.id} AND revision=${link.revision} AND state NOT IN ('sending','uncertain','processing')
            RETURNING inquiry_id`;
          if (!Array.isArray(locked) || !locked.length) throw new MailError("Pošiljanje je zadržano. Preveri stanje v Pogovorih.");
        }
        try {
          const smtp = nodemailer.createTransport({
            host: process.env.SMTP_HOST || process.env.IMAP_HOST || "mail.eventaj.si",
            port: 465,
            secure: true,
            auth: credentials(),
            connectionTimeout: 10000,
            greetingTimeout: 10000,
            socketTimeout: 30000,
          });
          await smtp.sendMail({ envelope: { from: address, to: [input.to] }, raw });
        } catch {
          if (link?.revision != null)
            await db`UPDATE conversations SET state='uncertain',reason='Preveri dostavo pri ponudniku pošte.',revision=revision+1
            WHERE inquiry_id=${link.id} AND state='sending' AND revision=${link.revision + 1}`.catch(() => {});
          throw new MailError("Dostave ni mogoče potrditi. Pred ponovnim pošiljanjem jo preveri pri ponudniku.");
        }
        // Never present a filing failure as an invitation to send again.
        try {
          await db.transaction([
            db`UPDATE mailbox_sends SET sent_at=now() WHERE id=${input.key}`,
            ...(link?.revision != null
              ? [
                  db`INSERT INTO conversation_messages(inquiry_id,kind,body,provider_id) VALUES(${link.id},'team',${input.text},${messageId})`,
                  db`UPDATE conversations SET state='manual',paused=true,pending_reply_id=NULL,dialogue=NULL,reason='',updated_at=now(),revision=revision+1
                WHERE inquiry_id=${link.id} AND state='sending' AND revision=${link.revision + 1}`,
                ]
              : []),
          ]);
        } catch {
          warnings.push("Preveri zapis v Pogovorih.");
        }
        try {
          if (!(await client.append(paths.sent, raw, ["\\Seen"]))) throw new Error();
        } catch {
          warnings.push("Kopije ni bilo mogoče shraniti v Poslano.");
        }
        if (ref && !editing) {
          try {
            if (!(await client.messageFlagsAdd(String(ref.uid), ["\\Answered"], { uid: true }))) throw new Error();
          } catch {
            warnings.push("Oznaka odgovora ni shranjena.");
          }
        }
      }
      if (ref && editing) {
        try {
          if (!client.capabilities.has("MOVE") || !paths.trash || !(await client.messageMove(String(ref.uid), paths.trash, { uid: true })))
            throw new Error();
        } catch {
          warnings.push("Stari osnutek je ostal v mapi.");
        }
      }
      return warnings.join(" ");
    });
  });
}
