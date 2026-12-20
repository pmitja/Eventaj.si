import { sql } from "@/lib/db";
import type { OfferItem, OfferVariant } from "@/lib/offers/pricing";
import { toDateKey } from "@/lib/slovenian-date";
import {
  blankInvoice,
  blankMail,
  emptyItem,
  total,
  type Invoice,
  type InvoiceSummary,
  type SavedInvoice,
  type Source,
} from "./model";

// An inquiry keeps the same key before and after it enters the ledger.
export async function listSources() {
  const rows = (await sql()`
    WITH events AS (
      SELECT 'd'||id AS key, inquiry_id, date, client, contact, service, transfer, cash, paid FROM ledger_events
      UNION ALL
      SELECT 't'||id, inquiry_id, date, client, NULL, coalesce(item,'Najem miz'), transfer, cash, paid FROM ledger_table_rentals
    )
    SELECT coalesce('p'||i.id,e.key) AS key, coalesce(to_char(e.date,'YYYY-MM-DD'),i.form_data->>'date') AS date,
      coalesce(nullif(e.client,''),i.form_data->>'name','') AS name,
      coalesce(nullif(i.form_data->>'email',''),e.contact,'') AS email,
      coalesce(e.service,i.form_data->>'type','') AS service,
      e.transfer::float8 AS amount, e.cash::float8 AS cash, e.paid
    FROM events e FULL JOIN inquiries i ON e.inquiry_id=i.id
    WHERE e.date IS NOT NULL OR i.status='confirmed'
    ORDER BY date DESC NULLS LAST
  `) as Source[];
  return rows.flatMap((row) => {
    const date = row.date && toDateKey(row.date);
    return date ? [{ ...row, date }] : [];
  });
}

export async function prefill(source: Source, today: string) {
  const data = blankInvoice(today);
  const mail = blankMail();
  data.name = source.name;
  data.service = source.date;
  mail.to = source.email;
  const [offer] = source.key.startsWith("p")
    ? ((await sql()`
    SELECT o.number,o.items,o.options->'variants' AS variants,
      o.content->'narocnik' AS customer,
      coalesce(i.form_data->>'selectedOfferId'=o.id::text AND i.form_data->>'hours'=o.options->>'compareHours',false) AS second
    FROM offers o JOIN inquiries i ON i.id=o.inquiry_id
    WHERE i.id=${Number(source.key.slice(1))}
    ORDER BY coalesce(i.form_data->>'selectedOfferId'=o.id::text,false) DESC, o.sent_at DESC NULLS LAST,o.created_at DESC LIMIT 1
  `) as {
        number: string;
        items: OfferItem[];
        variants: OfferVariant[] | null;
        customer?: { naziv: string; naslov: string; posta: string };
        second: boolean;
      }[])
    : [];
  if (offer) {
    data.name = offer.customer?.naziv || data.name;
    data.address = offer.customer?.naslov || "";
    data.city = offer.customer?.posta || "";
    data.items = (offer.second && offer.variants?.[1] ? offer.variants[1].items : offer.items).flatMap((item) =>
      item.amount == null
        ? []
        : [{ ...emptyItem, description: item.description, price: String(item.amount).replace(".", ",") }],
    );
  }
  if (!offer || !data.items.length)
    data.items = [
      { ...emptyItem, description: source.service, price: source.amount ? String(source.amount).replace(".", ",") : "" },
    ];
  return { data, mail, offer: offer?.number };
}

const state = `CASE WHEN sent_at IS NOT NULL THEN 'sent'
  WHEN sending_at < now() - interval '2 minutes' THEN 'uncertain'
  WHEN sending_at IS NOT NULL THEN 'sending'
  WHEN issued_at IS NOT NULL THEN 'issued' ELSE 'draft' END`;

export async function lastIssuedByYear(): Promise<Record<string, number>> {
  const rows = (await sql()`
    SELECT left(data->>'date', 4) AS year, max(split_part(number, '-', 2)::int) AS last
    FROM invoices WHERE issued_at IS NOT NULL AND number ~ '^[0-9]{2}-[0-9]{4,8}$'
    GROUP BY 1
  `) as { year: string; last: number }[];
  return Object.fromEntries(rows.map((row) => [row.year, row.last]));
}

export async function summaries(): Promise<InvoiceSummary[]> {
  const rows = (await sql().query(
    `SELECT id,source,data,${state} AS state FROM invoices ORDER BY updated_at DESC`,
  )) as SavedInvoice[];
  return rows.map(({ id, source, state, data }) => ({
    id,
    source,
    state,
    name: data.name,
    date: data.date,
    due: data.due,
    number: state === "draft" ? "" : data.number,
    amount: total(data),
  }));
}

export async function findInvoice(id: number) {
  const [row] = (await sql().query(`SELECT id,source,data,mail,revision,${state} AS state FROM invoices WHERE id=$1`, [
    id,
  ])) as SavedInvoice[];
  return row;
}

export type Archived = { data: Invoice; pdf: string };
export async function archivedPdf(id: number) {
  const [row] =
    (await sql()`SELECT data,encode(pdf,'base64') AS pdf FROM invoices WHERE id=${id} AND issued_at IS NOT NULL`) as Archived[];
  return row;
}
