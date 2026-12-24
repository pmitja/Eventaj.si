import { retroPhoto, retroVideo } from "@/content/eventaj/retro";
import { vintageInquiryType } from "@/content/eventaj/vintage";

// Rentals added for 2027. Each is one row in Dogodki and shows in Koledar, like the booths.
export const RENTAL_SERVICES = [vintageInquiryType, retroPhoto.name, retroVideo.name] as const;

// What can be added straight from Koledar: "Mize" goes to Najem miz, the rest to Dogodki.
export const CALENDAR_SERVICES = ["Photo Booth", "360° Booth", ...RENTAL_SERVICES, "Mize"] as const;

// Inquiry type → "Storitev" in Dogodki. Equipment and photography inquiries do not get a row there.
export const INQUIRY_LEDGER_SERVICES: Partial<Record<string, string>> = {
  basic: "Photo Booth",
  "360": "360° Booth",
  both: "Bundle",
  vintage: vintageInquiryType,
  retroPhoto: retroPhoto.name,
  retroVideo: retroVideo.name,
};

// Dropdown options from the "Pomožni podatki" sheet. Editable in /admin/poslovanje/nastavitve;
// these are the defaults until a list is saved to the database.

export const LIST_DEFS = {
  // Event services only. Tables, QR galerija and the rest of /oprema-za-dogodke are Oprema, not events.
  services: { label: "Storitev", items: ["Photo Booth", "360° Booth", "Bundle", ...RENTAL_SERVICES, "Fotografiranje", "Drugo"] },
  executions: { label: "Izvedba dogodka", items: ["Jan", "Mitja", "Jan + Mitja", "Študenti"] },
  initialHelp: { label: "Začetna pomoč", items: ["Brez", "Jan", "Mitja", "Jan + Mitja"] },
  costCategories: {
    label: "Kategorija stroška",
    items: [
      "Oprema",
      "Potrošni material",
      "Programska oprema",
      "Računovodstvo in prispevki",
      "Bančni stroški",
      "Plačilo študentov",
      "Marketing",
      "Domena / e-pošta",
      "Prevoz",
      "Drugo",
    ],
  },
  payers: { label: "Plačnik", items: ["Skupni fond", "Jan", "Maja", "Mitja", "Julija"] },
  students: {
    label: "Študenti",
    items: ["Samuel", "Luka", "Manuela", "Klara", "Klemen", "Damir", "Kaja", "Verena", "Vito"],
  },
  tableDrivers: {
    label: "Osebe za prevoz miz",
    items: ["Jan", "Mitja", "Samuel", "Luka", "Manuela", "Klara", "Klemen", "Damir", "Kaja", "Verena", "Vito"],
  },
  stockTypes: { label: "Tip artikla na zalogi", items: ["Album", "Kartuša"] },
} as const;

export type ListKey = keyof typeof LIST_DEFS;
export type LedgerLists = Record<ListKey, string[]>;

export const LIST_KEYS = Object.keys(LIST_DEFS) as ListKey[];

export function defaultLists(): LedgerLists {
  return Object.fromEntries(LIST_KEYS.map((key) => [key, [...LIST_DEFS[key].items]])) as LedgerLists;
}

// A Storitev list saved before the 2027 rentals existed still offers them, ahead of "Drugo".
export function withRentalServices(items: string[]) {
  const known = new Set(items.map((item) => item.trim().toLowerCase()));
  const missing = RENTAL_SERVICES.filter((name) => !known.has(name.toLowerCase()));
  const other = items.indexOf("Drugo");
  const at = other === -1 ? items.length : other;
  return [...items.slice(0, at), ...missing, ...items.slice(at)];
}

// Students an event needs when its Dogodki row does not say (Št. študentov empty).
export const STUDENTS_NEEDED = 2;

// Used on "Najem miz" for rentals the customer collects themselves (not part of the person list).
export const NO_DELIVERY = "BREZ DOSTAVE";

// More than one person in one cell (Izvedba, Dostavil / peljal) is written "Jan + Mitja".
export function splitPeople(value: string | null | undefined) {
  return (value ?? "").split("+").map((name) => name.trim()).filter(Boolean);
}

export function joinPeople(names: string[]) {
  return names.length ? names.join(" + ") : null;
}
