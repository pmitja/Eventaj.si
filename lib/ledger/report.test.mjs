import assert from "node:assert/strict";
import { registerHooks } from "node:module";
import test from "node:test";

const stub = `
  export const requireUserAction = () => ({role:"student", student:"Ana"});
  export const change = () => [];
  export const reportStudentWork = (_, key, report) => { saved.report = report };
  export const saved = {};
  export const revalidatePath = () => {}, audit = () => {}, scheduleKeyLabel = () => "", setPassword = () => {}, claimOpenEvent = () => {};
`;
const mock = "data:text/javascript," + encodeURIComponent(stub);
const hooks = registerHooks({
  resolve(name, context, next) {
    if (["next/cache", "@/lib/admin-auth", "@/lib/audit", "@/lib/db/open-events", "@/lib/db/student-schedule"].includes(name))
      return { url: mock, shortCircuit: true };
    if (name.startsWith("@/")) return { url: new URL("../../" + name.slice(2) + ".ts", import.meta.url).href, shortCircuit: true };
    if (name === "./lists") return { url: new URL("./lists.ts", import.meta.url).href, shortCircuit: true };
    return next(name, context);
  },
});
const { reportWork } = await import("../../app/admin/(student)/razpored/actions.ts");
const { priceCell, rowTotal, unpaidAmount } = await import("./compute.ts");
const { saved } = await import(mock);
hooks.deregister();

test("unpaid price stays visible without counting as revenue", () => {
  const row = { date: "2026-02-01", transfer: 220, cash: 30, paid: false, offerPrice: 200 };
  assert.equal(priceCell(row), 250);
  assert.equal(rowTotal(row), 0);
  assert.equal(unpaidAmount(row), 250);
  assert.equal(priceCell({ ...row, transfer: 0, cash: null }), 0);
  assert.match(priceCell({ ...row, transfer: null, cash: null }), /Ponudba 200/);
  assert.equal(priceCell({ transfer: null, cash: null }), "Ni vpisana");
});

test("extension is separate from work time, required when selected and cleared on edit", async () => {
  const values = { hours: "6", extended: "Da", cartridge: "Da" };
  assert.ok(await reportWork("e1", { hours: "6" }));
  for (const extensionHours of ["", "0", "-1", "25", "0:60"]) {
    assert.ok(await reportWork("e1", { ...values, extensionHours }));
  }
  for (const extensionHours of ["0:30", "0,5"]) {
    assert.equal(await reportWork("e1", { ...values, extensionHours }), null);
    assert.deepEqual(saved.report, { workedHours: 6, km: null, extensionHours: 0.5, reportedCartridge: true });
  }
  assert.equal(await reportWork("e1", { ...values, extended: "Ne", extensionHours: "2", cartridge: "Ne" }), null);
  assert.equal(saved.report.extensionHours, 0);
  assert.equal(saved.report.reportedCartridge, false);
  assert.equal(await reportWork("t1", { km: "10" }), null);
  assert.deepEqual(saved.report, { workedHours: null, km: 10, extensionHours: null, reportedCartridge: null });
});
