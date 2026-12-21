import test from "node:test";
import assert from "node:assert/strict";
import { callbackAction, privateOwner, telegramSecret, validSecret } from "../lib/conversations/telegram-auth.ts";

test("Webhook requires the configured secret", () => {
  const secret = telegramSecret("test");
  assert.ok(validSecret("test", secret));
  assert.ok(!validSecret("wrong", secret));
  assert.ok(!validSecret(undefined, secret));
  assert.ok(!validSecret("test", null));
  assert.ok(!validSecret("test", "short"));
});

test("Only the owner's private messages and button clicks are accepted", () => {
  const from = { id: 12, is_bot: false };
  const message = { chat: { id: 12, type: "private" }, from };
  const update = { update_id: 1, message };
  assert.ok(privateOwner(update, "12"));
  assert.ok(!privateOwner(update, "13"));
  assert.ok(!privateOwner({ ...update, message: { ...message, chat: { id: 12, type: "group" } } }, "12"));
  const click = user => privateOwner({ update_id: 2, callback_query: { message, from: user } }, "12");
  assert.ok(click(from));
  assert.ok(!click({ ...from, id: 13 }));
  assert.ok(!click({ ...from, is_bot: true }));
});

test("Approval needs an explicit task and draft version", () => {
  assert.deepEqual(callbackAction("send:73:2"), { action: "send", taskId: 73, version: 2 });
  for (const data of ["send", "send:73", "send:73:-1", "send:73:1:2", "invoice:73:1"])
    assert.equal(callbackAction(data), null);
});
