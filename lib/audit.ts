// Writes the change log (/admin/dnevnik): who added, changed or deleted what, and when. Entries are
// written after the change succeeded; a failed entry is only logged to the console.
import { getAdminUser } from "@/lib/admin-auth";
import { fieldLabel, formatAuditDate, sameAuditValue } from "@/lib/audit-labels";
import { sql } from "@/lib/db";
import { insertAuditEntry, type AuditChange, type NewAuditEntry } from "@/lib/db/audit-log";
import { getEventDetailsByToken } from "@/lib/db/event-details";
import { LEDGER_TABLES, type LedgerTableName } from "@/lib/ledger/schema";

export type AuditActor = { name: string; email: string | null };

export const SYSTEM_ACTOR: AuditActor = { name: "Sistem", email: null };

// Customers have no account; the name they typed is all we know.
export function customerActor(name?: string | null): AuditActor {
  return { name: `${name?.trim() || "Neznana stranka"} (stranka)`, email: null };
}

type Entry = Omit<NewAuditEntry, "actor" | "actorEmail"> & { by?: AuditActor };

// Without `by` the signed-in user is the actor.
export async function audit({ by, ...entry }: Entry) {
  let actor = by;
  if (!actor) {
    const user = await getAdminUser().catch(() => null);
    actor = user ? { name: user.name, email: user.email } : { name: "Neznan uporabnik", email: null };
  }
  await insertAuditEntry({ ...entry, actor: actor.name, actorEmail: actor.email });
}

// Fields whose value differs between two versions of the same record. `labels` names the fields;
// without a label the field key is shown.
export function diffRecords(
  before: Record<string, unknown> | null | undefined,
  after: Record<string, unknown> | null | undefined,
  labels: Record<string, string> = {},
): AuditChange[] {
  const keys = new Set([...Object.keys(before ?? {}), ...Object.keys(after ?? {})]);
  return [...keys]
    .filter((key) => !sameAuditValue(before?.[key], after?.[key]))
    .map((key) => ({ field: labels[key] ?? key, from: before?.[key] ?? null, to: after?.[key] ?? null }));
}

export function change(field: string, from: unknown, to: unknown): AuditChange[] {
  return sameAuditValue(from, to) ? [] : [{ field, from, to }];
}

// ---------- Povpraševanja ----------

export function inquiryLabel(inquiry: { id: number; formData: { name?: string; date?: string } }) {
  const name = inquiry.formData.name?.trim();
  const date = inquiry.formData.date ? formatAuditDate(inquiry.formData.date) : null;
  return [`#${inquiry.id}`, name, date].filter(Boolean).join(" · ");
}

// Everything that goes with an inquiry when it is deleted: the inquiry, its offers, the event form and
// the Dogodki row made from it.
export async function inquirySnapshot(id: number) {
  const rows = (await sql()`
    SELECT row_to_json(i) AS inquiry,
      (SELECT COALESCE(json_agg(row_to_json(o) ORDER BY o.created_at), '[]'::json) FROM offers o WHERE o.inquiry_id = i.id) AS offers,
      (SELECT row_to_json(d) FROM event_details d WHERE d.inquiry_id = i.id) AS "eventDetails",
      (SELECT row_to_json(e) FROM ledger_events e WHERE e.inquiry_id = i.id) AS "ledgerEvent"
    FROM inquiries i WHERE i.id = ${id}
  `) as Record<string, unknown>[];
  return rows[0] ?? null;
}

// ---------- Poslovanje ----------

export type LedgerRowSnapshot = Record<string, unknown> & { id: number; year: number };

// The row as stored (snake_case columns), plus for a Študenti row the event or rental it belongs to.
export async function ledgerRowSnapshot(name: LedgerTableName, id: number): Promise<LedgerRowSnapshot | null> {
  const { table } = LEDGER_TABLES[name];
  const rows = (await sql().query(`SELECT row_to_json(t) AS row FROM ${table} t WHERE t.id = $1`, [id])) as {
    row: LedgerRowSnapshot;
  }[];
  const row = rows[0]?.row ?? null;
  if (row && name === "students") {
    const link = row.event_id
      ? await sql()`SELECT code, client, date FROM ledger_events WHERE id = ${row.event_id as number}`
      : row.rental_id
        ? await sql()`SELECT code, client, date FROM ledger_table_rentals WHERE id = ${row.rental_id as number}`
        : [];
    const linked = (link as { code: string | null; client: string | null; date: string | null }[])[0];
    if (linked) row.linked = [linked.code, linked.client].filter(Boolean).join(" ");
  }
  return row;
}

function text(value: unknown) {
  return value === null || value === undefined || value === "" ? null : String(value);
}

function day(value: unknown) {
  const date = text(value);
  return date ? formatAuditDate(date.slice(0, 10)) : null;
}

// Says which row it is, the way it reads in the table: "EVT-012 · Novak · 3. 5. 2026".
export function ledgerRowLabel(name: LedgerTableName, row: Record<string, unknown> | null) {
  if (!row) return "";
  const parts: (string | null)[] = (() => {
    switch (name) {
      case "events":
      case "tables":
        return [text(row.code), text(row.client), day(row.date)];
      case "costs":
        return [day(row.date), text(row.description) ?? text(row.category), row.amount != null ? `${row.amount} €` : null];
      case "students":
        return [text(row.student), text(row.linked)];
      case "stock":
        return [text(row.name)];
      case "work":
        return [text(row.person), day(row.date), text(row.kind)];
      case "social":
        return [text(row.person), day(row.date)];
    }
  })();
  return parts.filter(Boolean).join(" · ") || `#${row.id}`;
}

// The stored value of a field (UI key) in a snapshot; a Študenti link is "e:12" / "t:4" as in the UI.
export function ledgerFieldValue(name: LedgerTableName, field: string, row: Record<string, unknown> | null) {
  const def = LEDGER_TABLES[name].fields[field];
  if (!def || !row) return null;
  if (def.type === "link") return row[def.event] ? `e:${row[def.event]}` : row[def.rental] ? `t:${row[def.rental]}` : null;
  return row[def.col] ?? null;
}

// The event behind a student schedule key: "i12" an inquiry, "e12" a Dogodki row, "t12" a Najem miz row.
export async function scheduleKeyLabel(key: string) {
  const match = /^([iet])(\d+)$/.exec(key);
  if (!match) return key;
  const id = Number(match[2]);
  if (match[1] === "i") {
    const rows = (await sql()`SELECT form_data->>'name' AS name, form_data->>'date' AS date FROM inquiries WHERE id = ${id}`) as {
      name: string | null;
      date: string | null;
    }[];
    return rows[0] ? inquiryLabel({ id, formData: { name: rows[0].name ?? undefined, date: rows[0].date ?? undefined } }) : `#${id}`;
  }
  const name = match[1] === "e" ? "events" : "tables";
  return ledgerRowLabel(name, await ledgerRowSnapshot(name, id)) || key;
}

// ---------- Obrazec za dogodek ----------

export const EVENT_DETAILS_LABELS: Record<string, string> = {
  location: "Točna lokacija",
  eventType: "Vrsta dogodka",
  eventTypeOther: "Vrsta dogodka (drugo)",
  startTime: "Pričetek najema",
  hours: "Trajanje (h)",
  contactName: "Kontaktna oseba",
  contactPhone: "Telefon kontaktne osebe",
  album: "Album",
  albumSize: "Velikost albuma",
  albumColor: "Barva albuma",
  frameIdea: "Okvir",
  background: "Ozadje",
  frame360Idea: "Okvir 360°",
  music: "Glasba 360°",
};

// Where an entry about the event form belongs and who made it. The form is opened by its token, by
// the customer or by one of us (we link to the same form), so a signed-in user wins.
export async function eventFormAuditContext(token: string) {
  const [page, user] = await Promise.all([getEventDetailsByToken(token), getAdminUser().catch(() => null)]);
  const by: AuditActor = user ? { name: user.name, email: user.email } : customerActor(page?.client);
  const label = [page?.client, page?.date ? formatAuditDate(page.date.slice(0, 10)) : null].filter(Boolean).join(" · ");
  if (page && "inquiryId" in page.owner) {
    return { by, area: "inquiries" as const, entity: "inquiry", entityId: page.owner.inquiryId, label: `#${page.owner.inquiryId} ${label}`.trim() };
  }
  const eventId = page && "eventId" in page.owner ? page.owner.eventId : null;
  return { by, area: "ledger" as const, entity: "ledger:events", entityId: eventId, label: label || "dogodek" };
}

export async function auditEventForm(
  token: string,
  entry: { action: NewAuditEntry["action"]; summary: (label: string) => string; details?: NewAuditEntry["details"] },
) {
  try {
    const { label, ...context } = await eventFormAuditContext(token);
    await audit({ ...context, action: entry.action, summary: entry.summary(label), details: entry.details });
  } catch (error) {
    console.error("Zapis v dnevnik sprememb ni uspel:", error);
  }
}

export { fieldLabel };
