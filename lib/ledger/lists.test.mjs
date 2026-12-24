// node --test lib/ledger/lists.test.mjs
import assert from "node:assert/strict";
import { registerHooks } from "node:module";
import test from "node:test";

const hooks = registerHooks({
  resolve: (name, context, next) =>
    name.startsWith("@/") ? { url: new URL("../../" + name.slice(2) + ".ts", import.meta.url).href, shortCircuit: true } : next(name, context),
});
const { defaultLists, INQUIRY_LEDGER_SERVICES, RENTAL_SERVICES, withRentalServices } = await import("./lists.ts");
hooks.deregister();

test("a saved Storitev list gets the vintage and retro rentals once, ahead of Drugo", () => {
  const merged = withRentalServices(["Photo Booth", "Mize", "Drugo"]);
  assert.deepEqual(merged, ["Photo Booth", "Mize", ...RENTAL_SERVICES, "Drugo"]);
  assert.deepEqual(withRentalServices(merged), merged);
  assert.deepEqual(withRentalServices(defaultLists().services), defaultLists().services);
});

test("every inquiry type that gets a Dogodki row uses a Storitev from the list", () => {
  for (const service of Object.values(INQUIRY_LEDGER_SERVICES)) assert.ok(defaultLists().services.includes(service));
});
