import { createHash } from "node:crypto";
import test from "node:test";
import assert from "node:assert/strict";
import { Webhook } from "standardwebhooks";
import { receiveNotification } from "../lib/conversations/resend-hook.ts";

const secret = "whsec_" + Buffer.from("test-only").toString("base64");
const target = "inbound@example.test";
function request(data = {}, type = "email.received", tamper = false) {
  const body = JSON.stringify({ type, data: { to: ["info@eventaj.si"], received_for: [target], subject: "Re: [P-123]", ...data } });
  const now = new Date();
  return new Request("https://example.test", {
    method: "POST",
    body: tamper ? body + " " : body,
    headers: {
      "svix-id": "msg_test",
      "svix-timestamp": String(Math.floor(now.getTime() / 1000)),
      "svix-signature": new Webhook(secret).sign("msg_test", now, body),
    },
  });
}

test("only signed notifications for forwarded replies trigger IMAP", async () => {
  let calls = 0;
  const sync = async () => { calls++; };
  assert.equal((await receiveNotification(request(), undefined, sync, createHash("sha256").update(target).digest("hex"))).status, 503);
  assert.equal((await receiveNotification(request({}, undefined, true), secret, sync, createHash("sha256").update(target).digest("hex"))).status, 401);
  for (const req of [request({}, "email.sent"), request({ received_for: ["elsewhere@example.test"] }), request({ subject: "unrelated" })]) {
    assert.equal((await receiveNotification(req, secret, sync, createHash("sha256").update(target).digest("hex"))).status, 204);
  }
  assert.equal(calls, 0);
  assert.equal((await receiveNotification(request(), secret, sync, createHash("sha256").update(target).digest("hex"))).status, 204);
  assert.equal((await receiveNotification(request({ received_for: [], to: [target], subject: "Re: Ponudba 2026-001" }), secret, sync, createHash("sha256").update(target).digest("hex"))).status, 204);
  assert.equal(calls, 2);
});
