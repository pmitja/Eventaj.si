// Shape of the business ledger that replaced the "Eventaj pregled" spreadsheet.
// Each table maps to one sheet; field keys are what the admin UI edits, `col` is the DB column.

export type FieldType = "text" | "number" | "date" | "bool" | "link";

// A "link" points at a Dogodki or a Najem miz row. The UI edits one value ("e:<id>" / "t:<id>"),
// the DB keeps one foreign key per target with at most one of them set.
export type FieldDef = { col: string; type: Exclude<FieldType, "link"> } | { type: "link"; event: string; rental: string };

export type EventRow = {
  offerPrice?: number | null;
  id: number;
  code: string | null; // A  ID
  date: string | null; // B  Datum (YYYY-MM-DD)
  client: string | null; // C  Naročnik
  contact: string | null; //    Kontakt (kje smo se dogovarjali)
  startTime: string | null; //    Ura pričetka (za študente)
  location: string | null; //    Lokacija (za študente)
  km: number | null; // D  Km
  hours: number | null; // E  Ure
  transfer: number | null; // F  Nakazilo €
  cash: number | null; // G  Gotovina €
  paid: boolean; //    Plačano? Neplačan znesek se ne šteje v prihodke in fond.
  service: string | null; // J  Storitev
  albumUsed: boolean; // K  Album uporabljen?
  album: string | null; // L  Kateri album?
  cartridgeChanged: boolean; // M  Menjana kartuša?
  cartridge: string | null; //    Katera kartuša? (prazno = najstarejša kartuša na Zalogi)
  cartridgeNote: string | null; // N  Opomba kartuša/papir
  notes: string | null; // O  Opombe
  execution: string | null; // P  Izvedba dogodka
  initialHelp: string | null; // Q  Začetna pomoč
  executionNotes: string | null; // R  Opombe izvedbe
  studentsNeeded: number | null; //    Koliko študentov potrebujemo (prazno = 2)
  // From the customer's event-details form; a value typed here is kept.
  eventType: string | null; //    Vrsta dogodka
  onsiteContact: string | null; //    Kontaktna oseba na dogodku (ime, telefon)
  background: string | null; //    Ozadje
  frame: string | null; //    Okvir za fotografije
  frame360: string | null; //    Okvir za 360° video (Bundle)
  music: string | null; //    Glasba za 360° (Bundle)
};

export type CostRow = {
  id: number;
  date: string | null; // A  Datum
  category: string | null; // B  Kategorija
  description: string | null; // C  Opis
  amount: number | null; // D  Znesek €
  payer: string | null; // E  Plačal
  refunded: number | null; // H  Povrnjeno €
};

export type StudentRow = {
  id: number;
  link: string | null; // A  ID (link to Dogodki "e:<id>" or Najem miz "t:<id>")
  student: string | null; // D  Študent
  amount: number | null; // F  Znesek €
  payer: string | null; // G  Plačal
  paid: boolean; // I  Plačano?
  note: string | null; // L  Opomba
  extensionHours: number | null;
  reportedCartridge: boolean | null;
  workedHours: number | null; //    Ure, ki jih vpiše študent
  km: number | null; //    Prevoženi km, ki jih vpiše študent
};

export type TableRentalRow = {
  offerPrice?: number | null;
  id: number;
  code: string | null; // A  ID
  date: string | null; // B  Datum
  client: string | null; // C  Naročnik
  location: string | null; // D  Lokacija
  item: string | null; //    Artikel (Oprema); prazno = stoječa barska miza
  tableCount: number | null; // E  Št. miz / količina
  transfer: number | null; // F  Nakazilo €
  cash: number | null; // G  Gotovina €
  paid: boolean; //    Plačano? Neplačan znesek se ne šteje v prihodke in fond.
  deliveredBy: string | null; // J  Dostavil / peljal
  kmDelivery: number | null; // K  Km dostava
  pickedBy: string | null; // L  Prevzel / šel po
  kmPickup: number | null; // M  Km prevzem
  notes: string | null; // O  Opombe
};

export type StockRow = {
  id: number;
  name: string | null; // A  Artikel
  type: string | null; // B  Tip
  opening: number | null; // C  Začetna zaloga
  added: number | null; // E  Dodano / nabavljeno
  minimum: number | null; // G  Minimalna zaloga
};

// Prispevki: hours someone logs by hand (website, new services …). 1 hour = 1 point.
export type WorkRow = {
  id: number;
  date: string | null; // Datum
  person: string | null; // Oseba
  kind: string | null; // Vrsta dela
  hours: number | null; // Ure
  description: string | null; // Opis
};

// Prispevki: posts on social media per person; the month's social points are split by posts.
export type SocialRow = {
  id: number;
  date: string | null; // Datum (šteje mesec)
  person: string | null; // Oseba
  posts: number | null; // Objave
  note: string | null; // Opomba
};

export type LedgerTableName = "events" | "costs" | "students" | "tables" | "stock" | "work" | "social";

export const LEDGER_TABLES: Record<LedgerTableName, { table: string; order: string; fields: Record<string, FieldDef> }> = {
  events: {
    table: "ledger_events",
    order: "date NULLS LAST, code, id",
    fields: {
      code: { col: "code", type: "text" },
      date: { col: "date", type: "date" },
      client: { col: "client", type: "text" },
      contact: { col: "contact", type: "text" },
      startTime: { col: "start_time", type: "text" },
      location: { col: "location", type: "text" },
      km: { col: "km", type: "number" },
      hours: { col: "hours", type: "number" },
      transfer: { col: "transfer", type: "number" },
      cash: { col: "cash", type: "number" },
      paid: { col: "paid", type: "bool" },
      service: { col: "service", type: "text" },
      albumUsed: { col: "album_used", type: "bool" },
      album: { col: "album", type: "text" },
      cartridgeChanged: { col: "cartridge_changed", type: "bool" },
      cartridge: { col: "cartridge", type: "text" },
      cartridgeNote: { col: "cartridge_note", type: "text" },
      notes: { col: "notes", type: "text" },
      execution: { col: "execution", type: "text" },
      initialHelp: { col: "initial_help", type: "text" },
      executionNotes: { col: "execution_notes", type: "text" },
      studentsNeeded: { col: "students_needed", type: "number" },
      eventType: { col: "event_type", type: "text" },
      onsiteContact: { col: "onsite_contact", type: "text" },
      background: { col: "background", type: "text" },
      frame: { col: "frame", type: "text" },
      frame360: { col: "frame_360", type: "text" },
      music: { col: "music", type: "text" },
    },
  },
  costs: {
    table: "ledger_costs",
    order: "id",
    fields: {
      date: { col: "date", type: "date" },
      category: { col: "category", type: "text" },
      description: { col: "description", type: "text" },
      amount: { col: "amount", type: "number" },
      payer: { col: "payer", type: "text" },
      refunded: { col: "refunded", type: "number" },
    },
  },
  students: {
    table: "ledger_students",
    order: "id",
    fields: {
      link: { type: "link", event: "event_id", rental: "rental_id" },
      student: { col: "student", type: "text" },
      amount: { col: "amount", type: "number" },
      payer: { col: "payer", type: "text" },
      paid: { col: "paid", type: "bool" },
      note: { col: "note", type: "text" },
      extensionHours: { col: "extension_hours", type: "number" },
      reportedCartridge: { col: "reported_cartridge", type: "bool" },
      workedHours: { col: "worked_hours", type: "number" },
      km: { col: "km", type: "number" },
    },
  },
  tables: {
    table: "ledger_table_rentals",
    order: "date NULLS LAST, code, id",
    fields: {
      code: { col: "code", type: "text" },
      date: { col: "date", type: "date" },
      client: { col: "client", type: "text" },
      location: { col: "location", type: "text" },
      item: { col: "item", type: "text" },
      tableCount: { col: "table_count", type: "number" },
      transfer: { col: "transfer", type: "number" },
      cash: { col: "cash", type: "number" },
      paid: { col: "paid", type: "bool" },
      deliveredBy: { col: "delivered_by", type: "text" },
      kmDelivery: { col: "km_delivery", type: "number" },
      pickedBy: { col: "picked_by", type: "text" },
      kmPickup: { col: "km_pickup", type: "number" },
      notes: { col: "notes", type: "text" },
    },
  },
  stock: {
    table: "ledger_stock",
    order: "position, id",
    fields: {
      name: { col: "name", type: "text" },
      type: { col: "type", type: "text" },
      opening: { col: "opening", type: "number" },
      added: { col: "added", type: "number" },
      minimum: { col: "minimum", type: "number" },
    },
  },
  work: {
    table: "ledger_work",
    order: "date NULLS LAST, id",
    fields: {
      date: { col: "date", type: "date" },
      person: { col: "person", type: "text" },
      kind: { col: "kind", type: "text" },
      hours: { col: "hours", type: "number" },
      description: { col: "description", type: "text" },
    },
  },
  social: {
    table: "ledger_social",
    order: "date NULLS LAST, id",
    fields: {
      date: { col: "date", type: "date" },
      person: { col: "person", type: "text" },
      posts: { col: "posts", type: "number" },
      note: { col: "note", type: "text" },
    },
  },
};

export type LedgerYear = {
  year: number;
  fundOpening: number; // Pregled!E22  Začetno stanje fonda
  fuelPrice: number; // Prispevki: cena litra goriva za kilometrino
  events: EventRow[];
  costs: CostRow[];
  students: StudentRow[];
  tables: TableRentalRow[];
  stock: StockRow[];
  work: WorkRow[];
  social: SocialRow[];
};
