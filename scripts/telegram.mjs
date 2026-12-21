import { neon } from "@neondatabase/serverless";
const db = neon(process.env.NEON_DB_URL);
await db.transaction([
  db`CREATE TABLE IF NOT EXISTS telegram_owner (
    id integer PRIMARY KEY CHECK(id=1), chat_id bigint UNIQUE NOT NULL, paired_update bigint NOT NULL,
    paired_at timestamptz NOT NULL DEFAULT now())`,
  db`CREATE TABLE IF NOT EXISTS telegram_updates (
    id bigint PRIMARY KEY, created_at timestamptz NOT NULL DEFAULT now())`,
  db`CREATE TABLE IF NOT EXISTS telegram_tasks (
    id serial PRIMARY KEY, inquiry_id integer NOT NULL REFERENCES inquiries ON DELETE CASCADE,
    revision integer NOT NULL, kind text NOT NULL, version integer NOT NULL DEFAULT 0,
    status text NOT NULL DEFAULT 'pending', draft text, instruction text, recipient text,
    created_at timestamptz NOT NULL DEFAULT now(), UNIQUE(inquiry_id,revision,kind))`,
  db`CREATE TABLE IF NOT EXISTS telegram_prompts (
    message_id bigint PRIMARY KEY, task_id integer REFERENCES telegram_tasks ON DELETE CASCADE,
    version integer NOT NULL, mode text NOT NULL)`,
  db`CREATE TABLE IF NOT EXISTS conversation_knowledge (
    id serial PRIMARY KEY, body text NOT NULL, created_at timestamptz NOT NULL DEFAULT now())`,
]);
