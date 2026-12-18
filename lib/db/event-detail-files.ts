import type { EventDetailsOwner } from "./event-details";
import { sql } from "./index";

// Examples the customer uploads with the event-details form (photos, frames, the invitation).
export type EventDetailFile = { id: number; name: string; contentType: string; size: number };

export const MAX_EVENT_DETAIL_FILES = 10;
// Below Vercel's 4.5 MB request limit; photos are shrunk in the browser and end up far smaller.
export const MAX_EVENT_DETAIL_FILE_BYTES = 4 * 1024 * 1024;

// The type comes from the file's first bytes, not from what the browser claims, so only these get stored and served.
export function sniffContentType(bytes: Uint8Array): string | null {
  const ascii = (start: number, end: number) => String.fromCharCode(...bytes.subarray(start, end));
  if (bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) return "image/jpeg";
  if (bytes[0] === 0x89 && ascii(1, 4) === "PNG") return "image/png";
  if (ascii(0, 4) === "RIFF" && ascii(8, 12) === "WEBP") return "image/webp";
  if (ascii(0, 4) === "GIF8") return "image/gif";
  if (ascii(0, 5) === "%PDF-") return "application/pdf";
  return null;
}

type Row = { id: number; name: string; content_type: string; size: number };
const toFile = (row: Row): EventDetailFile => ({ id: row.id, name: row.name, contentType: row.content_type, size: row.size });

// Files belong to the same inquiry or Dogodki row as the form they were uploaded with.
const ownerIds = (owner: EventDetailsOwner) =>
  "inquiryId" in owner ? { inquiryId: owner.inquiryId, eventId: null } : { inquiryId: null, eventId: owner.eventId };

export async function listEventDetailFiles(owner: EventDetailsOwner) {
  const { inquiryId, eventId } = ownerIds(owner);
  const rows = (await sql()`
    SELECT id, name, content_type, size FROM event_detail_files
    WHERE inquiry_id = ${inquiryId}::int OR event_id = ${eventId}::int ORDER BY id
  `) as Row[];
  return rows.map(toFile);
}

// Returns null when the link is not valid or the customer already has the maximum number of files.
export async function addEventDetailFile(token: string, file: { name: string; contentType: string; data: Buffer }) {
  const rows = (await sql()`
    INSERT INTO event_detail_files (inquiry_id, event_id, name, content_type, size, data)
    SELECT e.inquiry_id, e.event_id, ${file.name}, ${file.contentType}, ${file.data.length}, decode(${file.data.toString("base64")}, 'base64')
    FROM event_details e
    WHERE e.token = ${token}
      AND (SELECT count(*) FROM event_detail_files f WHERE f.inquiry_id = e.inquiry_id OR f.event_id = e.event_id) < ${MAX_EVENT_DETAIL_FILES}
    RETURNING id, name, content_type, size
  `) as Row[];
  return rows[0] ? toFile(rows[0]) : null;
}

export async function deleteEventDetailFile(token: string, id: number) {
  await sql()`
    DELETE FROM event_detail_files f USING event_details e
    WHERE f.id = ${id} AND (f.inquiry_id = e.inquiry_id OR f.event_id = e.event_id) AND e.token = ${token}
  `;
}

// The form's token is the key: the customer and the admin (who links to the same form) both have it.
export async function getEventDetailFile(token: string, id: number) {
  const rows = (await sql()`
    SELECT f.name, f.content_type, encode(f.data, 'base64') AS data
    FROM event_detail_files f JOIN event_details e ON e.inquiry_id = f.inquiry_id OR e.event_id = f.event_id
    WHERE f.id = ${id} AND e.token = ${token}
  `) as { name: string; content_type: string; data: string }[];
  return rows[0] ? { name: rows[0].name, contentType: rows[0].content_type, data: Buffer.from(rows[0].data, "base64") } : null;
}

export async function getEventDetailFilesWithData(owner: EventDetailsOwner) {
  const { inquiryId, eventId } = ownerIds(owner);
  const rows = (await sql()`
    SELECT name, encode(data, 'base64') AS content FROM event_detail_files
    WHERE inquiry_id = ${inquiryId}::int OR event_id = ${eventId}::int ORDER BY id
  `) as { name: string; content: string }[];
  return rows;
}

// Retention (see /zasebnost): the examples are only needed to prepare the event, so they are deleted one month after it.
// The date typed in Dogodki wins over the one the customer picked in the inquiry. Files whose event has no date stay.
export const EVENT_DETAIL_FILES_RETENTION = "1 month";

export async function deleteExpiredEventDetailFiles() {
  const rows = (await sql()`
    WITH owners AS (
      SELECT f.id, COALESCE(
        ev.date,
        ei.date,
        CASE
          WHEN i.form_data->>'date' ~ '^[0-9]{4}-[0-9]{2}-[0-9]{2}$' THEN (i.form_data->>'date')::date
          WHEN i.form_data->>'date' ~ '^[0-9]{4}-[0-9]{2}-[0-9]{2}T' THEN ((i.form_data->>'date')::timestamptz AT TIME ZONE 'Europe/Ljubljana')::date
        END
      ) AS event_date
      FROM event_detail_files f
      LEFT JOIN ledger_events ev ON ev.id = f.event_id
      LEFT JOIN inquiries i ON i.id = f.inquiry_id
      LEFT JOIN ledger_events ei ON ei.inquiry_id = f.inquiry_id
    )
    DELETE FROM event_detail_files f USING owners o
    WHERE f.id = o.id AND o.event_date + ${EVENT_DETAIL_FILES_RETENTION}::interval < (now() AT TIME ZONE 'Europe/Ljubljana')::date
    RETURNING f.id
  `) as { id: number }[];
  return rows.length;
}
