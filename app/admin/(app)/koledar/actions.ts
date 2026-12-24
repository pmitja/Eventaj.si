"use server";

import { revalidatePath } from "next/cache";
import { requireAdminAction } from "@/lib/admin-auth";
import { audit } from "@/lib/audit";
import { formatAuditDate } from "@/lib/audit-labels";
import { createYear, insertLedgerRow, parseValue } from "@/lib/db/ledger";
import { sql } from "@/lib/db";
import { CALENDAR_SERVICES } from "@/lib/ledger/lists";
import { deleteAbsence, insertAbsence, listAbsences } from "@/lib/db/absences";

export type NewCalendarEvent = {
  date: string;
  service: (typeof CALENDAR_SERVICES)[number];
  client: string;
  contact: string;
  location: string;
  startTime: string;
  hours: string;
  studentsNeeded: string;
  tableCount: string;
  execution: string;
  students: string[];
  notes: string;
};

type Result = { ok: true } | { ok: false; error: string };

// A day clicked in Koledar becomes a row in Poslovanje: booths, vintage and retro rentals go to Dogodki, tables to Najem miz,
// and each student picked gets a Študenti row linked to it, as if typed in there.
export async function addCalendarEvent(input: NewCalendarEvent): Promise<Result> {
  const user = await requireAdminAction();
  try {
    const date = parseValue("date", input.date);
    if (typeof date !== "string") throw new Error("Manjka datum");
    if (!input.client.trim()) throw new Error("Manjka naročnik");
    if (!CALENDAR_SERVICES.includes(input.service)) throw new Error("Neznana storitev");

    const year = Number(date.slice(0, 4));
    const years = (await sql()`SELECT 1 FROM ledger_years WHERE year = ${year}`) as unknown[];
    if (years.length === 0) await createYear(year);

    const tables = input.service === "Mize";
    const row = tables
      ? await insertLedgerRow("tables", year, user.email, {
          date,
          client: input.client,
          location: input.location,
          tableCount: input.tableCount,
          deliveredBy: input.execution,
          notes: input.notes,
        })
      : await insertLedgerRow("events", year, user.email, {
          date,
          client: input.client,
          contact: input.contact,
          hours: input.hours,
          startTime: input.startTime,
          location: input.location,
          service: input.service,
          execution: input.execution,
          studentsNeeded: input.execution === "Študenti" ? input.studentsNeeded : "",
          notes: input.notes,
        });

    for (const student of new Set(input.students.map((s) => s.trim()).filter(Boolean))) {
      await insertLedgerRow("students", year, user.email, { link: `${tables ? "t" : "e"}:${row.id}`, student });
    }
    await audit({
      action: "create",
      area: "calendar",
      entity: tables ? "ledger:tables" : "ledger:events",
      entityId: Number(row.id),
      year,
      summary: `Iz koledarja dodan dogodek: ${input.service} · ${input.client.trim()} · ${formatAuditDate(date)}`,
      details: { snapshot: input },
    });
  } catch (error) {
    return { ok: false, error: error instanceof Error ? error.message : "Napaka pri shranjevanju" };
  }
  revalidatePath("/admin", "layout");
  return { ok: true };
}

export type NewAbsence = { from: string; to: string; people: string[]; note: string };

export async function addAbsence(input: NewAbsence): Promise<Result> {
  const user = await requireAdminAction();
  try {
    const from = parseValue("date", input.from);
    const to = parseValue("date", input.to || input.from);
    if (typeof from !== "string" || typeof to !== "string") throw new Error("Manjka datum");
    if (to < from) throw new Error("Datum »do« je pred začetkom odsotnosti");
    const people = [...new Set(input.people.map((p) => p.trim()).filter(Boolean))];
    if (people.length === 0) throw new Error("Izberi, kdo bo odsoten");
    await insertAbsence({ from, to, people, note: input.note.trim() || null }, user.email);
    await audit({
      action: "create",
      area: "calendar",
      entity: "absence",
      summary: `Odsotnost: ${people.join(", ")} · ${formatAuditDate(from)}${to !== from ? ` – ${formatAuditDate(to)}` : ""}`,
      details: { snapshot: { from, to, people, note: input.note.trim() || null } },
    });
  } catch (error) {
    return { ok: false, error: error instanceof Error ? error.message : "Napaka pri shranjevanju" };
  }
  revalidatePath("/admin/koledar");
  return { ok: true };
}

export async function removeAbsence(id: number): Promise<Result> {
  await requireAdminAction();
  try {
    const before = (await listAbsences()).find((absence) => absence.id === id);
    await deleteAbsence(id);
    await audit({
      action: "delete",
      area: "calendar",
      entity: "absence",
      entityId: id,
      summary: before
        ? `Izbrisana odsotnost: ${before.people.join(", ")} · ${formatAuditDate(before.from)}${before.to !== before.from ? ` – ${formatAuditDate(before.to)}` : ""}`
        : `Izbrisana odsotnost #${id}`,
      details: { snapshot: before ?? null },
    });
  } catch (error) {
    return { ok: false, error: error instanceof Error ? error.message : "Napaka pri brisanju" };
  }
  revalidatePath("/admin/koledar");
  return { ok: true };
}
