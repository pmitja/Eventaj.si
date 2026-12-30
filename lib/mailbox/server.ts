import { ImapFlow } from "imapflow";
import PostalMime from "postal-mime";
import { convert } from "html-to-text";
import { sql } from "@/lib/db";
import { address, folders, identifiers, outgoing, pageSize, safeFile, validRef, type Folder, type Ref } from "./model";

export class MailError extends Error {}
export const errorText = (error: unknown) => (error instanceof MailError ? error.message : "Povezava s pošto ni uspela. Poskusi znova.");
export const credentials = () => {
  const pass = process.env.IMAP_PASSWORD;
  if (!pass) throw new MailError("Nabiralnik ni nastavljen.");
  return { user: address, pass };
};

export async function connect<T>(run: (client: ImapFlow, paths: Record<Folder, string>) => Promise<T>) {
  const client = new ImapFlow({
    host: process.env.IMAP_HOST || "mail.eventaj.si",
    port: 993,
    secure: true,
    auth: credentials(),
    logger: false,
    disableAutoIdle: true,
    connectionTimeout: 10000,
    greetingTimeout: 10000,
    socketTimeout: 30000,
  });
  client.on("error", () => client.close());
  try {
    await client.connect();
    const paths = { inbox: "INBOX" } as Record<Folder, string>;
    for (const box of await client.list()) {
      const key = box.specialUse?.slice(1).toLowerCase();
      if (key && Object.hasOwn(folders, key)) paths[key as Folder] = box.path;
    }
    return await run(client, paths);
  } finally {
    if (client.usable) await client.logout().catch(() => client.close());
    else client.close();
  }
}

export function listMail(folder: Folder, search: string, page: number, unread: boolean) {
  return connect(async (client, paths) => {
    if (!Object.hasOwn(folders, folder) || !paths[folder]) throw new MailError("Mapa ni na voljo.");
    const box = await client.mailboxOpen(paths[folder], { readOnly: true });
    const query = search
      .trim()
      .slice(0, 120)
      .replace(/[\x00-\x1f]/g, " ");
    const ids = await client.search(
      {
        ...(unread ? { seen: false } : {}),
        ...(query ? { or: [{ from: query }, { to: query }, { subject: query }, { body: query }] } : { all: true }),
      },
      { uid: true },
    );
    if (!ids) throw new MailError("Iskanje ni uspelo.");
    const last = Math.max(0, Math.ceil(ids.length / pageSize) - 1);
    const current = Number.isSafeInteger(page) ? Math.min(last, Math.max(0, page)) : 0;
    const batch = ids.sort((a, b) => b - a).slice(current * pageSize, (current + 1) * pageSize);
    const rows = batch.length
      ? await client.fetchAll(batch, { envelope: true, flags: true, internalDate: true, bodyStructure: true }, { uid: true })
      : [];
    const items = rows
      .sort((a, b) => b.uid - a.uid)
      .map((m) => {
        const who = (outgoing(folder) ? m.envelope?.to : m.envelope?.from)?.[0];
        return {
          folder,
          uid: m.uid,
          validity: String(box.uidValidity),
          subject: m.envelope?.subject || "(brez zadeve)",
          who: who?.name || who?.address || "Brez naslova",
          date: new Date(m.internalDate || 0).toISOString(),
          seen: m.flags?.has("\\Seen") ?? false,
          answered: m.flags?.has("\\Answered") ?? false,
          files: JSON.stringify(m.bodyStructure ?? {})
            .toLowerCase()
            .includes('"attachment"'),
        };
      });
    return { items, total: ids.length, page: current, last };
  });
}

export async function select(client: ImapFlow, paths: Record<Folder, string>, ref: Ref, write = false) {
  if (!validRef(ref) || !paths[ref.folder]) throw new MailError("Neveljavna mapa.");
  const box = await client.mailboxOpen(paths[ref.folder], { readOnly: !write });
  if (String(box.uidValidity) !== ref.validity) throw new MailError("Mapa se je spremenila. Osveži seznam.");
  const row = await client.fetchOne(String(ref.uid), { size: true, flags: true }, { uid: true });
  if (!row || row.uid !== ref.uid) throw new MailError("Sporočila ni več v mapi.");
  return row;
}

export async function read(client: ImapFlow, paths: Record<Folder, string>, ref: Ref, write = false) {
  const row = await select(client, paths, ref, write);
  if (!row.size || row.size > 32_000_000) throw new MailError("Sporočilo presega 32 MB. Odpri ga v spletni pošti Domence.");
  const msg = await client.fetchOne(String(ref.uid), { source: true }, { uid: true });
  if (!msg || !msg.source) throw new MailError("Sporočilo ni več na voljo.");
  return PostalMime.parse(msg.source);
}

export async function related(subject: string, contact: string) {
  const { id, number } = identifiers(subject);
  if (!contact || (!id && !number)) return null;
  const [match] = (await sql()`
    SELECT i.id, i.status, o.id AS "offerId", o.number, e.id AS "eventId", e.year, e.code, t.id AS "rentalId", t.year AS "rentalYear",
      c.state, c.revision
    FROM inquiries i
    LEFT JOIN conversations c ON c.inquiry_id=i.id
    LEFT JOIN offers o ON o.inquiry_id=i.id AND (o.number=${number} OR (${number}::text IS NULL AND o.id=c.offer_id))
    LEFT JOIN ledger_events e ON e.inquiry_id=i.id
    LEFT JOIN ledger_table_rentals t ON t.inquiry_id=i.id
    WHERE lower(trim(i.form_data->>'email'))=${contact.toLowerCase()}
      AND (i.id=${id} OR (${id}::int IS NULL AND o.id IS NOT NULL)) LIMIT 1
  `) as {
    id: number;
    status: string;
    offerId: number | null;
    number: string | null;
    eventId: number | null;
    year: number | null;
    code: string | null;
    rentalId: number | null;
    rentalYear: number | null;
    state: string | null;
    revision: number | null;
  }[];
  return match ?? null;
}

export function openMail(ref: Ref) {
  return connect(async (client, paths) => {
    const mail = await read(client, paths, ref, true);
    const from = mail.from?.address ?? "";
    const sent = outgoing(ref.folder) || from.toLowerCase() === address;
    const to =
      mail.to
        ?.map((a) => a.address)
        .filter(Boolean)
        .join(", ") ?? "";
    const contact = sent ? (mail.to?.[0]?.address ?? "") : from;
    const subject = mail.subject || "";
    const link = await related(subject, contact);
    const actors = mail.messageId
      ? ((await sql()`SELECT actor FROM mailbox_sends WHERE parent=${mail.messageId} AND sent_at IS NOT NULL ORDER BY sent_at DESC LIMIT 1`) as {
          actor: string;
        }[])
      : [];
    const text =
      mail.text?.trim() || convert(mail.html || "", { wordwrap: false, selectors: [{ selector: "img", format: "skip" }] }).trim();
    const files = mail.attachments.map((a, i) => ({
      name: safeFile(a.filename, i),
      size: typeof a.content === "string" ? a.content.length : a.content.byteLength,
    }));
    if (!(await client.messageFlagsAdd(String(ref.uid), ["\\Seen"], { uid: true }))) throw new MailError("Branja ni bilo mogoče označiti.");
    return {
      ...ref,
      answeredBy: actors[0]?.actor as string | undefined,
      from,
      name: mail.from?.name,
      to,
      subject,
      text: text.slice(0, 250000),
      truncated: text.length > 250000,
      replyTo: sent ? contact : mail.replyTo?.[0]?.address || from,
      cc: mail.cc?.map((a) => a.address).join(", "),
      files,
      link,
      editable: ref.folder === "drafts" && !mail.cc?.length && !mail.bcc?.length && (mail.to?.length ?? 0) <= 1 && text.length <= 100000,
    };
  });
}
export type MailList = Awaited<ReturnType<typeof listMail>>;
export type Detail = Awaited<ReturnType<typeof openMail>>;
