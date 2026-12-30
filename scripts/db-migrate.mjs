// Usage: node --env-file=.env scripts/db-migrate.mjs
import { neon } from "@neondatabase/serverless";

const sql = neon(process.env.NEON_DB_URL);

await sql`
  CREATE TABLE IF NOT EXISTS inquiries (
    id SERIAL PRIMARY KEY,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    form_data JSONB NOT NULL,
    total_price NUMERIC(10, 2)
  )
`;

await sql`
  CREATE TABLE IF NOT EXISTS offers (
    id SERIAL PRIMARY KEY,
    inquiry_id INTEGER NOT NULL REFERENCES inquiries(id) ON DELETE CASCADE,
    number TEXT NOT NULL UNIQUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    options JSONB NOT NULL,
    content JSONB NOT NULL,
    items JSONB NOT NULL,
    total NUMERIC(10, 2) NOT NULL
  )
`;

await sql`CREATE INDEX IF NOT EXISTS offers_inquiry_id_idx ON offers (inquiry_id)`;
await sql`ALTER TABLE offers ADD COLUMN IF NOT EXISTS sent_at TIMESTAMPTZ`;
await import("./conversations.mjs");
await import("./telegram.mjs");
await import("./invoices.mjs");
await sql`ALTER TABLE inquiries ADD COLUMN IF NOT EXISTS status TEXT NOT NULL DEFAULT 'new'`;
// Kdo gre na potrjen dogodek: izvedba (kot "Izvedba dogodka" v Dogodkih) in študenti.
await sql`ALTER TABLE inquiries ADD COLUMN IF NOT EXISTS crew TEXT`;
await sql`ALTER TABLE inquiries ADD COLUMN IF NOT EXISTS crew_students JSONB NOT NULL DEFAULT '[]'::jsonb`;
// Naša interna opomba k povpraševanju; ob potrditvi se prepiše v Opombe v Dogodkih / Najemu miz.
await sql`ALTER TABLE inquiries ADD COLUMN IF NOT EXISTS note TEXT`;

// Podatki za dogodek, ki jih stranka izpolni po potrditvi (okvir, album, ura pričetka ...).
await sql`
  CREATE TABLE IF NOT EXISTS event_details (
    inquiry_id INTEGER PRIMARY KEY REFERENCES inquiries(id) ON DELETE CASCADE,
    token TEXT NOT NULL UNIQUE,
    sent_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    submitted_at TIMESTAMPTZ,
    data JSONB
  )
`;
await sql`ALTER TABLE event_details ADD COLUMN IF NOT EXISTS emailed_at TIMESTAMPTZ`;
// Kdaj je bilo ozadje (okvir) za dogodek izdelano; prazno = še čaka na izdelavo.
await sql`ALTER TABLE inquiries ADD COLUMN IF NOT EXISTS background_ready_at TIMESTAMPTZ`;

await sql`
  CREATE TABLE IF NOT EXISTS admin_users (
    id SERIAL PRIMARY KEY,
    email TEXT NOT NULL UNIQUE,
    name TEXT NOT NULL,
    password_hash TEXT NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
  )
`;

// Poslovanje (nekdanja Excel razpredelnica), ločeno po letih.
await sql`
  CREATE TABLE IF NOT EXISTS ledger_years (
    year INTEGER PRIMARY KEY,
    fund_opening NUMERIC(10, 2) NOT NULL DEFAULT 0
  )
`;

await sql`
  CREATE TABLE IF NOT EXISTS ledger_lists (
    key TEXT PRIMARY KEY,
    items JSONB NOT NULL
  )
`;

await sql`
  CREATE TABLE IF NOT EXISTS ledger_events (
    id SERIAL PRIMARY KEY,
    year INTEGER NOT NULL REFERENCES ledger_years(year) ON DELETE CASCADE,
    code TEXT,
    date DATE,
    client TEXT,
    km NUMERIC(10, 2),
    hours NUMERIC(6, 2),
    transfer NUMERIC(10, 2),
    cash NUMERIC(10, 2),
    service TEXT,
    album_used BOOLEAN NOT NULL DEFAULT false,
    album TEXT,
    cartridge_changed BOOLEAN NOT NULL DEFAULT false,
    cartridge_note TEXT,
    notes TEXT,
    execution TEXT,
    initial_help TEXT,
    execution_notes TEXT,
    updated_by TEXT,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
  )
`;

await sql`
  CREATE TABLE IF NOT EXISTS ledger_costs (
    id SERIAL PRIMARY KEY,
    year INTEGER NOT NULL REFERENCES ledger_years(year) ON DELETE CASCADE,
    date DATE,
    category TEXT,
    description TEXT,
    amount NUMERIC(10, 2),
    payer TEXT,
    refunded NUMERIC(10, 2),
    updated_by TEXT,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
  )
`;

await sql`
  CREATE TABLE IF NOT EXISTS ledger_students (
    id SERIAL PRIMARY KEY,
    year INTEGER NOT NULL REFERENCES ledger_years(year) ON DELETE CASCADE,
    event_id INTEGER REFERENCES ledger_events(id) ON DELETE SET NULL,
    student TEXT,
    amount NUMERIC(10, 2),
    payer TEXT,
    paid BOOLEAN NOT NULL DEFAULT false,
    note TEXT,
    updated_by TEXT,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
  )
`;

await sql`
  CREATE TABLE IF NOT EXISTS ledger_table_rentals (
    id SERIAL PRIMARY KEY,
    year INTEGER NOT NULL REFERENCES ledger_years(year) ON DELETE CASCADE,
    code TEXT,
    date DATE,
    client TEXT,
    location TEXT,
    table_count NUMERIC(6, 2),
    transfer NUMERIC(10, 2),
    cash NUMERIC(10, 2),
    delivered_by TEXT,
    km_delivery NUMERIC(10, 2),
    picked_by TEXT,
    km_pickup NUMERIC(10, 2),
    notes TEXT,
    updated_by TEXT,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
  )
`;

// Potrjeno povpraševanje ima svojo vrstico v Dogodkih.
await sql`ALTER TABLE ledger_events ADD COLUMN IF NOT EXISTS inquiry_id INTEGER UNIQUE REFERENCES inquiries(id) ON DELETE SET NULL`;
// Potrjeno povpraševanje za mize ima svojo vrstico v Najemu miz.
// Kje smo se dogovarjali: e-naslov povpraševanja, Instagram, telefon …
await sql`ALTER TABLE ledger_events ADD COLUMN IF NOT EXISTS contact TEXT`;
await sql`ALTER TABLE ledger_table_rentals ADD COLUMN IF NOT EXISTS inquiry_id INTEGER UNIQUE REFERENCES inquiries(id) ON DELETE SET NULL`;
await sql`ALTER TABLE ledger_students ADD COLUMN IF NOT EXISTS rental_id INTEGER REFERENCES ledger_table_rentals(id) ON DELETE SET NULL`;
// Plačilo študenta se samodejno zapiše v Stroške; to je povezava na tisti strošek.
await sql`ALTER TABLE ledger_students ADD COLUMN IF NOT EXISTS cost_id INTEGER REFERENCES ledger_costs(id) ON DELETE SET NULL`;

await sql`
  CREATE TABLE IF NOT EXISTS ledger_stock (
    id SERIAL PRIMARY KEY,
    year INTEGER NOT NULL REFERENCES ledger_years(year) ON DELETE CASCADE,
    position INTEGER NOT NULL DEFAULT 0,
    name TEXT,
    type TEXT,
    opening NUMERIC(10, 2),
    added NUMERIC(10, 2),
    minimum NUMERIC(10, 2),
    updated_by TEXT,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
  )
`;

// Prispevki: ročno vpisane ure (spletna stran, nove storitve …) in cena goriva za kilometrino.
await sql`
  CREATE TABLE IF NOT EXISTS ledger_work (
    id SERIAL PRIMARY KEY,
    year INTEGER NOT NULL REFERENCES ledger_years(year) ON DELETE CASCADE,
    date DATE,
    person TEXT,
    kind TEXT,
    hours NUMERIC(6, 2),
    description TEXT,
    updated_by TEXT,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
  )
`;
// Prispevki: število objav na socialnih omrežjih po osebah; točke meseca se razdelijo po objavah.
await sql`
  CREATE TABLE IF NOT EXISTS ledger_social (
    id SERIAL PRIMARY KEY,
    year INTEGER NOT NULL REFERENCES ledger_years(year) ON DELETE CASCADE,
    date DATE,
    person TEXT,
    posts NUMERIC(6, 2),
    note TEXT,
    updated_by TEXT,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
  )
`;
await sql`ALTER TABLE ledger_years ADD COLUMN IF NOT EXISTS fuel_price NUMERIC(6, 3) NOT NULL DEFAULT 1.9`;

// Vloga računa: "admin" vidi vse, "student" samo svoj razpored. student = ime iz seznama Študenti.
await sql`ALTER TABLE admin_users ADD COLUMN IF NOT EXISTS role TEXT NOT NULL DEFAULT 'admin'`;
await sql`ALTER TABLE admin_users ADD COLUMN IF NOT EXISTS student TEXT`;
// Dogodki: ura pričetka in lokacija za študente ter koliko študentov potrebujemo (prazno = 2).
await sql`ALTER TABLE ledger_events ADD COLUMN IF NOT EXISTS start_time TEXT`;
await sql`ALTER TABLE ledger_events ADD COLUMN IF NOT EXISTS location TEXT`;
await sql`ALTER TABLE ledger_events ADD COLUMN IF NOT EXISTS students_needed NUMERIC(4, 0)`;
// Študenti: ure, ki jih je študent dejansko delal, in prevoženi km – vpiše jih študent sam v Mojem razporedu.
await sql`ALTER TABLE ledger_students ADD COLUMN IF NOT EXISTS extension_hours NUMERIC(6, 2), ADD COLUMN IF NOT EXISTS reported_cartridge BOOLEAN`;
await sql`ALTER TABLE ledger_students ADD COLUMN IF NOT EXISTS worked_hours NUMERIC(6, 2)`;
await sql`ALTER TABLE ledger_students ADD COLUMN IF NOT EXISTS km NUMERIC(10, 2)`;
// Dogodki / Najem miz: ali je naročnik že plačal. Neplačani zneski se ne štejejo v prihodke in fond.
await sql`ALTER TABLE ledger_events ADD COLUMN IF NOT EXISTS paid BOOLEAN NOT NULL DEFAULT true`;
await sql`ALTER TABLE ledger_table_rentals ADD COLUMN IF NOT EXISTS paid BOOLEAN NOT NULL DEFAULT true`;
// Najem miz je postal Oprema: vsak najem ima artikel (stoječe mize, tabla dobrodošlice, igre …).
await sql`ALTER TABLE ledger_table_rentals ADD COLUMN IF NOT EXISTS item TEXT DEFAULT 'Stoječa barska miza'`;

// Dogodki: kar stranka napiše v obrazec s podatki za dogodek (ozadje, okvir, kontakt na dogodku …).
await sql`ALTER TABLE ledger_events ADD COLUMN IF NOT EXISTS event_type TEXT`;
await sql`ALTER TABLE ledger_events ADD COLUMN IF NOT EXISTS onsite_contact TEXT`;
await sql`ALTER TABLE ledger_events ADD COLUMN IF NOT EXISTS background TEXT`;
await sql`ALTER TABLE ledger_events ADD COLUMN IF NOT EXISTS frame TEXT`;
await sql`ALTER TABLE ledger_events ADD COLUMN IF NOT EXISTS frame_360 TEXT`;
await sql`ALTER TABLE ledger_events ADD COLUMN IF NOT EXISTS music TEXT`;
// Dogodki: katera kartuša je bila menjana (dva tiskalnika). Prazno = najstarejša kartuša na Zalogi.
await sql`ALTER TABLE ledger_events ADD COLUMN IF NOT EXISTS cartridge TEXT`;
// Dogodki, za katere je stranka obrazec že oddala: prazna polja dobijo vrednosti iz obrazca.
await sql`
  UPDATE ledger_events e SET
    event_type = COALESCE(e.event_type, CASE
      WHEN d.data->>'eventType' = 'Drugo' AND NULLIF(trim(d.data->>'eventTypeOther'), '') IS NOT NULL THEN 'Drugo – ' || trim(d.data->>'eventTypeOther')
      ELSE NULLIF(trim(d.data->>'eventType'), '') END),
    onsite_contact = COALESCE(e.onsite_contact, NULLIF(concat_ws(', ', NULLIF(trim(d.data->>'contactName'), ''), NULLIF(trim(d.data->>'contactPhone'), '')), '')),
    background = COALESCE(e.background, NULLIF(trim(d.data->>'background'), '')),
    frame = COALESCE(e.frame, NULLIF(trim(d.data->>'frameIdea'), '')),
    frame_360 = COALESCE(e.frame_360, NULLIF(trim(d.data->>'frame360Idea'), '')),
    music = COALESCE(e.music, NULLIF(trim(d.data->>'music'), ''))
  FROM event_details d
  WHERE d.inquiry_id = e.inquiry_id AND d.data IS NOT NULL
`;
// Ura pričetka in točen naslov iz obrazca: prazna ura se izpolni, kraj iz povpraševanja (tudi s presledkom
// na koncu) se zamenja s točnim naslovom. Kar je kdo vpisal v Dogodkih, ostane.
await sql`
  UPDATE ledger_events e SET
    start_time = COALESCE(e.start_time, NULLIF(trim(d.data->>'startTime'), '')),
    location = CASE WHEN e.location IS NULL OR lower(trim(e.location)) = lower(trim(i.form_data->>'location'))
      THEN COALESCE(NULLIF(trim(d.data->>'location'), ''), e.location) ELSE e.location END
  FROM event_details d JOIN inquiries i ON i.id = d.inquiry_id
  WHERE d.inquiry_id = e.inquiry_id AND d.data IS NOT NULL
`;

// Koledar: odsotnosti (dopust ipd.) – kdo od nas ta dan ne more na dogodek. Oba datuma sta vključena.
await sql`
  CREATE TABLE IF NOT EXISTS absences (
    id SERIAL PRIMARY KEY,
    date_from DATE NOT NULL,
    date_to DATE NOT NULL,
    people JSONB NOT NULL DEFAULT '[]'::jsonb,
    note TEXT,
    created_by TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    CHECK (date_to >= date_from)
  )
`;

// Primeri (fotografije, okvirji, vabilo), ki jih stranka naloži v obrazcu za dogodek.
await sql`
  CREATE TABLE IF NOT EXISTS event_detail_files (
    id SERIAL PRIMARY KEY,
    inquiry_id INTEGER NOT NULL REFERENCES inquiries(id) ON DELETE CASCADE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    name TEXT NOT NULL,
    content_type TEXT NOT NULL,
    size INTEGER NOT NULL,
    data BYTEA NOT NULL
  )
`;
await sql`CREATE INDEX IF NOT EXISTS event_detail_files_inquiry_id_idx ON event_detail_files (inquiry_id)`;

// Obrazec za dogodek tudi za dogodke v Dogodkih brez povpraševanja: obrazec (in primeri) pripada
// povpraševanju ali vrstici v Dogodkih. Primarni ključ postane token, ker inquiry_id ni več vedno nastavljen.
await sql`ALTER TABLE event_details ADD COLUMN IF NOT EXISTS event_id INTEGER UNIQUE REFERENCES ledger_events(id) ON DELETE CASCADE`;
await sql`CREATE UNIQUE INDEX IF NOT EXISTS event_details_inquiry_id_key ON event_details (inquiry_id)`;
await sql`
  DO $$ BEGIN
    IF EXISTS (
      SELECT 1 FROM pg_constraint
      WHERE conrelid = 'event_details'::regclass AND contype = 'p' AND pg_get_constraintdef(oid) LIKE '%(inquiry_id)%'
    ) THEN
      ALTER TABLE event_details DROP CONSTRAINT event_details_pkey;
      ALTER TABLE event_details ADD PRIMARY KEY (token);
    END IF;
  END $$
`;
await sql`ALTER TABLE event_details ALTER COLUMN inquiry_id DROP NOT NULL`;
await sql`ALTER TABLE event_details DROP CONSTRAINT IF EXISTS event_details_one_owner`;
await sql`ALTER TABLE event_details ADD CONSTRAINT event_details_one_owner CHECK (num_nonnulls(inquiry_id, event_id) = 1)`;
await sql`ALTER TABLE event_detail_files ADD COLUMN IF NOT EXISTS event_id INTEGER REFERENCES ledger_events(id) ON DELETE CASCADE`;
await sql`ALTER TABLE event_detail_files ALTER COLUMN inquiry_id DROP NOT NULL`;
await sql`CREATE INDEX IF NOT EXISTS event_detail_files_event_id_idx ON event_detail_files (event_id)`;

for (const table of ["ledger_events", "ledger_costs", "ledger_students", "ledger_table_rentals", "ledger_stock", "ledger_work", "ledger_social"]) {
  await sql.query(`CREATE INDEX IF NOT EXISTS ${table}_year_idx ON ${table} (year)`);
}

// Dnevnik sprememb (/admin/dnevnik): vsak vnos, sprememba in brisanje, kdo in kdaj. Pri brisanju
// details.snapshot hrani izbrisano vrstico, da jo lahko ročno obnovimo.
await sql`
  CREATE TABLE IF NOT EXISTS audit_log (
    id BIGSERIAL PRIMARY KEY,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    actor TEXT NOT NULL,
    actor_email TEXT,
    action TEXT NOT NULL,
    area TEXT NOT NULL,
    entity TEXT NOT NULL,
    entity_id TEXT,
    year INTEGER,
    summary TEXT NOT NULL,
    details JSONB
  )
`;
await sql`CREATE INDEX IF NOT EXISTS audit_log_area_id_idx ON audit_log (area, id DESC)`;
await sql`CREATE INDEX IF NOT EXISTS audit_log_entity_idx ON audit_log (entity, entity_id)`;

await sql`CREATE TABLE IF NOT EXISTS mailbox_sends (
  id uuid PRIMARY KEY,
  parent text,
  actor text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  sent_at timestamptz
)`;

await sql`CREATE INDEX IF NOT EXISTS mailbox_sends_parent ON mailbox_sends (parent, sent_at DESC) WHERE sent_at IS NOT NULL`;

console.log("Migracija končana.");
