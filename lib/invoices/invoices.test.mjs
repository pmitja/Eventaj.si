// node --test lib/invoices/invoices.test.mjs
import assert from "node:assert/strict";
import { registerHooks } from "node:module";
import test from "node:test";
import { strFromU8, unzipSync } from "fflate";
import iconv from "iconv-lite";
import { matches, parseRegister } from "./companies.ts";
import {
  blankInvoice,
  blankMail,
  invoiceError,
  invoiceSchema,
  mailError,
  mailParts,
  nextInvoiceNumber,
  reference,
  splitInvoiceRows,
  total,
  reviewUrl,
} from "./model.ts";

const hook = registerHooks({
  resolve(name, context, next) {
    if (name.startsWith("@/"))
      return { url: new URL("../../" + name.slice(2) + ".ts", import.meta.url).href, shortCircuit: true };
    if (name === "./model" && context.parentURL?.startsWith(new URL("./", import.meta.url).href))
      return { url: new URL("./model.ts", import.meta.url).href, shortCircuit: true };
    return next(name, context);
  },
});
const { accountingZip } = await import("./export.ts");
const { paymentBytes, paymentPath } = await import("./payment.ts");
const { invoiceCatalog } = await import("./catalog.ts");
hook.deregister();

test("the invoice catalog follows the service year and includes decimal unit prices", () => {
  const photo = (date) => invoiceCatalog(date)[0].options.find((o) => o.description === "Photo Booth (najem 3 ure)");
  assert.equal(photo("2026-12-31").price, 329);
  assert.equal(photo("2027-01-01").price, 349);
  assert.ok(invoiceCatalog("2027-01-01").some((group) => group.options.some((o) => o.price === 12.5)));
});

test("FURS search handles both registers, padded fields, accents and prefix priority", () => {
  const companies = parseRegister(Buffer.from(
    'a;b;c;d;e;f;"Ime zavezanca";h\r\n"";"*";"12345678";"";"";"";"TEST ŠOLA";"ULICA 1, 1000 LJUBLJANA"\r\n'
  ), "PO");
  const soleTraders = parseRegister(Buffer.from(
    'a;b;c;"Ime zavezanca";e\n"87654321";"";"";"ŠOLA, TEST S.P.   ";"POT 2, 2000 MARIBOR"'
  ), "DEJ");
  assert.deepEqual(matches([companies, soleTraders], "sola"), [
    { name: "ŠOLA, TEST S.P.", address: "POT 2", city: "2000 MARIBOR", tax: "87654321" },
    { name: "TEST ŠOLA", address: "ULICA 1", city: "1000 LJUBLJANA", tax: "12345678" },
  ]);
  assert.deepEqual(matches([companies], "so"), []);
});

test("numbering continues after Čebelica and restarts by invoice date", () => {
  assert.equal(nextInvoiceNumber("2026-12-19", {}), "26-0042");
  assert.equal(nextInvoiceNumber("2026-12-19", { 2026: 4 }), "26-0042");
  const issued = { 2026: 42 };
  assert.equal(nextInvoiceNumber("2026-12-31", issued), "26-0043");
  assert.equal(nextInvoiceNumber("2027-01-01", issued), "27-0001");
  assert.equal(reference(nextInvoiceNumber("2027-01-01", issued)), "SI00 270001");
  assert.equal(nextInvoiceNumber("2027-01-02", { ...issued, 2027: 1 }), "27-0002");
  assert.equal(nextInvoiceNumber("2028-01-01", { ...issued, 2027: 200 }), "28-0001");
});

const data = {
  ...blankInvoice("2026-12-15"),
  name: "Testni naročnik",
  address: "Testna cesta 1",
  city: "2342 Ruše",
  number: "26-0041",
  due: "2027-01-12",
  items: [
    { description: "Mize", unit: "kos", quantity: "12", price: "12,50" },
    { description: "Prevoz", unit: "km", quantity: "35", price: "0.40" },
  ],
};

test("order references survive validation and remain optional for existing invoices", () => {
  const legacy = { ...data };
  delete legacy.purchaseOrder;
  assert.equal(invoiceSchema.parse(legacy).purchaseOrder, undefined);
  assert.equal(invoiceSchema.parse({ ...data, purchaseOrder: " N-123 z dne 1. 12. 2026 " }).purchaseOrder, "N-123 z dne 1. 12. 2026");
});

test("cash markers use the event date and keep parked drafts out of invoice counts and totals", () => {
  const cashSettlement = { name: "Test", date: "2026-12-20", service: "Najem miz" };
  const { invoices, cash } = splitInvoiceRows([
    { id: 1, revision: 1, source: "t1", state: "draft", data: { cashSettlement } },
    { id: 2, revision: 3, source: "p2", state: "draft", data: { ...data, cashSettlement } },
    { id: 3, revision: 1, source: "d3", state: "draft", data },
    { id: 4, revision: 2, source: null, state: "issued", data },
  ]);
  assert.deepEqual(cash, [
    { id: 1, revision: 1, source: "t1", hasDraft: false, ...cashSettlement },
    { id: 2, revision: 3, source: "p2", hasDraft: true, ...cashSettlement },
  ]);
  assert.deepEqual(
    invoices.map((row) => [row.id, row.number, row.amount]),
    [
      [3, "", 16400],
      [4, "26-0041", 16400],
    ],
  );
});

test("invoice and UPN use the same integer cents, Slovenian characters, reference and due date", () => {
  assert.equal(invoiceError(data), undefined);
  assert.equal(total(data), 16400);
  const bytes = paymentBytes(data, "SI00 0000 0000 0000 000");
  const fields = iconv.decode(bytes, "iso-8859-2").split("\n");
  assert.equal(fields.length, 21);
  assert.equal(fields[0], "UPNQR");
  assert.equal(fields[7], "2342 Ruše");
  assert.equal(fields[8], "00000016400");
  assert.deepEqual(fields.slice(11, 16), [
    "GDSV",
    "Plačilo računa 26-0041",
    "12.01.2027",
    "SI00000000000000000",
    "SI00260041",
  ]);
  assert.equal(Number(fields[19]), bytes.length - 4);
  assert.ok(paymentPath(data, "SI00 0000 0000 0000 000").startsWith("M5 5"));
  assert.ok(invoiceError({ ...data, number: "" }));
  assert.ok(invoiceError({ ...data, due: "2025-01-01" }));
  assert.ok(invoiceError({ ...data, items: [{ ...data.items[0], price: "0.0001" }] }));
});

test("a fresh message has no previous customer's links, and review and ZIP are optional", () => {
  const mail = blankMail();
  assert.deepEqual(
    mailParts(mail)
      .filter((p) => p.url)
      .map((p) => p.url),
    [reviewUrl],
  );
  assert.ok(mailError(mail));
  const filled = { ...mail, to: "test@example.com", zip: "https://example.com/file#token", review: false };
  assert.equal(mailError(filled), undefined);
  assert.deepEqual(
    mailParts(filled)
      .filter((p) => p.url)
      .map((p) => p.url),
    [filled.zip],
  );
  assert.ok(mailError({ ...filled, gallery: "javascript:alert()" }));
  assert.equal(blankMail().zip, "");
});

test("accounting archive preserves each stored PDF and escapes CSV formula cells without exposing mail", async () => {
  async function* batches() {
    yield [{ data: { ...data, name: "=1+1" }, pdf: Buffer.from("pdf-one").toString("base64") }];
    yield [{ data: { ...data, number: "26-0042" }, pdf: Buffer.from("pdf-two").toString("base64") }];
  }
  const bytes = new Uint8Array(await new Response(accountingZip(batches())).arrayBuffer());
  const files = unzipSync(bytes);
  assert.equal(strFromU8(files["Racun-26-0041.pdf"]), "pdf-one");
  assert.equal(strFromU8(files["Racun-26-0042.pdf"]), "pdf-two");
  const csv = strFromU8(files["Racuni.csv"]);
  assert.match(csv, /"'=1\+1"/);
  assert.match(csv, /164,00/);
  assert.ok(!csv.includes(reviewUrl));
});
