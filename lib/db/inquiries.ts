import type { FormField } from "@/components/forms/booking-form";
import { albumColorLabels, albumSizeLabels } from "@/content/eventaj/album-pricing";
import { albumLabel, type EventDetails } from "@/lib/event-details/schema";
import { toEventDetailsRequest, type EventDetailsRequest } from "./event-details";
import { sql } from "./index";
import { tableInfo } from "./table-info";
import { showsInCalendar } from "@/lib/offers/services";
import { toDateKey } from "@/lib/slovenian-date";

export const inquiryStatuses = ["new", "confirmed", "declined"] as const;
export type InquiryStatus = (typeof inquiryStatuses)[number];

// "manual" marks inquiries we typed in ourselves (e.g. from an e-mail), not sent through the form.
export type StoredFormData = Omit<FormField, "date"> & { date: string; source?: "manual"; selectedOfferId?: number };

export type Inquiry = {
  id: number;
  createdAt: string;
  formData: StoredFormData;
  totalPrice: number | null;
  status: InquiryStatus;
  // Who works the event: execution as in Dogodki ("Jan", "Študenti" …) plus the students going.
  crew: string | null;
  crewStudents: string[];
  // Our own note, never shown to the customer.
  note: string | null;
  // When the photo background (frame) for the event was made; null = still to do.
  backgroundReadyAt: string | null;
};

export type OfferSummary = {
  id: number;
  number: string;
  createdAt: string;
  total: number;
  sentAt: string | null;
  /** The service the offer was made for; null on offers made before 360° support. */
  service: string | null;
};

// studentsNeeded lives on the inquiry's Dogodki row; null = the default of two.
export type InquiryWithOffers = Inquiry & { offers: OfferSummary[]; eventDetails: EventDetailsRequest | null; studentsNeeded: number | null };

type InquiryRow = {
  id: number;
  created_at: Date;
  form_data: StoredFormData;
  total_price: string | null;
  status: InquiryStatus;
  crew: string | null;
  crew_students: string[] | null;
  note: string | null;
  background_ready_at?: Date | null;
};

function toInquiry(row: InquiryRow): Inquiry {
  return {
    id: row.id,
    createdAt: new Date(row.created_at).toISOString(),
    formData: row.form_data,
    totalPrice: row.total_price === null ? null : Number(row.total_price),
    status: row.status ?? "new",
    crew: row.crew,
    crewStudents: row.crew_students ?? [],
    note: row.note ?? null,
    backgroundReadyAt: row.background_ready_at ? new Date(row.background_ready_at).toISOString() : null,
  };
}

export async function saveInquiry(formData: unknown, totalPrice: unknown, queueOffer = false) {
  const price = typeof totalPrice === "number" && Number.isFinite(totalPrice) ? totalPrice : null;
  const date = queueOffer ? toDateKey((formData as StoredFormData).date) : null;
  if (date) {
    const [saved] = await sql()`
      WITH saved AS (
        INSERT INTO inquiries(form_data,total_price) VALUES (${JSON.stringify(formData)}::jsonb,${price})
        RETURNING id
      )
      INSERT INTO conversations(inquiry_id,state,automation_date) SELECT id,'queued',${date} FROM saved RETURNING inquiry_id
    ` as {inquiry_id:number}[];
    return saved.inquiry_id;
  }
  const rows = (await sql()`
    INSERT INTO inquiries (form_data, total_price)
    VALUES (${JSON.stringify(formData)}::jsonb, ${price})
    RETURNING id
  `) as { id: number }[];
  return rows[0].id;
}

// How many inquiries came in during the last hour, in all and from one e-mail address: /api/send uses it
// to stop anyone from mailing the confirmation to address after address.
export async function recentInquiryCounts(email: string) {
  const rows = (await sql()`
    SELECT count(*)::int AS total,
      count(*) FILTER (WHERE lower(form_data->>'email') = lower(${email}))::int AS "sameEmail"
    FROM inquiries WHERE created_at > now() - interval '1 hour'
  `) as { total: number; sameEmail: number }[];
  return rows[0];
}

export async function getInquiry(id: number) {
  const rows = (await sql()`SELECT * FROM inquiries WHERE id = ${id}`) as InquiryRow[];
  return rows[0] ? toInquiry(rows[0]) : null;
}

// Every inquiry, newest first. No limit: the counts on Pregled and in Ozadja, the calendar and the list
// itself need the old ones too, and a cut-off would make them silently disappear.
export async function listInquiries(): Promise<InquiryWithOffers[]> {
  const rows = (await sql()`
    SELECT i.*, COALESCE(
      json_agg(
        json_build_object('id', o.id, 'number', o.number, 'createdAt', o.created_at, 'total',
          CASE WHEN i.form_data->>'selectedOfferId'=o.id::text AND i.form_data->>'hours'=o.options->>'compareHours'
            THEN (o.options->'variants'->1->>'total')::numeric ELSE o.total END,
          'sentAt', o.sent_at, 'service', o.options->>'service')
        ORDER BY o.created_at DESC
      ) FILTER (WHERE o.id IS NOT NULL),
      '[]'
    ) AS offers,
    (SELECT json_build_object('token', e.token, 'sent_at', e.sent_at, 'emailed_at', e.emailed_at, 'submitted_at', e.submitted_at, 'data', e.data,
        'files', (SELECT json_agg(json_build_object('id', f.id, 'name', f.name, 'contentType', f.content_type, 'size', f.size) ORDER BY f.id)
          FROM event_detail_files f WHERE f.inquiry_id = i.id))
      FROM event_details e WHERE e.inquiry_id = i.id) AS event_details,
    le.students_needed::float8 AS students_needed
    FROM inquiries i
    LEFT JOIN offers o ON o.inquiry_id = i.id
    LEFT JOIN ledger_events le ON le.inquiry_id = i.id
    GROUP BY i.id, le.id
    ORDER BY i.created_at DESC
  `) as (InquiryRow & {
    offers: OfferSummary[];
    event_details: Parameters<typeof toEventDetailsRequest>[0] | null;
    students_needed: number | null;
  })[];

  return rows.map((row) => ({
    ...toInquiry(row),
    offers: row.offers.map((offer) => ({ ...offer, total: Number(offer.total) })),
    eventDetails: row.event_details ? toEventDetailsRequest(row.event_details) : null,
    studentsNeeded: row.students_needed,
  }));
}

export async function setInquiryStatus(id: number, status: InquiryStatus) {
  const rows = (await sql()`UPDATE inquiries SET status = ${status} WHERE id = ${id}
    AND status IS DISTINCT FROM ${status} RETURNING id`) as { id: number }[];
  if (!rows[0] && !(await getInquiry(id))) throw new Error("Povpraševanje ne obstaja");
  return !!rows[0];
}

export async function setInquiryCrew(id: number, crew: string | null, students: string[]) {
  const rows = (await sql()`
    UPDATE inquiries SET crew = ${crew}, crew_students = ${JSON.stringify(students)}::jsonb WHERE id = ${id} RETURNING id
  `) as { id: number }[];
  if (!rows[0]) throw new Error("Povpraševanje ne obstaja");
}

export async function setInquiryStudentsNeeded(id: number, needed: number) {
  const rows = (await sql()`UPDATE ledger_events SET students_needed = ${needed} WHERE inquiry_id = ${id} RETURNING id`) as { id: number }[];
  if (!rows[0]) throw new Error("Dogodek še ni v Poslovanju; ali ima povpraševanje datum?");
}

export async function setInquiryNote(id: number, note: string | null) {
  const rows = (await sql()`UPDATE inquiries SET note = ${note} WHERE id = ${id} RETURNING id`) as { id: number }[];
  if (!rows[0]) throw new Error("Povpraševanje ne obstaja");
}

export async function setInquiryBackgroundReady(id: number, ready: boolean) {
  const rows = (await sql()`
    UPDATE inquiries SET background_ready_at = ${ready ? new Date() : null} WHERE id = ${id} RETURNING id
  `) as { id: number }[];
  if (!rows[0]) throw new Error("Povpraševanje ne obstaja");
}

export async function deleteInquiry(id: number) {
  await sql()`DELETE FROM inquiries WHERE id = ${id}`;
}

// Only new inquiries still need a reply, so the sidebar badge counts those.
export async function countActiveInquiries() {
  const rows = (await sql()`SELECT count(*)::int AS count FROM inquiries WHERE status = 'new'`) as { count: number }[];
  return rows[0].count;
}

export type CalendarEvent = {
  id: number;
  date: string;
  name: string;
  location: string;
  hours: string;
  type: StoredFormData["type"];
  startTime: string | null;
  crew: string | null;
  crewStudents: string[];
  note: string | null;
  // The e-mail the inquiry came from, where we arranged everything.
  contact: string;
  // "Ne", an album name, or null when nobody has said yet.
  album: string | null;
  detailsSubmitted: boolean;
  // Quick info for the day: who to call there, the background, and standing tables with their tablecloths.
  contactName: string | null;
  phone: string | null;
  background: string | null;
  tables: number | null;
  tablecloth: string | null;
};

// What the customer said about the album: the event-details form wins over the original inquiry.
function calendarAlbum(form: StoredFormData, details: EventDetails | null) {
  if (details?.album === "no") return "Ne";
  if (details?.album === "yes") return albumLabel(details.albumSize, details.albumColor) || "Da";
  if (!form.albumSize) return null;
  return `${albumSizeLabels[form.albumSize]}${form.albumColor ? `, ${albumColorLabels[form.albumColor]}` : ""}`;
}

export async function listConfirmedEvents(): Promise<CalendarEvent[]> {
  const rows = (await sql()`
    SELECT i.id, i.form_data, i.crew, i.crew_students, i.note, e.data AS details, le.hours::float8 AS ledger_hours,
      le.start_time AS ledger_start_time, le.location AS ledger_location,
      (SELECT o.options FROM offers o WHERE o.inquiry_id = i.id ORDER BY o.sent_at IS NULL, o.sent_at DESC, o.created_at DESC LIMIT 1) AS offer_options
    FROM inquiries i
    LEFT JOIN event_details e ON e.inquiry_id = i.id
    LEFT JOIN ledger_events le ON le.inquiry_id = i.id
    WHERE i.status = 'confirmed'
  `) as {
    id: number;
    form_data: StoredFormData;
    crew: string | null;
    crew_students: string[];
    note: string | null;
    details: EventDetails | null;
    ledger_hours: number | null;
    ledger_start_time: string | null;
    ledger_location: string | null;
    offer_options: Parameters<typeof tableInfo>[1];
  }[];

  return rows.flatMap((row) => {
    const date = toDateKey(row.form_data.date);
    // Koledar shows booths and table rentals only, not QR galerija, photography or other equipment.
    if (!date || !showsInCalendar(row.form_data)) return [];
    const details = row.details;
    return [{
      id: row.id,
      date,
      name: row.form_data.name,
      // What we typed in Dogodki wins; otherwise the customer's own answers, which are more precise
      // than what they picked in the inquiry.
      location: row.ledger_location?.trim() || details?.location || row.form_data.location || "",
      // Hours typed in Dogodki win over what the customer picked.
      hours: row.ledger_hours !== null ? String(row.ledger_hours).replace(".", ",") : details?.hours || row.form_data.hours,
      type: row.form_data.type,
      startTime: row.ledger_start_time?.trim() || details?.startTime || row.form_data.startTime || null,
      crew: row.crew,
      crewStudents: row.crew_students,
      note: row.note,
      contact: row.form_data.email,
      album: calendarAlbum(row.form_data, details),
      detailsSubmitted: Boolean(details),
      contactName: details?.contactName || row.form_data.name || null,
      phone: details?.contactPhone || row.form_data.phone || null,
      background: details?.background || null,
      ...tableInfo(row.form_data.equipmentSummary, row.offer_options),
    }];
  }).sort((a, b) => a.date.localeCompare(b.date) || (a.startTime ?? "").localeCompare(b.startTime ?? ""));
}
