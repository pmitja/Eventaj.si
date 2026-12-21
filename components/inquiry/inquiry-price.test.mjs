import assert from "node:assert/strict";
import test from "node:test";
import { calculateInquiryPrice } from "./inquiry-price.ts";
import { equipmentProducts, getEquipmentPrice } from "../../content/eventaj/equipment.ts";

test("uses the selected Photo Booth duration in the emailed price", () => {
  assert.equal(calculateInquiryPrice("basic", "2", 1), 299);
  assert.equal(calculateInquiryPrice("basic", "3", 1), 349);
  assert.equal(calculateInquiryPrice("basic", "4", 1), 399);
});

test("uses the selected 360 Booth duration in the emailed price", () => {
  assert.equal(calculateInquiryPrice("360", "2", 1), 319);
  assert.equal(calculateInquiryPrice("360", "3", 1), 369);
  assert.equal(calculateInquiryPrice("360", "4", 1), 419);
});

test("keeps equipment and custom combination pricing behavior", () => {
  assert.equal(calculateInquiryPrice("equipment", "1 dan", 4), 40);
  assert.equal(calculateInquiryPrice("both", "4", 1), 0);
});

test("extends the four-hour package at the configurator's hourly rate", () => {
  assert.equal(calculateInquiryPrice("basic", "5", 1), 459);
  assert.equal(calculateInquiryPrice("360", "8", 1), 739);
  assert.equal(calculateInquiryPrice("both", "8", 1), 0);
  assert.equal(calculateInquiryPrice("basic", "", 1), 0);
});

test("applies equipment quantity tiers and preserves cents", () => {
  const fans = equipmentProducts.find(({ id }) => id === "guest-fans");
  assert.equal(getEquipmentPrice(fans, 50).total, 150);
  assert.equal(getEquipmentPrice(fans, 100).total, 250);
  assert.equal(getEquipmentPrice(fans, 200).total, 400);
  const numbers = equipmentProducts.find(({ id }) => id === "table-numbers");
  assert.equal(getEquipmentPrice(numbers, 12).total, 22.8);
  assert.equal(getEquipmentPrice(numbers, 12, [{ price: 6.9 }]).total, 82.8);
});

test("includes selected variants, one-off extras and fixed shipping", () => {
  const frame = equipmentProducts.find(({ id }) => id === "guest-book-frame");
  assert.equal(getEquipmentPrice(frame, 1, [{ priceDelta: 15 }, { price: 200 }]).total, 215);
  const glasses = equipmentProducts.find(({ id }) => id === "champagne-glasses");
  assert.equal(getEquipmentPrice(glasses, 1).total, 34);
});
