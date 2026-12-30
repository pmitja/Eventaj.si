import { eventTypeText, type EventDetails } from "@/lib/event-details/schema";
import { NO_DELIVERY } from "@/lib/ledger/lists";
import type { OfferOptions } from "@/lib/offers/schema";
import { serviceForInquiry, tableSelectionFromInquiry } from "@/lib/offers/services";
import { toDateKey } from "@/lib/slovenian-date";
import type { StoredFormData } from "./inquiries";
import { sql } from "./index";
import { createYear, insertLedgerRow } from "./ledger";

// Inquiry type → "Storitev" in Dogodki. Equipment rentals are not photo booth events.
const SERVICES: Partial<Record<StoredFormData["type"], string>> = { basic: "Photo Booth", "360": "360° Booth", both: "Bundle" };

// Same names as the album items in Zaloga, so stock usage keeps counting them.
function stockAlbum(size: string | undefined, color: string | undefined) {
  if (size !== "small" && size !== "large") return null;
  const name = size === "large" ? "Veliki album" : "Mali album";
  return `${name} ${color === "white" ? "z belimi platnicami" : "s črnimi platnicami"}`;
}

function album(form: StoredFormData, details: EventDetails | null) {
  if (details) return details.album === "yes" ? stockAlbum(details.albumSize, details.albumColor) : null;
  return stockAlbum(form.albumSize, form.albumColor);
}

// The rest of the event-details form, as Dogodki shows it. Empty answers stay empty.
function formAnswers(details: EventDetails | null) {
  const value = (text: string | undefined) => text?.trim() || null;
  return {
    eventType: details ? value(eventTypeText(details)) : null,
    onsiteContact: details ? value([details.contactName?.trim(), details.contactPhone?.trim()].filter(Boolean).join(", ")) : null,
    background: value(details?.background),
    frame: value(details?.frameIdea),
    frame360: value(details?.frame360Idea),
    music: value(details?.music),
  };
}

type Linked = { id: number; year: number; transfer: number | null; cash: number | null; paid: boolean };

// The offer the customer accepted: the last one sent, else the last one made.
async function acceptedOffer(inquiryId: number) {
  const offers = (await sql()`
    SELECT o.options, o.content,
      CASE WHEN i.form_data->>'selectedOfferId'=o.id::text AND i.form_data->>'hours'=o.options->>'compareHours'
        THEN (o.options->'variants'->1->>'total')::float8 ELSE o.total::float8 END AS total
    FROM offers o JOIN inquiries i ON i.id=o.inquiry_id WHERE o.inquiry_id = ${inquiryId}
    ORDER BY o.sent_at IS NULL, o.sent_at DESC, o.created_at DESC LIMIT 1
  `) as { options: OfferOptions; content: { dogodek?: { lokacija?: string } }; total: number }[];
  return offers[0] ?? null;
}

// A confirmed booth inquiry keeps one row in Poslovanje → Dogodki, plus a Študenti row per student
// going. Only what the inquiry knows is written (date, client, hours, service, album, execution) and
// the accepted offer's total as Nakazilo, marked not paid yet: after the event the row waits in
// "Opravljeni, čaka plačilo" until someone marks it paid. Km and cartridge stay manual. Kontakt gets the inquiry's e-mail unless someone typed another. The inquiry's note fills Opombe when the row is first made. Rows nobody has touched are removed again when the
// inquiry stops being confirmed.
// The event-details form also fills start time, location, event type, on-site contact, background, frame
// and music. A value typed in Dogodki is kept: a field follows the form only while it is empty or still
// holds what the customer sent before (`previous`, passed in when the customer sends the form again).
export async function syncInquiryToLedger(inquiryId: number, previous: EventDetails | null = null) {
  const rows = (await sql()`
    SELECT i.status, i.form_data, i.crew, i.crew_students, i.note, e.data AS details
    FROM inquiries i LEFT JOIN event_details e ON e.inquiry_id = i.id
    WHERE i.id = ${inquiryId}
  `) as { status: string; form_data: StoredFormData; crew: string | null; crew_students: string[]; note: string | null; details: EventDetails | null }[];
  const linked = (await sql()`
    SELECT id, year, transfer::float8 AS transfer, cash::float8 AS cash, paid FROM ledger_events WHERE inquiry_id = ${inquiryId}
  `) as Linked[];
  const row = rows[0];
  const offer = await acceptedOffer(inquiryId);
  if (row && serviceForInquiry(row.form_data) === "tables") return syncTableRental(inquiryId, row);
  const service = row ? SERVICES[row.form_data.type] : undefined;
  const date = row ? toDateKey(row.form_data.date) : null;

  if (!row || row.status !== "confirmed" || !service || !date) {
    if (linked[0]) await removeUntouched(linked[0], offer?.total ?? null);
    return;
  }

  const year = Number(date.slice(0, 4));
  const years = (await sql()`SELECT 1 FROM ledger_years WHERE year = ${year}`) as unknown[];
  if (years.length === 0) await createYear(year);

  const by = `Povpraševanje #${inquiryId}`;
  const albumName = album(row.form_data, row.details);
  const packageHours = Number(row.form_data.hours) || null;
  const extraHours = offer?.options.hours === row.form_data.hours || offer?.options.compareHours === row.form_data.hours ? offer?.options.extraHours ?? 0 : 0;
  const inquiryHours = packageHours && packageHours + extraHours;
  const hours = Number(row.details?.hours) || inquiryHours;
  // Hours typed in Dogodki are kept; only a row still holding the inquiry's hours follows the customer.
  // Start time and location come from what the customer told us. The exact address from the event-details
  // form replaces the town from the inquiry, but a value someone typed in Dogodki is kept.
  const startTime = row.details?.startTime || row.form_data.startTime || null;
  const location = row.details?.location?.trim() || row.form_data.location?.trim() || null;
  const answers = formAnswers(row.details);
  const before = formAnswers(previous);
  const fields = { date, client: row.form_data.name, hours, service, albumUsed: Boolean(albumName), album: albumName, execution: row.crew };
  const total = offer?.total ?? null;

  let eventId: number;
  if (linked[0]) {
    eventId = linked[0].id;
    await sql()`
      UPDATE ledger_events SET year = ${year}, date = ${date}, client = ${fields.client}, contact = COALESCE(contact, ${row.form_data.email || null}),
        hours = CASE WHEN hours IS NULL OR hours = ${inquiryHours} THEN ${hours} ELSE hours END, service = ${service},
        start_time = CASE WHEN start_time IS NULL OR start_time = ${previous?.startTime || row.form_data.startTime || null} THEN COALESCE(${startTime}, start_time) ELSE start_time END,
        location = CASE WHEN location IS NULL OR lower(trim(location)) IN (lower(trim(${row.form_data.location || null})), lower(trim(${previous?.location || null})))
          THEN COALESCE(${location}, location) ELSE location END,
        event_type = CASE WHEN event_type IS NULL OR event_type = ${before.eventType} THEN ${answers.eventType} ELSE event_type END,
        onsite_contact = CASE WHEN onsite_contact IS NULL OR onsite_contact = ${before.onsiteContact} THEN ${answers.onsiteContact} ELSE onsite_contact END,
        background = CASE WHEN background IS NULL OR background = ${before.background} THEN ${answers.background} ELSE background END,
        frame = CASE WHEN frame IS NULL OR frame = ${before.frame} THEN ${answers.frame} ELSE frame END,
        frame_360 = CASE WHEN frame_360 IS NULL OR frame_360 = ${before.frame360} THEN ${answers.frame360} ELSE frame_360 END,
        music = CASE WHEN music IS NULL OR music = ${before.music} THEN ${answers.music} ELSE music END,
        album_used = ${fields.albumUsed}, album = ${albumName}, execution = ${row.crew},
        -- A row with no money yet gets the offer's total, still to be paid; an amount already there is kept.
        paid = CASE WHEN transfer IS NULL AND cash IS NULL AND ${total}::numeric IS NOT NULL THEN false ELSE paid END,
        transfer = CASE WHEN transfer IS NULL AND cash IS NULL THEN ${total}::numeric ELSE transfer END,
        updated_by = ${by}, updated_at = now()
      WHERE id = ${eventId}
    `;
  } else {
    const inserted = await insertLedgerRow("events", year, by, {
      ...fields,
      ...answers,
      contact: row.form_data.email || null,
      notes: row.note,
      startTime,
      location,
      transfer: total,
      paid: "NE",
    });
    eventId = Number(inserted.id);
    await sql()`UPDATE ledger_events SET inquiry_id = ${inquiryId} WHERE id = ${eventId}`;
  }

  const students = (await sql()`
    SELECT id, student, amount, paid, worked_hours IS NOT NULL OR km IS NOT NULL OR extension_hours IS NOT NULL OR reported_cartridge IS NOT NULL AS reported FROM ledger_students WHERE event_id = ${eventId}
  `) as { id: number; student: string | null; amount: string | null; paid: boolean; reported: boolean }[];
  const wanted = new Set(row.crew_students);
  for (const student of wanted) {
    if (!students.some((s) => s.student === student)) {
      await sql()`INSERT INTO ledger_students (year, event_id, student, updated_by) VALUES (${year}, ${eventId}, ${student}, ${by})`;
    }
  }
  for (const s of students) {
    if (s.student && !wanted.has(s.student) && s.amount === null && !s.paid && !s.reported) await sql()`DELETE FROM ledger_students WHERE id = ${s.id}`;
  }
  await sql()`UPDATE ledger_students SET year = ${year} WHERE event_id = ${eventId} AND year <> ${year}`;
}

const formAlbum = (details: EventDetails) => (details.album === "yes" ? stockAlbum(details.albumSize, details.albumColor) : null);

// A Dogodki row made by hand (no inquiry) can get the event-details form too. Its answers fill the row
// the same way: a field follows the form only while it is empty or still holds what the customer sent
// before, so whatever was typed in Dogodki is kept.
export async function syncEventDetailsToLedgerRow(eventId: number, previous: EventDetails | null = null) {
  const rows = (await sql()`SELECT data FROM event_details WHERE event_id = ${eventId}`) as { data: EventDetails | null }[];
  const details = rows[0]?.data;
  if (!details) return;

  const answers = formAnswers(details);
  const before = formAnswers(previous);
  const albumName = formAlbum(details);
  const previousAlbum = previous ? formAlbum(previous) : null;
  const hours = Number(details.hours) || null;
  const previousHours = Number(previous?.hours) || null;
  const startTime = details.startTime?.trim() || null;
  const location = details.location?.trim() || null;
  // Album follows the form while none is picked (and "Album?" is not ticked by hand) or it is still the form's.
  await sql()`
    UPDATE ledger_events SET
      hours = CASE WHEN hours IS NULL OR hours = ${previousHours} THEN COALESCE(${hours}, hours) ELSE hours END,
      start_time = CASE WHEN start_time IS NULL OR start_time = ${previous?.startTime?.trim() || null} THEN COALESCE(${startTime}, start_time) ELSE start_time END,
      location = CASE WHEN location IS NULL OR trim(location) = ${previous?.location?.trim() || null} THEN COALESCE(${location}, location) ELSE location END,
      event_type = CASE WHEN event_type IS NULL OR event_type = ${before.eventType} THEN ${answers.eventType} ELSE event_type END,
      onsite_contact = CASE WHEN onsite_contact IS NULL OR onsite_contact = ${before.onsiteContact} THEN ${answers.onsiteContact} ELSE onsite_contact END,
      background = CASE WHEN background IS NULL OR background = ${before.background} THEN ${answers.background} ELSE background END,
      frame = CASE WHEN frame IS NULL OR frame = ${before.frame} THEN ${answers.frame} ELSE frame END,
      frame_360 = CASE WHEN frame_360 IS NULL OR frame_360 = ${before.frame360} THEN ${answers.frame360} ELSE frame_360 END,
      music = CASE WHEN music IS NULL OR music = ${before.music} THEN ${answers.music} ELSE music END,
      album_used = CASE WHEN (album IS NULL AND NOT album_used) OR album = ${previousAlbum} THEN ${Boolean(albumName)} ELSE album_used END,
      album = CASE WHEN (album IS NULL AND NOT album_used) OR album = ${previousAlbum} THEN ${albumName} ELSE album END,
      updated_by = 'Obrazec za dogodek', updated_at = now()
    WHERE id = ${eventId}
  `;
}

type LinkedRental = { id: number; updatedBy: string | null };

// A confirmed standing-table inquiry keeps one row in Poslovanje → Najem miz with what the offer
// knows: date, client, location, number of tables, amount and who delivers (the inquiry's crew).
// The amount goes to Nakazilo, since offers ask for a bank transfer, marked not paid yet: it only
// counts as money in (and in the fund) once someone marks it paid. Km and pickup stay manual.
async function syncTableRental(inquiryId: number, row: { status: string; form_data: StoredFormData; crew: string | null; note: string | null }) {
  const linked = (await sql()`
    SELECT id, updated_by AS "updatedBy" FROM ledger_table_rentals WHERE inquiry_id = ${inquiryId}
  `) as LinkedRental[];
  const date = toDateKey(row.form_data.date);
  const by = `Povpraševanje #${inquiryId}`;

  if (row.status !== "confirmed" || !date) {
    // Only a row nobody has edited since it was written goes away again.
    if (linked[0] && linked[0].updatedBy === by) await sql()`DELETE FROM ledger_table_rentals WHERE id = ${linked[0].id}`;
    return;
  }

  const offer = await acceptedOffer(inquiryId);

  const year = Number(date.slice(0, 4));
  const years = (await sql()`SELECT 1 FROM ledger_years WHERE year = ${year}`) as unknown[];
  if (years.length === 0) await createYear(year);

  const tableCount = offer?.options.tableCount ?? tableSelectionFromInquiry(row.form_data.equipmentSummary).count;
  const location = offer?.content.dogodek?.lokacija || row.form_data.location || null;
  const deliveredBy = row.crew ?? (offer?.options.pickup ? NO_DELIVERY : null);
  const transfer = offer ? offer.total : null;

  if (linked[0]) {
    // Money already in the row (typed in or from an earlier sync) is never overwritten. updated_by is
    // left alone so a row someone has edited is not mistaken for an untouched one.
    await sql()`
      UPDATE ledger_table_rentals SET year = ${year}, date = ${date}, client = ${row.form_data.name}, location = ${location},
        table_count = ${tableCount}, delivered_by = ${deliveredBy},
        paid = CASE WHEN transfer IS NULL AND cash IS NULL AND ${transfer}::numeric IS NOT NULL THEN false ELSE paid END,
        transfer = CASE WHEN transfer IS NULL AND cash IS NULL THEN ${transfer}::numeric ELSE transfer END
      WHERE id = ${linked[0].id}
    `;
    return;
  }
  const inserted = await insertLedgerRow("tables", year, by, {
    date,
    client: row.form_data.name,
    location,
    tableCount,
    transfer,
    paid: "NE",
    deliveredBy,
    notes: row.note,
  });
  await sql()`UPDATE ledger_table_rentals SET inquiry_id = ${inquiryId} WHERE id = ${Number(inserted.id)}`;
}

// A note written on the inquiry later replaces Opombe on its Dogodki / Najem miz row.
export async function syncInquiryNoteToLedger(inquiryId: number, note: string | null) {
  await sql()`UPDATE ledger_events SET notes = ${note} WHERE inquiry_id = ${inquiryId}`;
  await sql()`UPDATE ledger_table_rentals SET notes = ${note} WHERE inquiry_id = ${inquiryId}`;
}

// Before an inquiry is deleted: its Dogodki or Najem miz row goes too, unless it already holds bookkeeping.
export async function dropInquiryFromLedger(inquiryId: number) {
  const linked = (await sql()`
    SELECT id, year, transfer::float8 AS transfer, cash::float8 AS cash, paid FROM ledger_events WHERE inquiry_id = ${inquiryId}
  `) as Linked[];
  if (linked[0]) await removeUntouched(linked[0], (await acceptedOffer(inquiryId))?.total ?? null);
  await sql()`
    DELETE FROM ledger_table_rentals WHERE inquiry_id = ${inquiryId} AND updated_by = ${`Povpraševanje #${inquiryId}`}
  `;
}

// Once money is entered (or a student is paid or has logged hours/km) the row is real bookkeeping and stays.
// The offer's total that the sync wrote, still unpaid, is not: it is only what we expect to be paid.
async function removeUntouched(event: Linked, offerTotal: number | null) {
  const synced = event.transfer !== null && event.transfer === offerTotal && !event.paid;
  if (event.cash !== null || (event.transfer !== null && !synced)) return;
  const paid = (await sql()`
    SELECT 1 FROM ledger_students WHERE event_id = ${event.id}
      AND (amount IS NOT NULL OR paid OR worked_hours IS NOT NULL OR km IS NOT NULL OR extension_hours IS NOT NULL OR reported_cartridge IS NOT NULL)
  `) as unknown[];
  if (paid.length) return;
  await sql()`DELETE FROM ledger_students WHERE event_id = ${event.id}`;
  await sql()`DELETE FROM ledger_events WHERE id = ${event.id}`;
}

// Picks who works a Dogodki or Najem miz row: a Študenti row per student. Rows of students taken off
// go away, unless they already hold an amount or payment. A row made from an inquiry keeps the
// inquiry's crew in step, so the next sync does not undo the choice.
export async function setRowStudents(kind: "event" | "rental", id: number, students: string[], by: string) {
  const rows = (kind === "event"
    ? await sql()`SELECT year, inquiry_id FROM ledger_events WHERE id = ${id}`
    : await sql()`SELECT year, inquiry_id FROM ledger_table_rentals WHERE id = ${id}`) as { year: number; inquiry_id: number | null }[];
  const row = rows[0];
  if (!row) throw new Error(kind === "event" ? "Dogodek ne obstaja" : "Najem miz ne obstaja");

  const wanted = [...new Set(students.map((s) => s.trim()).filter(Boolean))];
  const current = (kind === "event"
    ? await sql()`SELECT id, student, amount, paid, worked_hours IS NOT NULL OR km IS NOT NULL OR extension_hours IS NOT NULL OR reported_cartridge IS NOT NULL AS reported FROM ledger_students WHERE event_id = ${id}`
    : await sql()`SELECT id, student, amount, paid, worked_hours IS NOT NULL OR km IS NOT NULL OR extension_hours IS NOT NULL OR reported_cartridge IS NOT NULL AS reported FROM ledger_students WHERE rental_id = ${id}`) as {
    id: number;
    student: string | null;
    amount: string | null;
    paid: boolean;
    reported: boolean;
  }[];

  const locked = current.filter((s) => s.student && !wanted.includes(s.student) && (s.amount !== null || s.paid || s.reported));
  if (locked.length) {
    throw new Error(`${locked.map((s) => s.student).join(", ")} ima že vpisan znesek, plačilo ali ure/km – odstrani v zavihku Študenti`);
  }
  for (const s of current) {
    if (s.student && !wanted.includes(s.student)) await sql()`DELETE FROM ledger_students WHERE id = ${s.id}`;
  }
  for (const student of wanted) {
    if (current.some((s) => s.student === student)) continue;
    if (kind === "event") {
      await sql()`INSERT INTO ledger_students (year, event_id, student, updated_by) VALUES (${row.year}, ${id}, ${student}, ${by})`;
    } else {
      await sql()`INSERT INTO ledger_students (year, rental_id, student, updated_by) VALUES (${row.year}, ${id}, ${student}, ${by})`;
    }
  }
  if (row.inquiry_id !== null) {
    await sql()`UPDATE inquiries SET crew_students = ${JSON.stringify(wanted)}::jsonb WHERE id = ${row.inquiry_id}`;
  }
  return wanted;
}
