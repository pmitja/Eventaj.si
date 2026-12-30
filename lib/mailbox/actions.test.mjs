// Isolate all external I/O. SMTP must never run during tests.
import test from "node:test";
import assert from "node:assert/strict";
import { registerHooks } from "node:module";
import PostalMime from "postal-mime";

const stub = `
export const log=[];
export const mode={};
export class MailError extends Error {}
export const errorText=e=>e.message;
export const requireAdminAction=async()=>{if(mode.student)throw new Error('denied'); return {name:'Ana'}};
export const mailEnabled=()=>!mode.disabled;
export const read=async()=>({messageId:'<parent@example.org>',attachments:[]});
export const credentials=()=>({});
export const listMail=()=>{}, openMail=()=>{}, select=()=>{};
export const related=()=>mode.link;
const db=async parts=>{log.push(parts[0].trim().split(' ')[0]);return mode.duplicate?[]:[{id:1}]};
db.transaction=entries=>Promise.all(entries);
export const sql=()=>db;
export const connect=fn=>fn({
  append:async(path,raw)=>{log.push(path);mode.raw=raw;return !mode.appendError;},
  messageFlagsAdd:async()=>{log.push('answered');return true},
  messageMove:async()=>{log.push('moved');return true},
  capabilities:new Set(['MOVE'])
},{sent:'sent',drafts:'drafts',trash:'trash'});
export default {createTransport:()=>({sendMail:async()=>{log.push('smtp');if(mode.timeout)throw new Error('timeout')}})};
`;
const mock = "data:text/javascript," + encodeURIComponent(stub);
const hook = registerHooks({
  resolve(name, ctx, next) {
    if (
      ["nodemailer", "@/lib/admin-auth", "@/lib/db", "@/lib/mailbox/server", "@/lib/conversations/mail"].includes(name) &&
      ctx.parentURL?.endsWith("actions.ts")
    )
      return { shortCircuit: true, url: mock };
    if (name.startsWith("@/lib/mailbox/") || name === "./model")
      return { shortCircuit: true, url: new URL("./" + name.split("/").pop() + ".ts", import.meta.url).href };
    return next(name, ctx);
  },
});
const { submit, open, list, change } = await import("../../app/admin/(app)/posta/actions.ts");
const { mode, log } = await import(mock);
hook.deregister();

function form() {
  const f = new FormData();
  for (const [k, v] of Object.entries({
    to: "test@example.org",
    mode: "send",
    key: crypto.randomUUID(),
    ref: "inbox:1:2",
    subject: "Re: Test",
    text: "Pozdrav",
  }))
    f.set(k, v);
  return f;
}
test.beforeEach(() => {
  log.length = 0;
  for (const k of Object.keys(mode)) delete mode[k];
});
test("every operation requires an admin", async () => {
  mode.student = true;
  for (const fn of [submit, open, list, change]) await assert.rejects(fn(form()), /denied/);
  assert.deepEqual(log, []);
});
test("a draft does not reach SMTP and is kept when replacement fails", async () => {
  const f = form();
  f.set("mode", "draft");
  f.set("ref", "drafts:1:2");
  mode.appendError = true;
  assert.equal((await submit(f)).ok, false);
  assert.deepEqual(log, ["drafts"]);
});
test("reply goes to SMTP once, then to Sent before flagging the original", async () => {
  const f = form();
  f.append("files", new File(["data"], "document.txt"));
  assert.deepEqual(await submit(f), { ok: true, data: "" });
  const parsed = await PostalMime.parse(mode.raw);
  assert.equal(parsed.inReplyTo, "<parent@example.org>");
  assert.equal(parsed.attachments[0].filename, "document.txt");
  assert.deepEqual(log, ["INSERT", "smtp", "UPDATE", "sent", "answered"]);
  mode.duplicate = true;
  assert.equal((await submit(f)).ok, false);
  assert.equal(log.filter((v) => v === "smtp").length, 1);
});
test("a filing failure after SMTP is reported as a warning, not a send failure", async () => {
  mode.appendError = true;
  const result = await submit(form());
  assert.equal(result.ok, true);
  assert.match(result.data, /Poslano/);
});
test("changed conversation and disabled sending both stop before SMTP", async () => {
  mode.link = { id: 1, revision: 7 };
  const f = form();
  f.set("revision", "6");
  assert.equal((await submit(f)).ok, false);
  mode.disabled = true;
  f.set("revision", "7");
  assert.equal((await submit(f)).ok, false);
  assert.deepEqual(log, []);
});
test("uncertain delivery never files a sent copy or removes the draft", async () => {
  mode.timeout = true;
  const f = form();
  f.set("ref", "drafts:1:2");
  assert.equal((await submit(f)).ok, false);
  assert.deepEqual(log, ["INSERT", "smtp"]);
});
