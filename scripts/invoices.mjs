// Standalone additive migration: node --env-file=.env scripts/invoices.mjs
import { neon } from "@neondatabase/serverless";
const sql = neon(process.env.NEON_DB_URL);

// Populate the single issuer row privately before issuing invoices.
await sql`CREATE TABLE IF NOT EXISTS invoice_issuer (id integer primary key check(id=1), iban text not null, tax text not null, registration text not null)`;

// Keep the issued snapshot even if someone removes the event. No outbox or scheduled sends.
await sql`CREATE TABLE IF NOT EXISTS invoices (
  id serial PRIMARY KEY,
  source text UNIQUE,
  revision integer NOT NULL DEFAULT 1,
  data jsonb NOT NULL,
  mail jsonb NOT NULL,
  number text UNIQUE,
  pdf bytea,
  issued_at timestamptz,
  sending_at timestamptz,
  sent_at timestamptz,
  provider_id text,
  updated_at timestamptz NOT NULL DEFAULT now(),
  CHECK ((number IS NULL) = (issued_at IS NULL) AND (pdf IS NULL) = (issued_at IS NULL)),
  CHECK (number IS NULL OR number = data->>'number'),
  CHECK (issued_at IS NOT NULL OR (sending_at IS NULL AND sent_at IS NULL)),
  CHECK ((provider_id IS NULL) = (sent_at IS NULL))
)`;
