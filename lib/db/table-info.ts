import { standingTable } from "@/content/eventaj/equipment";
import { tableclothLabels, tableSelectionFromInquiry, type TableclothColor } from "@/lib/offers/services";

// The accepted offer's options; only an offer for tables says anything about tables (the rest keep the default of 1).
type OfferTables = { service?: string; tableCount?: number; tableclothColor?: string } | null;

/**
 * Standing tables an event or rental comes with and the colour of the tablecloths, for the calendar's quick info.
 * `count` is the Najem miz row's own number, which wins; then the tables offer, then what the inquiry asked for.
 */
export function tableInfo(equipmentSummary: string | null | undefined, offer: OfferTables, count: number | null = null) {
  const summary = equipmentSummary ?? "";
  const asked = summary.split("\n").some((line) => line.startsWith(`${standingTable.name}:`)) ? tableSelectionFromInquiry(summary) : null;
  const tablesOffer = offer?.service === "tables" ? offer : null;
  const tables = count ?? tablesOffer?.tableCount ?? asked?.count ?? null;
  const color = (tablesOffer?.tableclothColor || asked?.color || "") as TableclothColor;
  return { tables, tablecloth: tables && color ? tableclothLabels[color] : null };
}
