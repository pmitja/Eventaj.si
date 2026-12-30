import test from "node:test";
import assert from "node:assert/strict";
import { registerHooks } from "node:module";
import PostalMime from "postal-mime";
import { address, parseRef, refKey, identifiers, safeFile } from "./model.ts";

const hook = registerHooks({
  resolve(name, ctx, next) {
    if (name === "./model") return { shortCircuit: true, url: new URL("./model.ts", import.meta.url).href };
    return next(name, ctx);
  },
});
const { build, fields } = await import("./compose.ts");
hook.deregister();

test("mail references only allow known folders, validity and positive UIDs", () => {
  const ref = { folder: "drafts", validity: "44531", uid: 45 };
  assert.deepEqual(parseRef(refKey(ref)), ref);
  for (const key of ["inbox:123:0", "__proto__:1:2", "inbox:1:*", "trash:1:2:3", "invalid:1:1"]) assert.throws(() => parseRef(key));
});
test("match explicit inquiry and offer numbers, ignore unrelated numbers", () => {
  assert.deepEqual(identifiers("Re: Ponudba št. 2027-153 [P-392]"), { id: 392, number: "2027-153" });
  assert.deepEqual(identifiers("Dogodek 2027-10"), { id: null, number: null });
});
function form() {
  const data = new FormData();
  data.set("key", crypto.randomUUID());
  data.set("text", "Pošiljam prilogo.\nŽiga");
  data.set("to", "ana@example.org");
  data.set("subject", "Re: Šolski ples");
  return data;
}
test("a reply preserves UTF-8, thread, actor, sender and binary attachment without network access", async () => {
  const input = fields(form(), false);
  const bytes = Buffer.from([0, 5, 20, 255]);
  const { raw, messageId } = await build(input, "Žiga", [{ filename: "Načrt.pdf", content: bytes }], "<test@example.org>");
  const parsed = await PostalMime.parse(raw);
  assert.equal(parsed.messageId, messageId);
  assert.equal(parsed.from.address, address);
  assert.match(parsed.from.name, /Žiga/);
  assert.equal(parsed.to[0].address, input.to);
  assert.equal(parsed.subject, input.subject);
  assert.equal(parsed.text.trim(), input.text);
  assert.equal(parsed.inReplyTo, "<test@example.org>");
  assert.equal(parsed.attachments[0].filename, "Načrt.pdf");
  assert.deepEqual(Buffer.from(parsed.attachments[0].content), bytes);
});
test("draft without recipient saves but cannot send", async () => {
  const data = form();
  data.set("to", "");
  assert.throws(() => fields(data, false));
  const { raw } = await build(fields(data, true), "Jan", []);
  const parsed = await PostalMime.parse(raw);
  assert.equal(parsed.text.trim(), data.get("text"));
  assert.equal(parsed.to, undefined);
});
test("reject injected headers and oversized files", async () => {
  const data = form();
  data.set("subject", "Test\r\nBcc: other@example.org");
  assert.throws(() => fields(data, false));
  data.set("subject", "Pozdrav");
  data.set("to", "test@example.org,extra@example.org");
  assert.throws(() => fields(data, false));
  assert.doesNotMatch(safeFile("../name\r\n.txt", 0), /[\/\n\r]/);
  await assert.rejects(build(fields(form(), false), "Jan", [{ filename: "big", content: Buffer.alloc(4000001) }]));
});
