// Names and value formatting for the change log (/admin/dnevnik). Shared by the server code that
// writes entries and the page that shows them, so it imports nothing server-only.
import type { LedgerTableName } from "@/lib/ledger/schema";

export const AUDIT_ACTIONS = {
  create: "Dodano",
  update: "Spremenjeno",
  delete: "Izbrisano",
  send: "Poslano",
  login: "Prijava",
} as const;
export type AuditAction = keyof typeof AUDIT_ACTIONS;

export const AUDIT_AREAS = {
  inquiries: "Povpraševanja",
  ledger: "Poslovanje",
  calendar: "Koledar",
  schedule: "Razpored",
  settings: "Nastavitve",
  accounts: "Uporabniški računi",
  invoices: "Računi",
} as const;
export type AuditArea = keyof typeof AUDIT_AREAS;

export const LEDGER_TABLE_LABELS: Record<LedgerTableName, string> = {
  events: "Dogodki",
  costs: "Stroški",
  students: "Študenti",
  tables: "Najem opreme",
  stock: "Zaloga",
  work: "Prispevki · delo",
  social: "Prispevki · objave",
};

export const LEDGER_TABLE_SLUGS: Record<LedgerTableName, string> = {
  events: "dogodki",
  costs: "stroski",
  students: "studenti",
  tables: "najem-miz",
  stock: "zaloga",
  work: "prispevki",
  social: "prispevki",
};

// Column names as the Poslovanje tables show them.
const FIELD_LABELS: Record<string, string> = {
  code: "ID",
  date: "Datum",
  client: "Naročnik",
  contact: "Kontakt",
  startTime: "Ura pričetka",
  location: "Lokacija",
  km: "Km",
  hours: "Ure",
  transfer: "Nakazilo €",
  cash: "Gotovina €",
  paid: "Plačano",
  service: "Storitev",
  albumUsed: "Album?",
  album: "Album",
  cartridgeChanged: "Kartuša?",
  cartridge: "Kartuša",
  cartridgeNote: "Opomba kartuša/papir",
  notes: "Opombe",
  execution: "Izvedba dogodka",
  initialHelp: "Začetna pomoč",
  executionNotes: "Opombe izvedbe",
  studentsNeeded: "Potrebnih študentov",
  eventType: "Vrsta dogodka",
  onsiteContact: "Kontaktna oseba",
  background: "Ozadje",
  frame: "Okvir",
  frame360: "Okvir 360°",
  music: "Glasba 360°",
  category: "Kategorija",
  description: "Opis",
  amount: "Znesek €",
  payer: "Plačal",
  refunded: "Povrnjeno €",
  student: "Študent",
  link: "Dogodek",
  note: "Opomba",
  workedHours: "Ure (študent)",
  item: "Artikel",
  tableCount: "Količina",
  deliveredBy: "Dostavil / peljal",
  kmDelivery: "Km dostava",
  pickedBy: "Prevzel / šel po",
  kmPickup: "Km prevzem",
  name: "Artikel",
  type: "Tip",
  opening: "Začetna zaloga",
  added: "Dodano / nabavljeno",
  minimum: "Minimalna zaloga",
  person: "Oseba",
  kind: "Vrsta dela",
  posts: "Objave",
};

export function fieldLabel(field: string) {
  return FIELD_LABELS[field] ?? field;
}

const DATE = /^(\d{4})-(\d{2})-(\d{2})$/;
const TIMESTAMP = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}/;

export function formatAuditDate(value: string) {
  const match = DATE.exec(value);
  return match ? `${Number(match[3])}. ${Number(match[2])}. ${match[1]}` : value;
}

// One value as a person reads it: "da"/"ne", dates as 3. 5. 2026, nothing as a dash.
export function formatAuditValue(value: unknown): string {
  if (value === null || value === undefined || value === "") return "—";
  if (typeof value === "boolean") return value ? "da" : "ne";
  if (typeof value === "number") return value.toLocaleString("sl-SI", { maximumFractionDigits: 2 });
  if (Array.isArray(value)) return value.length ? value.map(formatAuditValue).join(", ") : "—";
  if (typeof value === "string") {
    if (DATE.test(value)) return formatAuditDate(value);
    if (TIMESTAMP.test(value)) {
      const date = new Date(value);
      if (!Number.isNaN(date.getTime()))
        return date.toLocaleString("sl-SI", { timeZone: "Europe/Ljubljana", dateStyle: "short", timeStyle: "short" });
    }
    return value;
  }
  return JSON.stringify(value);
}

// Values compared after a round trip through the database: "120.00" and 120 are the same amount,
// "" and null are both empty.
export function sameAuditValue(a: unknown, b: unknown) {
  return JSON.stringify(normalize(a)) === JSON.stringify(normalize(b));
}

function normalize(value: unknown): unknown {
  if (value === undefined || value === "" || value === null) return null;
  if (typeof value === "string") {
    const text = value.trim();
    if (text === "") return null;
    if (/^-?\d+(\.\d+)?$/.test(text)) return Number(text);
    return text;
  }
  if (Array.isArray(value)) return value.length ? value.map(normalize) : null;
  return value;
}
