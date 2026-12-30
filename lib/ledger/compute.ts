// Every derived value from the spreadsheet, one function per formula. The Excel formula is quoted
// above each so changes can be checked against the original. Text criteria in COUNTIF/SUMIF are
// case-insensitive in Excel, hence `same()`. Blank cells ("") are null here.
import { splitPeople } from "./lists";
import type { CostRow, EventRow, LedgerYear, StockRow, StudentRow, TableRentalRow } from "./schema";

// Three pots share the "Skupni fond" name:
//   Skupni fond            the fund on the bank account (TRR): transfers in, fund costs and refunds out.
//   Skupni fond (kartica)  Študenti only: paid with the fund's card, so in Stroški it is a plain Skupni fond cost.
//   Skupni fond (gotovina) cash from events. The event's Gotovina is the full amount the client paid in cash. Not part
//                          of the fund: what is left after cash costs (students paid on the spot, fuel …) is split
//                          50/50 between the pairs. A real cost, so it counts in profit.
export const FUND = "Skupni fond";
export const FUND_CARD = `${FUND} (kartica)`;
export const FUND_CASH = `${FUND} (gotovina)`;
export const PAIRS = ["Maja + Jan", "Julija + Mitja"] as const;
export const DUO = "Jan + Mitja";

const num = (value: number | null | undefined) => value ?? 0;
const sum = <T>(rows: T[], pick: (row: T) => number | null | undefined) => rows.reduce((total, row) => total + num(pick(row)), 0);
const same = (a: string | null | undefined, b: string) => (a ?? "").toLowerCase() === b.toLowerCase();
const blank = (value: string | null | undefined) => value === null || value === undefined || value === "";
// Paid from one of the Skupni fond pots (bank, card or cash): never a pair's personal money, so nothing to refund.
export const isCash = (payer: string | null | undefined) => same(payer, FUND_CASH);
export const isFundPot = (payer: string | null | undefined) => same(payer, FUND) || same(payer, FUND_CARD) || isCash(payer);

// A Dogodki / Najem miz row. `paid` is missing in previews (form summary); missing means paid.
type MoneyRow = { date: string | null; transfer: number | null; cash: number | null; paid?: boolean };

export function clientPrice(row: Pick<MoneyRow, "transfer" | "cash">) {
  return row.transfer == null && row.cash == null ? null : num(row.transfer) + num(row.cash);
}

export function priceCell(row: Pick<MoneyRow, "transfer" | "cash"> & { offerPrice?: number | null }) {
  return clientPrice(row) ?? (row.offerPrice == null ? "Ni vpisana" : "Ponudba " + formatEur(row.offerPrice));
}

export type StudentFeedback = Pick<StudentRow, "student" | "extensionHours" | "reportedCartridge">;

export function feedbackText({ student, extensionHours, reportedCartridge }: StudentFeedback) {
  const details = [
    extensionHours == null ? null : extensionHours > 0 ? "podaljšanje +" + formatHours(extensionHours) + " h" : "brez podaljšanja",
    reportedCartridge == null ? null : reportedCartridge ? "kartuša zamenjana" : "brez menjave kartuše",
  ].filter(Boolean);
  return details.length ? [student, ...details].filter(Boolean).join(" · ") : null;
}

// Not paid yet: the amounts stay on the row but count nowhere (revenue, fund, charts) until it is.
export const isPaid = (row: Pick<MoneyRow, "paid">) => row.paid !== false;
export const paidTransfer = (row: MoneyRow) => (isPaid(row) ? num(row.transfer) : 0);
export const paidCash = (row: MoneyRow) => (isPaid(row) ? num(row.cash) : 0);

// Dogodki!H / 'Najem miz'!H  =IF(B="","",SUM(F:G)), but 0 while the row is not paid.
export function rowTotal(row: MoneyRow) {
  return blank(row.date) ? null : paidTransfer(row) + paidCash(row);
}

// Neplačano €: what the client still owes on a dated, unpaid row.
export function unpaidAmount(row: MoneyRow) {
  return blank(row.date) || isPaid(row) ? null : num(row.transfer) + num(row.cash);
}

// Owed: an unpaid row whose day has passed. Before the event its amount (e.g. from the offer) is only expected.
export const isOwed = (row: MoneyRow, today: string) => unpaidAmount(row) !== null && (row.date ?? "") < today;

// Dogodki!I / 'Najem miz'!I
// =IF(B="","",IF(AND(F>0,G>0),"Nakazilo + gotovina",IF(F>0,"Nakazilo",IF(G>0,"Gotovina",""))))
export function paymentMethod(row: { date: string | null; transfer: number | null; cash: number | null }) {
  if (blank(row.date)) return null;
  const transfer = num(row.transfer);
  const cash = num(row.cash);
  if (transfer > 0 && cash > 0) return "Nakazilo + gotovina";
  if (transfer > 0) return "Nakazilo";
  if (cash > 0) return "Gotovina";
  return null;
}

// 'Stroški'!F  =IF(E="","",IF(E="Skupni fond","Skupni fond","Osebna sredstva")), plus cash from events.
export function costSource(cost: Pick<CostRow, "payer">) {
  if (blank(cost.payer)) return null;
  if (isCash(cost.payer)) return "Gotovina";
  return isFundPot(cost.payer) ? FUND : "Osebna sredstva";
}

// 'Stroški'!G / 'Študenti'!H
// =IF(E="","",IF(OR(E="Jan",E="Maja"),"Maja + Jan",IF(OR(E="Mitja",E="Julija"),"Julija + Mitja","Skupni fond")))
export function payerPair(payer: string | null) {
  if (blank(payer)) return null;
  if (same(payer, "Jan") || same(payer, "Maja")) return PAIRS[0];
  if (same(payer, "Mitja") || same(payer, "Julija")) return PAIRS[1];
  return isCash(payer) ? FUND_CASH : FUND;
}

// 'Stroški'!I  =IF(C="","",IF(E="Skupni fond",0,MAX(D-H,0)))
export function costRemaining(cost: Pick<CostRow, "description" | "payer" | "amount" | "refunded">) {
  if (blank(cost.description)) return null;
  if (isFundPot(cost.payer)) return 0;
  return Math.max(num(cost.amount) - num(cost.refunded), 0);
}

// 'Študenti'!J  =IF(F="","",IF(AND(I="DA",G<>"Skupni fond"),F,0)), and nothing to refund from the card or cash either.
export function studentPairRefund(row: Pick<StudentRow, "amount" | "paid" | "payer">) {
  if (row.amount === null) return null;
  return row.paid && !isFundPot(row.payer) ? row.amount : 0;
}

// 'Najem miz'!N  =IF(B="","",SUM(K,M))
export function rentalKm(row: Pick<TableRentalRow, "date" | "kmDelivery" | "kmPickup">) {
  return blank(row.date) ? null : num(row.kmDelivery) + num(row.kmPickup);
}

// 'Najem miz'!R:U for one person
export function transportSummary(rentals: TableRentalRow[], person: string) {
  // A trip with more people ("Jan + Mitja") counts for each of them; its km are split between them.
  const drives = (cell: string | null) => splitPeople(cell).some((name) => same(name, person));
  const share = (cell: string | null, km: number | null) => num(km) / Math.max(1, splitPeople(cell).length);
  // R  =COUNTIF($J$5:$J$300,Q)
  const deliveries = rentals.filter((r) => drives(r.deliveredBy)).length;
  // S  =COUNTIF($L$5:$L$300,Q)
  const pickups = rentals.filter((r) => drives(r.pickedBy)).length;
  // U  =SUMIF($J$5:$J$300,Q,$K$5:$K$300)+SUMIF($L$5:$L$300,Q,$M$5:$M$300)
  const km =
    sum(rentals.filter((r) => drives(r.deliveredBy)), (r) => share(r.deliveredBy, r.kmDelivery)) +
    sum(rentals.filter((r) => drives(r.pickedBy)), (r) => share(r.pickedBy, r.kmPickup));
  // T  =R+S
  return { person, deliveries, pickups, trips: deliveries + pickups, km };
}

// Zaloga!D
//   albums:    =COUNTIFS(Dogodki!$K$2:$K$300,"DA",Dogodki!$L$2:$L$300,A)
//   cartridge: =COUNTIF(Dogodki!$M$2:$M$300,"DA")
// With two printers each cartridge counts only the events that changed it (Katera kartuša?). A change that does
// not say which (every one from before the second printer) was the oldest cartridge on Zaloga.
export function cartridgeNames(stock: StockRow[]) {
  return stock
    .filter((item) => same(item.type, "Kartuša") && !blank(item.name))
    .sort((a, b) => a.id - b.id)
    .map((item) => item.name as string);
}

export function stockUsed(item: StockRow, events: EventRow[], stock: StockRow[]) {
  if (same(item.type, "Kartuša")) {
    const fallback = cartridgeNames(stock)[0] ?? null;
    return events.filter((e) => e.cartridgeChanged && same(blank(e.cartridge) ? fallback : e.cartridge, item.name ?? "")).length;
  }
  if (same(item.type, "Album")) return events.filter((e) => e.albumUsed && same(e.album, item.name ?? "")).length;
  return 0;
}

export function stockLine(item: StockRow, events: EventRow[], stock: StockRow[]) {
  const used = stockUsed(item, events, stock);
  // F  =IF(C="","",C+E-D)
  const current = item.opening === null ? null : item.opening + num(item.added) - used;
  // H  =IF(F="","VNESI ZAČETNO ZALOGO",IF(F<=G,"NAROČI","OK"))
  const status = current === null ? "VNESI ZAČETNO ZALOGO" : current <= num(item.minimum) ? "NAROČI" : "OK";
  return { ...item, used, current, status };
}

// Pregled!A16:F17 for "Jan" or "Mitja". P = execution (full), Q = initial help.
export function attendance(events: EventRow[], person: string) {
  const full = (e: EventRow) => same(e.execution, person) || same(e.execution, DUO);
  const helped = (e: EventRow) => same(e.initialHelp, person) || same(e.initialHelp, DUO);
  const fullEvents = events.filter(full);
  // COUNTIFS(P,"<>X",P,"<>Jan + Mitja",Q,"X") + COUNTIFS(...,Q,"Jan + Mitja")
  const helpOnly = events.filter((e) => !full(e) && helped(e));
  return {
    person,
    // B  =COUNTIF(P,"X")+COUNTIF(P,"Jan + Mitja")
    fullRuns: fullEvents.length,
    // C  =COUNTIF(Q,"X")+COUNTIF(Q,"Jan + Mitja")
    initialHelps: events.filter(helped).length,
    // D  = B + help-only arrivals
    arrivals: fullEvents.length + helpOnly.length,
    // E  =SUMIF(P,"X",E)+SUMIF(P,"Jan + Mitja",E)
    hours: sum(fullEvents, (e) => e.hours),
    // F  = km of full runs + km of help-only arrivals
    km: sum(fullEvents, (e) => e.km) + sum(helpOnly, (e) => e.km),
  };
}

// today: only rows whose day has passed count as Neplačano (left out, every unpaid row does).
export function computeOverview(data: LedgerYear, today = "9999-12-31") {
  const { events, tables, costs, stock, fundOpening } = data;

  // A4  =COUNT(Dogodki!B2:B100)
  const eventCount = events.filter((e) => !blank(e.date)).length;
  // C4 / B22  =SUM(Dogodki!H)+SUM('Najem miz'!H)
  const revenue = sum(events, rowTotal) + sum(tables, rowTotal);
  // E4 / C7 / B23 / E23  =SUM(Dogodki!F)+SUM('Najem miz'!F)
  const transfers = sum(events, paidTransfer) + sum(tables, paidTransfer);
  // G4 / B24  =SUM(Dogodki!G)+SUM('Najem miz'!G)
  const cash = sum(events, paidCash) + sum(tables, paidCash);
  // Not in the spreadsheet: money from rows marked unpaid, kept out of everything above.
  const unpaidRows = [...events, ...tables].filter((row) => isOwed(row, today));
  const unpaid = sum(unpaidRows, unpaidAmount);
  // A7 / B25  =SUM('Stroški'!D)
  const allCosts = sum(costs, (c) => c.amount);
  // E24  =SUMIF('Stroški'!E,"Skupni fond",'Stroški'!D)
  const fundCosts = sum(costs.filter((c) => same(c.payer, FUND)), (c) => c.amount);
  // E25  =SUM('Stroški'!H)
  const refunded = sum(costs, (c) => c.refunded);
  // E7 / E26  =E22+E23-E24-E25
  const fundNow = fundOpening + transfers - fundCosts - refunded;
  // Not in the spreadsheet: event cash (entered in full) never reaches the fund. Cash costs (students paid on the
  // spot, fuel …) come off it and the rest is split 50/50 between the pairs.
  const cashCosts = sum(costs.filter((c) => isCash(c.payer)), (c) => c.amount);
  const cashToSplit = cash - cashCosts;
  // G7  =E7-SUM('Stroški'!I)
  const fundAfterRefundsTop = fundNow - sum(costs, costRemaining);

  const pairs = PAIRS.map((pair) => {
    const ofPair = costs.filter((c) => payerPair(c.payer) === pair);
    // B10  =SUMIF('Stroški'!G,A10,'Stroški'!D)
    const paidPersonally = sum(ofPair, (c) => c.amount);
    // C10  =SUMIF('Stroški'!G,A10,'Stroški'!H)
    const refundedToPair = sum(ofPair, (c) => c.refunded);
    // D10  =MAX(B10-C10,0)
    const due = Math.max(paidPersonally - refundedToPair, 0);
    // E27/E28  =SUMIFS('Stroški'!I,'Stroški'!G,"Maja + Jan")
    const openRefunds = sum(ofPair, costRemaining);
    // E10  =IF(D10=0,"Poravnano","Vzemi iz skupnega fonda "&ROUND(D10,2)&" €")
    const instruction = due === 0 ? "Poravnano" : `Vzemi iz skupnega fonda ${formatEur(roundTo(due, 2))}`;
    return { pair, paidPersonally, refunded: refundedToPair, due, openRefunds, instruction };
  });

  // E30  =E27+E28
  const openRefundsTotal = pairs.reduce((total, p) => total + p.openRefunds, 0);
  // E29  =E26-E27-E28
  const fundAfterRefunds = fundNow - openRefundsTotal;

  return {
    eventCount,
    revenue,
    transfers,
    cash,
    unpaid,
    unpaidCount: unpaidRows.length,
    allCosts,
    // B26  =B22-B25
    profit: revenue - allCosts,
    fundOpening,
    fundCosts,
    cashCosts,
    cashToSplit,
    cashPerPair: cashToSplit / PAIRS.length,
    refunded,
    fundNow,
    fundAfterRefundsTop,
    fundAfterRefunds,
    openRefundsTotal,
    pairs,
    attendance: [attendance(events, "Jan"), attendance(events, "Mitja")],
    stock: stock.map((item) => stockLine(item, events, stock)),
  };
}

export type Overview = ReturnType<typeof computeOverview>;

// Excel ROUND: half away from zero.
export function roundTo(value: number, digits: number) {
  const factor = 10 ** digits;
  return (Math.sign(value) * Math.round(Math.abs(value) * factor + Number.EPSILON)) / factor;
}

// Deterministic (no Intl) so server and browser render identical text.
export function formatNumber(value: number, decimals = 2) {
  const [whole, fraction] = roundTo(Math.abs(value), decimals).toFixed(decimals).split(".");
  const grouped = whole.replace(/\B(?=(\d{3})+(?!\d))/g, ".");
  return `${value < 0 && Number(whole + (fraction ?? "")) !== 0 ? "−" : ""}${grouped}${fraction ? `,${fraction}` : ""}`;
}

// Counts, hours and km: no trailing decimals for whole numbers.
export function formatPlain(value: number) {
  return formatNumber(value, Number.isInteger(value) ? 0 : 1);
}

// Hours with as many decimals as they need, up to two: 6 → "6", 6,5 → "6,5", 6:40 → "6,67".
export function formatHours(value: number) {
  const rounded = roundTo(value, 2);
  return formatNumber(rounded, Number.isInteger(rounded) ? 0 : Number.isInteger(rounded * 10) ? 1 : 2);
}

// "6:40" means 6 hours 40 minutes → 6,67 h (two decimals, like the DB column). Null for anything else.
export function parseClockHours(text: string) {
  const match = /^(\d{1,3}):([0-5]\d)$/.exec(text.trim());
  if (!match) return null;
  return roundTo(Number(match[1]) + Number(match[2]) / 60, 2);
}

export function formatEur(value: number) {
  return `${formatNumber(value)} €`;
}
