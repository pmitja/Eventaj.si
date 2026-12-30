import { type StudentFeedback, computeOverview, parseClockHours } from "@/lib/ledger/compute";
import { defaultLists, LIST_KEYS, type LedgerLists, type ListKey } from "@/lib/ledger/lists";
import { LEDGER_TABLES, type FieldDef, type FieldType, type LedgerTableName, type LedgerYear } from "@/lib/ledger/schema";
import { standingTable } from "@/content/eventaj/equipment";
import { sql } from "./index";
import { dropStudentCost, studentPayState, syncStudentCost } from "./student-costs";
import { tableInfo } from "./table-info";

// Name of the standing-table item on the Oprema sheet; Koledar shows only those rentals.
const TABLES_ITEM = standingTable.name;

export type LedgerValue = string | number | boolean | null;

// Identifiers below come only from LEDGER_TABLES, never from user input.
function selectList(name: LedgerTableName) {
  const columns = Object.entries(LEDGER_TABLES[name].fields).map(([key, def]) => {
    if (def.type === "link") {
      const { event, rental } = def;
      return `CASE WHEN ${event} IS NOT NULL THEN 'e:' || ${event} WHEN ${rental} IS NOT NULL THEN 't:' || ${rental} END AS "${key}"`;
    }
    if (def.type === "date") return `to_char(${def.col}, 'YYYY-MM-DD') AS "${key}"`;
    if (def.type === "number") return `${def.col}::float8 AS "${key}"`;
    return `${def.col} AS "${key}"`;
  });
  if (name === "events" || name === "tables") columns.push(offerPrice(LEDGER_TABLES[name].table));
  return ["id", ...columns].join(", ");
}

async function selectRows<T>(name: LedgerTableName, year: number) {
  const { table, order } = LEDGER_TABLES[name];
  return (await sql().query(`SELECT ${selectList(name)} FROM ${table} WHERE year = $1 ORDER BY ${order}`, [year])) as T[];
}

export async function listYears() {
  const rows = (await sql()`SELECT year FROM ledger_years ORDER BY year`) as { year: number }[];
  return rows.map((row) => row.year);
}

export async function getLedgerYear(year: number): Promise<LedgerYear | null> {
  const years = (await sql()`
    SELECT fund_opening::float8 AS "fundOpening", fuel_price::float8 AS "fuelPrice" FROM ledger_years WHERE year = ${year}
  `) as { fundOpening: number; fuelPrice: number }[];
  if (!years[0]) return null;
  const [events, costs, students, tables, stock, work, social] = await Promise.all([
    selectRows<LedgerYear["events"][number]>("events", year),
    selectRows<LedgerYear["costs"][number]>("costs", year),
    selectRows<LedgerYear["students"][number]>("students", year),
    selectRows<LedgerYear["tables"][number]>("tables", year),
    selectRows<LedgerYear["stock"][number]>("stock", year),
    selectRows<LedgerYear["work"][number]>("work", year),
    selectRows<LedgerYear["social"][number]>("social", year),
  ]);
  return { year, ...years[0], events, costs, students, tables, stock, work, social };
}

export async function getLists(): Promise<LedgerLists> {
  const rows = (await sql()`SELECT key, items FROM ledger_lists`) as { key: string; items: string[] }[];
  const lists = defaultLists();
  for (const row of rows) {
    if ((LIST_KEYS as string[]).includes(row.key)) lists[row.key as ListKey] = row.items;
  }
  return lists;
}

export async function saveList(key: ListKey, items: string[]) {
  await sql()`
    INSERT INTO ledger_lists (key, items) VALUES (${key}, ${JSON.stringify(items)}::jsonb)
    ON CONFLICT (key) DO UPDATE SET items = EXCLUDED.items
  `;
}

export function parseValue(type: FieldType, raw: LedgerValue): LedgerValue {
  if (type === "bool") return raw === true || raw === "true" || raw === "DA";
  if (raw === null || raw === undefined) return null;
  const text = String(raw).trim();
  if (text === "") return null;
  if (type === "number") {
    // Hours written as h:mm: "6:40" → 6,67.
    const clock = parseClockHours(text);
    if (clock !== null) return clock;
    // Accept Slovenian input: "1.234,50" or "1234,5" or "1234.5".
    const normalized = text.includes(",") ? text.replace(/\./g, "").replace(",", ".") : text;
    const value = Number(normalized.replace(/[€\s]/g, ""));
    if (!Number.isFinite(value)) throw new Error(`Neveljavna številka: ${text}`);
    return value;
  }
  if (type === "date") {
    const iso = /^(\d{4})-(\d{2})-(\d{2})$/.exec(text);
    const local = /^(\d{1,2})\.\s*(\d{1,2})\.\s*(\d{4})$/.exec(text);
    const parts = iso ? [iso[1], iso[2], iso[3]] : local ? [local[3], local[2], local[1]] : null;
    if (!parts) throw new Error(`Neveljaven datum: ${text}`);
    const [y, m, d] = parts;
    return `${y}-${m.padStart(2, "0")}-${d.padStart(2, "0")}`;
  }
  if (type === "link" && !LINK.test(text)) throw new Error(`Neveljavna povezava: ${text}`);
  return text;
}

const LINK = /^([et]):(\d+)$/;

// DB columns a parsed field value is written to.
function assignments(def: FieldDef, value: LedgerValue): [string, LedgerValue][] {
  if (def.type !== "link") return [[def.col, value]];
  const match = typeof value === "string" ? LINK.exec(value) : null;
  return [
    [def.event, match?.[1] === "e" ? Number(match[2]) : null],
    [def.rental, match?.[1] === "t" ? Number(match[2]) : null],
  ];
}

export async function updateLedgerField(
  name: LedgerTableName,
  id: number,
  field: string,
  raw: LedgerValue,
  userEmail: string,
) {
  const def = LEDGER_TABLES[name].fields[field];
  if (!def) throw new Error(`Neznano polje ${field}`);
  const value = parseValue(def.type, raw);
  const sets = assignments(def, value);
  const n = sets.length;
  const before = name === "students" ? await studentPayState(id) : null;
  await sql().query(
    `UPDATE ${LEDGER_TABLES[name].table} SET ${sets.map(([col], i) => `${col} = $${i + 1}`).join(", ")}, updated_by = $${n + 1}, updated_at = now() WHERE id = $${n + 2}`,
    [...sets.map(([, v]) => v), userEmail, id],
  );
  if (name === "students") await syncStudentCost(id, before, userEmail);
  // A row made from an inquiry keeps the inquiry's crew in step: Koledar reads it, and the next
  // sync would otherwise put the old name back.
  if (name === "events" && field === "execution") {
    await sql()`UPDATE inquiries SET crew = ${value as string | null} WHERE id = (SELECT inquiry_id FROM ledger_events WHERE id = ${id})`;
  }
  if (name === "tables" && field === "deliveredBy") {
    await sql()`UPDATE inquiries SET crew = ${value as string | null} WHERE id = (SELECT inquiry_id FROM ledger_table_rentals WHERE id = ${id})`;
  }
  return value;
}

function nextCode(prefix: string, codes: (string | null)[]) {
  const max = codes.reduce((top, code) => {
    const match = code?.match(/(\d+)$/);
    return match ? Math.max(top, Number(match[1])) : top;
  }, 0);
  return `${prefix}-${String(max + 1).padStart(3, "0")}`;
}

export type LedgerCounts = Record<LedgerTableName, number>;

// Row counts per year for the sidebar, in one round trip.
export async function getLedgerCounts(): Promise<Record<number, LedgerCounts>> {
  const rows = (await sql()`
    SELECT y.year,
      (SELECT count(*) FROM ledger_events e WHERE e.year = y.year)::int AS events,
      (SELECT count(*) FROM ledger_costs c WHERE c.year = y.year)::int AS costs,
      (SELECT count(*) FROM ledger_students s WHERE s.year = y.year)::int AS students,
      (SELECT count(*) FROM ledger_table_rentals t WHERE t.year = y.year)::int AS tables,
      (SELECT count(*) FROM ledger_stock k WHERE k.year = y.year)::int AS stock,
      (SELECT count(*) FROM ledger_work w WHERE w.year = y.year)::int AS work,
      (SELECT count(*) FROM ledger_social m WHERE m.year = y.year)::int AS social
    FROM ledger_years y
  `) as ({ year: number } & LedgerCounts)[];
  return Object.fromEntries(rows.map(({ year, ...counts }) => [year, counts]));
}

// `fields` are UI keys with raw form input; they are parsed like inline edits. A code given for
// events/tables wins over the generated one.
export async function insertLedgerRow(
  name: LedgerTableName,
  year: number,
  userEmail: string,
  fields: Record<string, LedgerValue> = {},
) {
  const { table } = LEDGER_TABLES[name];
  const values: Record<string, LedgerValue> = { year, updated_by: userEmail };
  for (const [key, raw] of Object.entries(fields)) {
    const def = LEDGER_TABLES[name].fields[key];
    if (!def) throw new Error(`Neznano polje ${key}`);
    const value = parseValue(def.type, raw);
    if (value !== null) for (const [col, v] of assignments(def, value)) values[col] = v;
  }
  if (name === "events" || name === "tables") {
    // A new row is not paid until someone marks it, so a past event without money waits in "čaka plačilo"
    // instead of landing in Zaključeni.
    values.paid ??= false;
    const rows = (await sql().query(`SELECT code FROM ${table} WHERE year = $1`, [year])) as { code: string | null }[];
    values.code ??= nextCode(name === "events" ? "EVT" : "OPR",rows.map((row) => row.code));
  }
  if (name === "stock") {
    const rows = (await sql()`SELECT COALESCE(MAX(position), 0) + 1 AS next FROM ledger_stock WHERE year = ${year}`) as {
      next: number;
    }[];
    values.position = rows[0].next;
  }
  const columns = Object.keys(values);
  const inserted = (await sql().query(
    `INSERT INTO ${table} (${columns.join(", ")}) VALUES (${columns.map((_, i) => `$${i + 1}`).join(", ")}) RETURNING id`,
    Object.values(values),
  )) as { id: number }[];
  if (name === "students") await syncStudentCost(inserted[0].id, null, userEmail);
  const rows = (await sql().query(`SELECT ${selectList(name)} FROM ${table} WHERE id = $1`, [inserted[0].id])) as Record<
    string,
    LedgerValue
  >[];
  return rows[0];
}

export async function deleteLedgerRow(name: LedgerTableName, id: number) {
  if (name === "students") await dropStudentCost(id);
  await sql().query(`DELETE FROM ${LEDGER_TABLES[name].table} WHERE id = $1`, [id]);
}

export async function setFundOpening(year: number, amount: number) {
  await sql()`UPDATE ledger_years SET fund_opening = ${amount} WHERE year = ${year}`;
}

export async function setFuelPrice(year: number, price: number) {
  await sql()`UPDATE ledger_years SET fuel_price = ${price} WHERE year = ${year}`;
}

// Offers sent this year for inquiries that did not become an event: work without a Dogodki row.
export async function countUnconfirmedOffers(year: number) {
  const rows = (await sql()`
    SELECT count(DISTINCT o.inquiry_id)::int AS n
    FROM offers o JOIN inquiries i ON i.id = o.inquiry_id
    WHERE o.sent_at IS NOT NULL AND extract(year FROM o.sent_at) = ${year} AND i.status <> 'confirmed'
  `) as { n: number }[];
  return rows[0]?.n ?? 0;
}

// A new year starts from where the previous one ended: same stock items with the current stock as
// opening quantity, and the money currently in the fund (Pregled!E26) as the opening balance.
// Both stay editable.
export async function createYear(year: number) {
  const previous = await getLedgerYear(year - 1);
  const overview = previous ? computeOverview(previous) : null;
  const opening = overview ? Math.round(overview.fundNow * 100) / 100 : 0;
  const created = (await sql()`
    INSERT INTO ledger_years (year, fund_opening) VALUES (${year}, ${opening})
    ON CONFLICT (year) DO NOTHING RETURNING year
  `) as { year: number }[];
  if (!created[0] || !overview) return;
  for (const [index, item] of overview.stock.entries()) {
    await sql()`
      INSERT INTO ledger_stock (year, position, name, type, opening, added, minimum)
      VALUES (${year}, ${index + 1}, ${item.name}, ${item.type}, ${item.current}, 0, ${item.minimum})
    `;
  }
}

type CalendarPayment = { offerPrice: number | null; transfer: number | null; cash: number | null; paid: boolean };

export type DoneEvent = CalendarPayment & {
  reports: StudentFeedback[];
  id: number;
  year: number;
  code: string | null;
  date: string;
  client: string | null;
  service: string | null;
  hours: number | null;
  km: number | null;
  albumUsed: boolean;
  album: string | null;
  execution: string | null;
  initialHelp: string | null;
  students: string[];
  inquiryId: number | null;
  notes: string | null;
  contact: string | null;
  startTime: string | null;
  location: string | null;
  studentsNeeded: number | null;
  onsiteContact: string | null;
  background: string | null;
  frame: string | null;
  // Quick info for the day: the number to call there and standing tables with their tablecloths.
  phone: string | null;
  tables: number | null;
  tablecloth: string | null;
};

// The latest offer of an inquiry: the one sent last, else the one made last.
const LATEST_OFFER = `ORDER BY o.sent_at IS NULL, o.sent_at DESC, o.created_at DESC LIMIT 1`;

// Same variant and ordering as acceptedOffer. Only a reference if the ledger has no final price.
function offerPrice(table: string) {
  return `(SELECT CASE WHEN q.form_data->>'selectedOfferId'=o.id::text AND q.form_data->>'hours'=o.options->>'compareHours'
      THEN (o.options->'variants'->1->>'total')::float8 ELSE o.total::float8 END
    FROM offers o JOIN inquiries q ON q.id=o.inquiry_id WHERE o.inquiry_id=${table}.inquiry_id ${LATEST_OFFER}) AS "offerPrice"`;
}

// Completed events from every ledger year, with the students who worked them, for the calendar.
export async function listDoneEvents(): Promise<DoneEvent[]> {
  const rows = (await sql().query(`
    SELECT e.id, e.year, e.code, to_char(e.date, 'YYYY-MM-DD') AS date, e.client, e.service,
      ${offerPrice("e")}, e.transfer::float8 AS transfer, e.cash::float8 AS cash, e.paid,
      COALESCE(json_agg(json_build_object('student', s.student, 'extensionHours', s.extension_hours,
        'reportedCartridge', s.reported_cartridge) ORDER BY s.id)
        FILTER (WHERE s.extension_hours IS NOT NULL OR s.reported_cartridge IS NOT NULL), '[]') AS reports,
      e.hours::float8 AS hours, e.km::float8 AS km, e.album_used AS "albumUsed", e.album,
      e.execution, e.initial_help AS "initialHelp", e.inquiry_id AS "inquiryId", e.notes, COALESCE(e.contact, i.form_data->>'email') AS contact,
      e.start_time AS "startTime", e.location, e.students_needed::float8 AS "studentsNeeded",
      e.onsite_contact AS "onsiteContact", e.background, e.frame,
      COALESCE(
        (SELECT NULLIF(d.data->>'contactPhone', '') FROM event_details d WHERE d.inquiry_id = e.inquiry_id OR d.event_id = e.id LIMIT 1),
        NULLIF(i.form_data->>'phone', '')
      ) AS phone,
      i.form_data->>'equipmentSummary' AS "equipmentSummary",
      (SELECT o.options FROM offers o WHERE o.inquiry_id = e.inquiry_id ${LATEST_OFFER}) AS "offerOptions",
      COALESCE(array_agg(s.student ORDER BY s.id) FILTER (WHERE s.student IS NOT NULL), '{}') AS students
    FROM ledger_events e
    LEFT JOIN ledger_students s ON s.event_id = e.id
    LEFT JOIN inquiries i ON i.id = e.inquiry_id
    -- Koledar shows booths only; a row without Storitev stays (not decided yet).
    WHERE e.date IS NOT NULL
      AND (NULLIF(trim(e.service), '') IS NULL OR lower(trim(e.service)) IN ('photo booth', '360° booth', 'bundle'))
    GROUP BY e.id, i.id
    ORDER BY e.date, e.code
  `)) as (Omit<DoneEvent, "tables" | "tablecloth"> & { equipmentSummary: string | null; offerOptions: Parameters<typeof tableInfo>[1] })[];
  return rows.map(({ equipmentSummary, offerOptions, ...row }) => ({ ...row, ...tableInfo(equipmentSummary, offerOptions) }));
}

export type TableRentalEvent = CalendarPayment & {
  id: number;
  year: number;
  code: string | null;
  date: string;
  client: string | null;
  location: string | null;
  tableCount: number | null;
  deliveredBy: string | null;
  pickedBy: string | null;
  students: string[];
  inquiryId: number | null;
  notes: string | null;
  contact: string | null;
  phone: string | null;
  tablecloth: string | null;
};

// Rows from Najem miz in every year, with the students linked to them, for the calendar.
export async function listTableRentalEvents(): Promise<TableRentalEvent[]> {
  const rows = (await sql().query(`
    SELECT t.id, t.year, t.code, to_char(t.date, 'YYYY-MM-DD') AS date, t.client, t.location,
      ${offerPrice("t")}, t.transfer::float8 AS transfer, t.cash::float8 AS cash, t.paid,
      t.table_count::float8 AS "tableCount", t.delivered_by AS "deliveredBy", t.picked_by AS "pickedBy",
      t.inquiry_id AS "inquiryId", t.notes, i.form_data->>'email' AS contact, NULLIF(i.form_data->>'phone', '') AS phone,
      i.form_data->>'equipmentSummary' AS "equipmentSummary",
      (SELECT o.options FROM offers o WHERE o.inquiry_id = t.inquiry_id ${LATEST_OFFER}) AS "offerOptions",
      COALESCE(array_agg(s.student ORDER BY s.id) FILTER (WHERE s.student IS NOT NULL), '{}') AS students
    FROM ledger_table_rentals t
    LEFT JOIN ledger_students s ON s.rental_id = t.id
    LEFT JOIN inquiries i ON i.id = t.inquiry_id
    -- Koledar shows only standing tables from Oprema; QR galerija and other items stay off it.
    WHERE t.date IS NOT NULL AND (t.item IS NULL OR lower(trim(t.item)) = lower($1))
    GROUP BY t.id, i.id
    ORDER BY t.date, t.code
  `, [TABLES_ITEM])) as (Omit<TableRentalEvent, "tablecloth"> & { equipmentSummary: string | null; offerOptions: Parameters<typeof tableInfo>[1] })[];
  return rows.map(({ equipmentSummary, offerOptions, ...row }) => ({ ...row, tablecloth: tableInfo(equipmentSummary, offerOptions, row.tableCount).tablecloth }));
}
