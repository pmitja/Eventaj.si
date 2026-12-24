import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { registerHooks } from "node:module";
import test from "node:test";

// Let Node's native TS loader resolve the app's path aliases and relative imports.
const root = new URL("../../", import.meta.url);
const hooks = registerHooks({
  resolve(specifier, context, next) {
    if (specifier.startsWith("@/") || (specifier.startsWith(".") && context.parentURL?.startsWith(root.href))) {
      const url = specifier.startsWith("@/")
        ? new URL(specifier.slice(2) + ".ts", root)
        : new URL(specifier + ".ts", context.parentURL);
      if (existsSync(url)) return { url: url.href, shortCircuit: true };
    }
    return next(specifier, context);
  },
});
const { getInquiryQuote } = await import("./inquiry-quote.ts");
const { initialInquiryData } = await import("./inquiry-types.ts");
const { inquiryRequestSchema } = await import("../../lib/inquiry-payload.ts");
const { serviceForInquiry, showsInCalendar } = await import("../../lib/offers/services.ts");
const { vintagePackage } = await import("../../content/eventaj/vintage.ts");
const { retroPhoto, retroVideo } = await import("../../content/eventaj/retro.ts");
hooks.deregister();

test("Retro film keeps both camera count and length through the inquiry", () => {
  for (const [hours, base] of [["5–8 min", 249], ["8–10 min", 329], ["10+ min", 399]]) {
    for (const secondCamera of [true, false]) {
      const result = getInquiryQuote({ ...initialInquiryData, type: retroVideo.name, hours, secondCamera });
      assert.equal(result.ready, true);
      assert.equal(result.totalPrice, base + (secondCamera ? 60 : 0));
      assert.equal(result.hours, "Film " + hours + (secondCamera ? " · 2 kameri" : " · 1 kamera"));
      assert.equal(result.galleryPrice, 35);
      checkRental(result, "retroVideo");
    }
  }
  assert.equal(getInquiryQuote({ ...initialInquiryData, type: retroVideo.name, hours: "3" }).ready, false);
});

function checkRental(result, type) {
  assert.equal(result.serviceType, type);
  const formData = { type, hours: result.hours, name: "Test", email: "test@example.com", date: "2027-06-07" };
  inquiryRequestSchema.parse({ formData, totalPrice: result.totalPrice });
  assert.equal(showsInCalendar(formData), true);
  assert.equal(serviceForInquiry(formData), null);
}

test("Five cameras have a weekend price and custom booth combinations", () => {
  for (const [hours, cost, custom] of [["Cel vikend", 184, false], ["Ob Photo Boothu", 25, true], ["Ob 360° Boothu", 35, true]]) {
    const result = getInquiryQuote({ ...initialInquiryData, type: retroPhoto.name, hours, qrGallery: true });
    assert.equal(result.ready, true);
    assert.equal(result.customPrice, custom);
    assert.equal(result.totalPrice, cost);
    checkRental(result, "retroPhoto");
  }
});

function quote(hours, qrGallery = false) {
  return getInquiryQuote({ ...initialInquiryData, type: "Vintage Photo Booth", hours, qrGallery });
}

test("Vintage uses only its own packages, including the full day", () => {
  for (const [hours, price] of [
    ["3", 549],
    ["4", 629],
    ["Cel dan", 1300],
  ]) {
    const result = quote(hours);
    assert.equal(result.ready, true);
    assert.equal(result.totalPrice, price);
    assert.equal(result.serviceType, "vintage");
    const formData = {
      type: result.serviceType,
      hours,
      name: "Test",
      email: "test@example.com",
      date: "2027-07-07",
    };
    inquiryRequestSchema.parse({ formData, totalPrice: price });
    assert.equal(showsInCalendar(formData), true);
    assert.equal(serviceForInquiry(formData), null, "needs a manual offer");
  }
  for (const hours of ["", "2", "4.5", "5h"]) assert.equal(quote(hours).ready, false);
});

test("Each additional Vintage hour costs 75 € and retains Premium QR", () => {
  for (const [hours, total] of [["5", 704], ["6", 779], ["8", 929]]) {
    const result = quote(hours);
    assert.equal(result.totalPrice, total);
    assert.equal(result.hours, hours);
    assert.equal(result.ready, true);
    assert.equal(result.qrGallery, true);
    assert.equal(quote(hours, true).totalPrice, total);
  }
});

test("Print limit is 300 up to four hours and 400 from five", () => {
  for (const [hours, prints] of [["3", "do 300 tiskov"], ["4", "do 300 tiskov"], ["5", "do 400 tiskov"], ["8", "do 400 tiskov"], ["Cel dan", "do 800 trakov"]]) {
    assert.equal(vintagePackage(hours).prints, prints);
  }
});

test("Premium includes QR even if the add-on was selected earlier", () => {
  assert.equal(quote("4").qrGallery, true);
  assert.equal(quote("4", true).totalPrice, 629);
  assert.equal(quote("3", true).totalPrice, 574);
  assert.equal(quote("Cel dan", true).totalPrice, 1325);
});
