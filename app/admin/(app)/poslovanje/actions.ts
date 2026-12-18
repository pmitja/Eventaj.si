"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createStudentAccount, deleteStudentAccount, listStudentAccounts, requireAdminAction, resetStudentPassword } from "@/lib/admin-auth";
import { audit, change, fieldLabel, ledgerFieldValue, ledgerRowLabel, ledgerRowSnapshot } from "@/lib/audit";
import { LEDGER_TABLE_LABELS } from "@/lib/audit-labels";
import { sql } from "@/lib/db";
import {
  createYear,
  deleteLedgerRow,
  getLists,
  insertLedgerRow,
  parseValue,
  saveList,
  setFuelPrice,
  setFundOpening,
  updateLedgerField,
  type LedgerValue,
} from "@/lib/db/ledger";
import { ensureLedgerEventDetailsRequest } from "@/lib/db/event-details";
import { setRowStudents } from "@/lib/db/ledger-sync";
import { LIST_DEFS, LIST_KEYS, type ListKey } from "@/lib/ledger/lists";
import { LEDGER_TABLES, type LedgerTableName } from "@/lib/ledger/schema";

type Result<T> = { ok: true; value: T } | { ok: false; error: string };

function assertTable(name: string): asserts name is LedgerTableName {
  if (!(name in LEDGER_TABLES)) throw new Error("Neznana tabela");
}

async function attempt<T>(run: () => Promise<T>): Promise<Result<T>> {
  try {
    return { ok: true, value: await run() };
  } catch (error) {
    return { ok: false, error: error instanceof Error ? error.message : "Napaka pri shranjevanju" };
  }
}

export async function updateField(table: string, id: number, field: string, value: LedgerValue) {
  const user = await requireAdminAction();
  assertTable(table);
  return attempt(async () => {
    const before = await ledgerRowSnapshot(table, id);
    const saved = await updateLedgerField(table, id, field, value, user.email);
    const changes = change(fieldLabel(field), ledgerFieldValue(table, field, before), saved);
    if (changes.length > 0) {
      await audit({
        action: "update",
        area: "ledger",
        entity: `ledger:${table}`,
        entityId: id,
        year: before?.year ?? null,
        summary: `${LEDGER_TABLE_LABELS[table]}: ${ledgerRowLabel(table, before)}`,
        details: { changes },
      });
    }
    return saved;
  });
}

export async function addRow(table: string, year: number, fields: Record<string, LedgerValue> = {}) {
  const user = await requireAdminAction();
  assertTable(table);
  const result = await attempt(async () => {
    const row = await insertLedgerRow(table, year, user.email, fields);
    const snapshot = await ledgerRowSnapshot(table, Number(row.id));
    await audit({
      action: "create",
      area: "ledger",
      entity: `ledger:${table}`,
      entityId: Number(row.id),
      year,
      summary: `${LEDGER_TABLE_LABELS[table]}: nova vrstica ${ledgerRowLabel(table, snapshot)}`,
      details: { snapshot },
    });
    return row;
  });
  // Sidebar counts live in the layout.
  if (result.ok) revalidatePath("/admin", "layout");
  return result;
}

export async function removeRow(table: string, id: number) {
  await requireAdminAction();
  assertTable(table);
  const result = await attempt(async () => {
    const snapshot = await ledgerRowSnapshot(table, id);
    await deleteLedgerRow(table, id);
    await audit({
      action: "delete",
      area: "ledger",
      entity: `ledger:${table}`,
      entityId: id,
      year: snapshot?.year ?? null,
      summary: `${LEDGER_TABLE_LABELS[table]}: izbrisana vrstica ${ledgerRowLabel(table, snapshot)}`,
      details: { snapshot },
    });
  });
  if (result.ok) revalidatePath("/admin", "layout");
  return result;
}

// kind: a Dogodki row ("event") or a Najem miz row ("rental").
export async function updateRowStudents(kind: "event" | "rental", id: number, students: string[]) {
  const user = await requireAdminAction();
  const result = await attempt(async () => {
    const { students: known } = await getLists();
    const unknown = students.find((student) => !known.includes(student));
    if (unknown) throw new Error(`Neznan študent: ${unknown}`);
    if (kind !== "event" && kind !== "rental") throw new Error("Neznana vrsta vnosa");
    const table = kind === "event" ? "events" : "tables";
    const before = (kind === "event"
      ? await sql()`SELECT student FROM ledger_students WHERE event_id = ${id} ORDER BY id`
      : await sql()`SELECT student FROM ledger_students WHERE rental_id = ${id} ORDER BY id`) as { student: string }[];
    const saved = await setRowStudents(kind, id, students, user.email);
    const row = await ledgerRowSnapshot(table, id);
    await audit({
      action: "update",
      area: "ledger",
      entity: `ledger:${table}`,
      entityId: id,
      year: row?.year ?? null,
      summary: `${LEDGER_TABLE_LABELS[table]}: ${ledgerRowLabel(table, row)}`,
      details: { changes: change("Študenti", before.map((r) => r.student), students) },
    });
    return saved;
  });
  // Študenti, Koledar, the inquiry card and the students' own schedule all show it.
  if (result.ok) revalidatePath("/admin", "layout");
  return result;
}

// The link to the event-details form (background, frame, album …) for a Dogodki row, also one with no inquiry.
export async function createEventFormLink(eventId: number) {
  await requireAdminAction();
  const result = await attempt(() => ensureLedgerEventDetailsRequest(eventId));
  if (result.ok) revalidatePath("/admin", "layout");
  return result;
}

async function yearSettings(year: number) {
  const rows = (await sql()`
    SELECT fund_opening::float8 AS "fundOpening", fuel_price::float8 AS "fuelPrice" FROM ledger_years WHERE year = ${year}
  `) as { fundOpening: number | null; fuelPrice: number | null }[];
  return rows[0] ?? null;
}

export async function updateFundOpening(year: number, value: string) {
  await requireAdminAction();
  return attempt(async () => {
    const amount = parseValue("number", value);
    const before = await yearSettings(year);
    await setFundOpening(year, typeof amount === "number" ? amount : 0);
    await audit({
      action: "update",
      area: "ledger",
      entity: "ledger:year",
      entityId: year,
      year,
      summary: `Leto ${year}: začetno stanje sklada`,
      details: { changes: change("Začetno stanje €", before?.fundOpening ?? null, typeof amount === "number" ? amount : 0) },
    });
    revalidatePath(`/admin/poslovanje/${year}`);
    return amount;
  });
}

export async function updateFuelPrice(year: number, value: string) {
  await requireAdminAction();
  return attempt(async () => {
    const price = parseValue("number", value);
    if (typeof price !== "number" || price <= 0) throw new Error("Vpišite ceno litra, npr. 1,90");
    const before = await yearSettings(year);
    await setFuelPrice(year, price);
    await audit({
      action: "update",
      area: "ledger",
      entity: "ledger:year",
      entityId: year,
      year,
      summary: `Leto ${year}: cena goriva`,
      details: { changes: change("Cena litra €", before?.fuelPrice ?? null, price) },
    });
    revalidatePath(`/admin/poslovanje/${year}/prispevki`);
    return price;
  });
}

export async function addYear(formData: FormData) {
  await requireAdminAction();
  const year = Number(formData.get("year"));
  if (!Number.isInteger(year) || year < 2000 || year > 2100) throw new Error("Neveljavno leto");
  await createYear(year);
  await audit({ action: "create", area: "ledger", entity: "ledger:year", entityId: year, year, summary: `Dodano leto ${year}` });
  redirect(`/admin/poslovanje/${year}`);
}

export async function saveLists(_: string | null, formData: FormData) {
  await requireAdminAction();
  const before = await getLists();
  const changes = [];
  for (const key of LIST_KEYS) {
    const raw = formData.get(key);
    if (typeof raw !== "string") continue;
    const items = [...new Set(raw.split("\n").map((item) => item.trim()).filter(Boolean))];
    await saveList(key as ListKey, items);
    changes.push(...change(LIST_DEFS[key].label, before[key], items));
  }
  if (changes.length > 0) {
    await audit({ action: "update", area: "settings", entity: "lists", summary: "Seznami za Poslovanje", details: { changes } });
  }
  revalidatePath("/admin/poslovanje", "layout");
  return `Shranjeno ${Date.now()}`;
}

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

async function studentAccountName(id: number) {
  return (await listStudentAccounts()).find((account) => account.id === id)?.student ?? `#${id}`;
}

// Student logins: they see only their own schedule at /admin/razpored.
export async function addStudentAccount(values: { student?: string; email?: string; password?: string }) {
  await requireAdminAction();
  const student = values.student?.trim() ?? "";
  const email = values.email?.trim() ?? "";
  const password = values.password ?? "";
  if (!student) return "Izberite študenta";
  if (!EMAIL.test(email)) return "Neveljaven e-naslov";
  if (password.length < 8) return "Geslo mora imeti vsaj 8 znakov";
  try {
    await createStudentAccount(student, email, password);
  } catch (error) {
    return error instanceof Error ? error.message : "Shranjevanje ni uspelo";
  }
  await audit({ action: "create", area: "accounts", entity: "account", summary: `Ustvarjen študentski račun: ${student} (${email})` });
  revalidatePath("/admin/poslovanje/nastavitve");
  return null;
}

export async function setStudentAccountPassword(id: number, values: { password?: string }) {
  await requireAdminAction();
  const password = values.password ?? "";
  if (password.length < 8) return "Geslo mora imeti vsaj 8 znakov";
  try {
    await resetStudentPassword(id, password);
  } catch (error) {
    return error instanceof Error ? error.message : "Shranjevanje ni uspelo";
  }
  await audit({ action: "update", area: "accounts", entity: "account", entityId: id, summary: `Novo geslo za študentski račun: ${await studentAccountName(id)}` });
  return null;
}

export async function removeStudentAccount(id: number) {
  await requireAdminAction();
  const name = await studentAccountName(id);
  await deleteStudentAccount(id);
  await audit({ action: "delete", area: "accounts", entity: "account", entityId: id, summary: `Izbrisan študentski račun: ${name}` });
  revalidatePath("/admin/poslovanje/nastavitve");
}
