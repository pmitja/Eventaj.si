import type { AuditAction, AuditArea } from "@/lib/audit-labels";
import { sql } from "./index";

export type AuditChange = { field: string; from: unknown; to: unknown };

export type AuditDetails = {
  changes?: AuditChange[];
  // The whole row (or inquiry with its offers and form) as it was just before it was deleted.
  snapshot?: unknown;
};

export type AuditEntry = {
  id: number;
  createdAt: string;
  actor: string;
  actorEmail: string | null;
  action: AuditAction;
  area: AuditArea;
  entity: string;
  entityId: string | null;
  year: number | null;
  summary: string;
  details: AuditDetails | null;
};

export type NewAuditEntry = Omit<AuditEntry, "id" | "createdAt" | "details" | "entityId" | "year"> & {
  entityId?: string | number | null;
  year?: number | null;
  details?: AuditDetails | null;
};

const MISSING_TABLE = "42P01";

// Never throws: a failed log line must not undo or fail the change it describes.
export async function insertAuditEntry(entry: NewAuditEntry) {
  try {
    await sql()`
      INSERT INTO audit_log (actor, actor_email, action, area, entity, entity_id, year, summary, details)
      VALUES (
        ${entry.actor}, ${entry.actorEmail}, ${entry.action}, ${entry.area}, ${entry.entity},
        ${entry.entityId === undefined || entry.entityId === null ? null : String(entry.entityId)},
        ${entry.year ?? null}, ${entry.summary},
        ${entry.details ? JSON.stringify(entry.details) : null}::jsonb
      )
    `;
  } catch (error) {
    console.error("Zapis v dnevnik sprememb ni uspel:", error);
  }
}

export type AuditFilter = { area?: AuditArea; action?: AuditAction; actor?: string; before?: number; limit: number };

// Newest first. null = the table is not there yet (scripts/db-migrate.mjs not run).
export async function listAuditEntries(filter: AuditFilter): Promise<AuditEntry[] | null> {
  try {
    return (await sql()`
      SELECT id::int AS id, created_at AS "createdAt", actor, actor_email AS "actorEmail", action, area, entity,
        entity_id AS "entityId", year, summary, details
      FROM audit_log
      WHERE (${filter.area ?? null}::text IS NULL OR area = ${filter.area ?? null})
        AND (${filter.action ?? null}::text IS NULL OR action = ${filter.action ?? null})
        AND (${filter.actor ?? null}::text IS NULL OR actor = ${filter.actor ?? null})
        AND (${filter.before ?? null}::bigint IS NULL OR id < ${filter.before ?? null})
      ORDER BY id DESC
      LIMIT ${filter.limit}
    `) as AuditEntry[];
  } catch (error) {
    if ((error as { code?: string }).code === MISSING_TABLE) return null;
    throw error;
  }
}

// Our own people (admins and students) who have an entry, most active first, for the filter.
// Customers and the system have no e-mail on the entry and are found by area instead.
export async function listAuditActors(): Promise<string[]> {
  try {
    const rows = (await sql()`
      SELECT actor FROM audit_log WHERE actor_email IS NOT NULL GROUP BY actor ORDER BY count(*) DESC, actor LIMIT 20
    `) as { actor: string }[];
    return rows.map((row) => row.actor);
  } catch (error) {
    if ((error as { code?: string }).code === MISSING_TABLE) return [];
    throw error;
  }
}
