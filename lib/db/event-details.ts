import { randomBytes } from "crypto";
import type { EventDetails, EventDetailsDraft } from "@/lib/event-details/schema";
import { listEventDetailFiles, type EventDetailFile } from "./event-detail-files";
import { getInquiry, type Inquiry } from "./inquiries";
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

type Row = {
  inquiry_id: number;
  token: string;
  sent_at: Date;
  emailed_at: Date | null;
  submitted_at: Date | null;
  data: EventDetails | null;
  files?: EventDetailFile[] | null;
};

export function toEventDetailsRequest(row: Omit<Row, "inquiry_id">): EventDetailsRequest {
  return {
    token: row.token,
    sentAt: new Date(row.sent_at).toISOString(),
    emailedAt: row.emailed_at ? new Date(row.emailed_at).toISOString() : null,
    submittedAt: row.submitted_at ? new Date(row.submitted_at).toISOString() : null,
    data: row.data,
    files: row.files ?? [],
  };
}

// One link per inquiry: sending again or copying it reuses the token, so an older email still works.
export async function ensureEventDetailsRequest(inquiryId: number) {
  const rows = (await sql()`
    INSERT INTO event_details (inquiry_id, token)
    VALUES (${inquiryId}, ${randomBytes(24).toString("base64url")})
    ON CONFLICT (inquiry_id) DO UPDATE SET inquiry_id = excluded.inquiry_id
    RETURNING token
  `) as { token: string }[];
  return rows[0].token;
}

export async function markEventDetailsEmailed(inquiryId: number) {
  await sql()`UPDATE event_details SET emailed_at = now() WHERE inquiry_id = ${inquiryId}`;
}

export async function getEventDetailsByToken(token: string): Promise<(EventDetailsRequest & { inquiry: Inquiry }) | null> {
  const rows = (await sql()`SELECT * FROM event_details WHERE token = ${token}`) as Row[];
  if (!rows[0]) return null;
  const [inquiry, files] = await Promise.all([getInquiry(rows[0].inquiry_id), listEventDetailFiles(rows[0].inquiry_id)]);
  return inquiry ? { ...toEventDetailsRequest({ ...rows[0], files }), inquiry } : null;
}

// Also returns what the customer sent before (null the first time), so Dogodki can tell a value that
// still follows the form from one someone typed in.
export async function saveEventDetails(token: string, data: EventDetails) {
  const rows = (await sql()`
    UPDATE event_details e SET data = ${JSON.stringify(data)}::jsonb, submitted_at = now()
    FROM (SELECT inquiry_id, data FROM event_details WHERE token = ${token}) old
    WHERE e.inquiry_id = old.inquiry_id
    RETURNING e.inquiry_id, old.data AS previous
  `) as { inquiry_id: number; previous: EventDetails | null }[];
  if (!rows[0]) throw new Error("Povezava ni veljavna");
  return { inquiryId: rows[0].inquiry_id, previous: rows[0].previous };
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
