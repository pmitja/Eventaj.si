// Additive migration. Existing inquiries are read directly and never enter the send queue.
import { neon } from "@neondatabase/serverless";
const sql = neon(process.env.NEON_DB_URL);

await sql.transaction([
  sql`CREATE TABLE IF NOT EXISTS conversations (
    inquiry_id integer PRIMARY KEY REFERENCES inquiries ON DELETE CASCADE,
    state text NOT NULL DEFAULT 'manual',
    reason text NOT NULL DEFAULT '',
    revision integer NOT NULL DEFAULT 0,
    paused boolean NOT NULL DEFAULT false,
    offer_id integer REFERENCES offers ON DELETE SET NULL,
    updated_at timestamptz NOT NULL DEFAULT now()
  )`,
  // Only new submissions opt in at insert time. Never backfill existing threads.
  sql`ALTER TABLE conversations
    ADD COLUMN IF NOT EXISTS automation_date text,
    ADD COLUMN IF NOT EXISTS waiting_for integer REFERENCES inquiries(id) ON DELETE SET NULL,
    ADD COLUMN IF NOT EXISTS time_requested_at timestamptz,
    ADD COLUMN IF NOT EXISTS details_started_at timestamptz,
    ADD COLUMN IF NOT EXISTS pending_reply_id integer,
    ADD COLUMN IF NOT EXISTS dialogue jsonb,
    ADD COLUMN IF NOT EXISTS original_form jsonb`,
  sql`CREATE INDEX IF NOT EXISTS conversations_waiting ON conversations(waiting_for) WHERE waiting_for IS NOT NULL`,
  sql`CREATE TABLE IF NOT EXISTS conversation_messages (
    id serial PRIMARY KEY,
    inquiry_id integer NOT NULL REFERENCES inquiries ON DELETE CASCADE,
    kind text NOT NULL,
    body text NOT NULL,
    offer_id integer REFERENCES offers ON DELETE SET NULL,
    provider_id text UNIQUE,
    created_at timestamptz NOT NULL DEFAULT now()
  )`,
  sql`CREATE INDEX IF NOT EXISTS conversation_messages_by_inquiry ON conversation_messages(inquiry_id, id)`,
  sql`CREATE TABLE IF NOT EXISTS conversation_settings (
    singleton boolean PRIMARY KEY DEFAULT true CHECK (singleton),
    reminder_days integer NOT NULL DEFAULT 2 CHECK (reminder_days IN (1, 2)),
    last_sync timestamptz
  )`,
  sql`INSERT INTO conversation_settings DEFAULT VALUES ON CONFLICT DO NOTHING`,
]);
