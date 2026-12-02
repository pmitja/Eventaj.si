import { randomBytes } from "crypto";
import type { EventDetails, EventDetailsDraft } from "@/lib/event-details/schema";
import { listEventDetailFiles, type EventDetailFile } from "./event-detail-files";
import { getInquiry } from "./inquiries";
import { sql } from "./index";

export type EventDetailsRequest = {
  token: string;
  // When the link was created; emailedAt is set only if we sent it, not when it was copied by hand.
  sentAt: string;
  emailedAt: string | null;
  submittedAt: string | null;
  data: EventDetails | null;
  files: EventDetailFile[];
};

// A form belongs to a confirmed inquiry, or straight to a Dogodki row for an event that came in
// another way (phone, Instagram …) and has no inquiry.
export type EventDetailsOwner = { inquiryId: number } | { eventId: number };

type Row = {
  inquiry_id: number | null;
  event_id: number | null;
  token: string;
  sent_at: Date;
  emailed_at: Date | null;
  submitted_at: Date | null;
  data: EventDetails | null;
  files?: EventDetailFile[] | null;
};

export function toEventDetailsRequest(row: Omit<Row, "inquiry_id" | "event_id">): EventDetailsRequest {
  return {
    token: row.token,
    sentAt: new Date(row.sent_at).toISOString(),
    emailedAt: row.emailed_at ? new Date(row.emailed_at).toISOString() : null,
    submittedAt: row.submitted_at ? new Date(row.submitted_at).toISOString() : null,
    data: row.data,
    files: row.files ?? [],
  };
}

const ownerOf = (row: { inquiry_id: number | null; event_id: number | null }): EventDetailsOwner =>
  row.inquiry_id !== null ? { inquiryId: row.inquiry_id } : { eventId: Number(row.event_id) };

// One link per inquiry or Dogodki row: sending again or copying it reuses the token, so an older email still works.
export async function ensureEventDetailsRequest(owner: EventDetailsOwner) {
  const token = randomBytes(24).toString("base64url");
  const rows = ("inquiryId" in owner
    ? await sql()`
        INSERT INTO event_details (inquiry_id, token) VALUES (${owner.inquiryId}, ${token})
        ON CONFLICT (inquiry_id) DO UPDATE SET inquiry_id = excluded.inquiry_id
        RETURNING token
      `
    : await sql()`
        INSERT INTO event_details (event_id, token) VALUES (${owner.eventId}, ${token})
        ON CONFLICT (event_id) DO UPDATE SET event_id = excluded.event_id
        RETURNING token
      `) as { token: string }[];
  return rows[0].token;
}

// For a Dogodki row: a row made from an inquiry shares the inquiry's form, any other gets its own.
export async function ensureLedgerEventDetailsRequest(eventId: number) {
  const rows = (await sql()`SELECT inquiry_id FROM ledger_events WHERE id = ${eventId}`) as { inquiry_id: number | null }[];
  if (!rows[0]) throw new Error("Dogodek ne obstaja");
  return ensureEventDetailsRequest(rows[0].inquiry_id !== null ? { inquiryId: rows[0].inquiry_id } : { eventId });
}

export async function markEventDetailsEmailed(inquiryId: number) {
  await sql()`UPDATE event_details SET emailed_at = now() WHERE inquiry_id = ${inquiryId}`;
}

// What the form page needs about the event itself, from the inquiry or from the Dogodki row.
export type EventDetailsPage = EventDetailsRequest & { owner: EventDetailsOwner; client: string | null; date: string | null; combo: boolean };

export async function getEventDetailsByToken(token: string): Promise<EventDetailsPage | null> {
  const rows = (await sql()`SELECT * FROM event_details WHERE token = ${token}`) as Row[];
  if (!rows[0]) return null;
  const owner = ownerOf(rows[0]);
  const files = await listEventDetailFiles(owner);
  const request = toEventDetailsRequest({ ...rows[0], files });

  if ("inquiryId" in owner) {
    const inquiry = await getInquiry(owner.inquiryId);
    if (!inquiry) return null;
    const form = inquiry.formData;
    return { ...request, owner, client: form.name || null, date: form.date || null, combo: form.type === "both" };
  }
  const events = (await sql()`
    SELECT client, to_char(date, 'YYYY-MM-DD') AS date, service FROM ledger_events WHERE id = ${owner.eventId}
  `) as { client: string | null; date: string | null; service: string | null }[];
  if (!events[0]) return null;
  const { client, date, service } = events[0];
  return { ...request, owner, client, date, combo: service?.trim().toLowerCase() === "bundle" };
}

// Also returns what the customer sent before (null the first time), so Dogodki can tell a value that
// still follows the form from one someone typed in.
export async function saveEventDetails(token: string, data: EventDetails) {
  const rows = (await sql()`
    UPDATE event_details e SET data = ${JSON.stringify(data)}::jsonb, submitted_at = now()
    FROM (SELECT token, data FROM event_details WHERE token = ${token}) old
    WHERE e.token = old.token
    RETURNING e.inquiry_id, e.event_id, old.data AS previous
  `) as { inquiry_id: number | null; event_id: number | null; previous: EventDetails | null }[];
  if (!rows[0]) throw new Error("Povezava ni veljavna");
  return { owner: ownerOf(rows[0]), previous: rows[0].previous };
}

// The form of every Dogodki row that has one, by row id: its own, or its inquiry's.
export async function listLedgerEventForms(year?: number): Promise<Record<number, EventDetailsRequest>> {
  const rows = (await sql()`
    SELECT le.id AS event_id, d.token, d.sent_at, d.emailed_at, d.submitted_at, d.data,
      (SELECT json_agg(json_build_object('id', f.id, 'name', f.name, 'contentType', f.content_type, 'size', f.size) ORDER BY f.id)
        FROM event_detail_files f WHERE f.inquiry_id = d.inquiry_id OR f.event_id = d.event_id) AS files
    FROM ledger_events le
    JOIN event_details d ON d.event_id = le.id OR d.inquiry_id = le.inquiry_id
    WHERE ${year ?? null}::int IS NULL OR le.year = ${year ?? null}::int
  `) as (Omit<Row, "inquiry_id"> & { event_id: number })[];
  return Object.fromEntries(rows.map((row) => [row.event_id, toEventDetailsRequest(row)]));
}

// The customer fills every field themselves: values copied from the inquiry were often stale or wrong
// (the inquirer is not always the contact on the day) and went through unchecked.
export function emptyEventDetails(): EventDetailsDraft {
  return {
    location: "",
    eventType: "",
    eventTypeOther: "",
    startTime: "",
    hours: "",
    contactName: "",
    contactPhone: "",
    album: "",
    albumSize: "",
    albumColor: "",
    frameIdea: "",
    background: "",
    frame360Idea: "",
    music: "",
  };
}
