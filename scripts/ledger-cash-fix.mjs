// One-off fix of Poslovanje data after "Skupni fond (gotovina)" was introduced.
// Usage:
//   node --env-file=.env scripts/ledger-cash-fix.mjs              dry run: lists what would change
//   node --env-file=.env scripts/ledger-cash-fix.mjs --apply      changes everything below
//   node --env-file=.env scripts/ledger-cash-fix.mjs --paid-only  only step 2 (safe before the deploy)
//
// 1. Študenti: the old plain "Skupni fond" meant cash from the event; it becomes "Skupni fond (gotovina)". Only the
//    name changes: no Stroški rows, since the event's Gotovina was entered after those students were paid out of it.
//    Run it once the new code is live: the old code reads that payer as personal money and shows a pair refund.
// 2. Dogodki / Najem miz rows marked paid without any amount, made from an inquiry or still ahead, go back
//    to unpaid, so after the event they wait in "čaka plačilo" instead of Zaključeni. (Done on 2026-12-20.)
import { neon } from "@neondatabase/serverless";

const sql = neon(process.env.NEON_DB_URL);
const apply = process.argv.includes("--apply");

// --undo-costs: removes the Stroški rows an earlier version of this script made for cash-paid students
// (updated_by "Popravek gotovine"). They counted those students twice, since event cash is entered net.
if (process.argv.includes("--undo-costs")) {
  const made = await sql`SELECT id, description, amount::float8 AS amount FROM ledger_costs WHERE updated_by = 'Popravek gotovine' ORDER BY id`;
  console.table(made);
  console.log(`Odstranim ${made.length} vnosov, skupaj ${made.reduce((sum, row) => sum + row.amount, 0).toFixed(2)} €.`);
  if (!apply) {
    console.log("Suhi tek: dodaj še --apply.");
    process.exit(0);
  }
  const ids = made.map((row) => row.id);
  await sql.transaction([
    sql`UPDATE ledger_students SET cost_id = NULL WHERE cost_id = ANY(${ids}::int[])`,
    sql`DELETE FROM ledger_costs WHERE id = ANY(${ids}::int[])`,
  ]);
  console.log("Odstranjeno.");
  process.exit(0);
}
const paidOnly = process.argv.includes("--paid-only");
const CASH = "Skupni fond (gotovina)";

const legacy = await sql`
  SELECT s.id, s.student, s.amount::float8 AS amount, COALESCE(e.code, t.code) AS code
  FROM ledger_students s
  LEFT JOIN ledger_events e ON e.id = s.event_id
  LEFT JOIN ledger_table_rentals t ON t.id = s.rental_id
  WHERE lower(trim(s.payer)) = 'skupni fond' ORDER BY s.id
`;
const unpaidEvents = await sql`
  SELECT id, code, date::text AS date, client FROM ledger_events
  WHERE paid AND transfer IS NULL AND cash IS NULL AND (inquiry_id IS NOT NULL OR date >= CURRENT_DATE) ORDER BY date
`;
const unpaidTables = await sql`
  SELECT id, code, date::text AS date, client FROM ledger_table_rentals
  WHERE paid AND transfer IS NULL AND cash IS NULL AND (inquiry_id IS NOT NULL OR date >= CURRENT_DATE) ORDER BY date
`;

if (!paidOnly) {
  console.log(`1. Študenti »Skupni fond« → »${CASH}«: ${legacy.length} vrstic`);
  console.table(legacy);
}
console.log(`2. Nazaj na »ni plačano« (brez zneska): ${unpaidEvents.length} dogodkov, ${unpaidTables.length} najemov`);
if (unpaidEvents.length + unpaidTables.length) console.table([...unpaidEvents, ...unpaidTables]);

if (!apply && !paidOnly) {
  console.log("\nSuhi tek: nič ni spremenjeno. Za spremembe dodaj --apply (ali --paid-only samo za korak 2).");
  process.exit(0);
}

const queries = [
  sql`UPDATE ledger_events SET paid = false, updated_at = now() WHERE id = ANY(${unpaidEvents.map((row) => row.id)}::int[])`,
  sql`UPDATE ledger_table_rentals SET paid = false, updated_at = now() WHERE id = ANY(${unpaidTables.map((row) => row.id)}::int[])`,
];
if (!paidOnly) queries.push(sql`UPDATE ledger_students SET payer = ${CASH} WHERE lower(trim(payer)) = 'skupni fond'`);
await sql.transaction(queries);
console.log("\nSpremenjeno.");
