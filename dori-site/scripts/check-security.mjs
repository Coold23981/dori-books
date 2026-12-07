import assert from "node:assert/strict";
import { createHmac } from "node:crypto";
import { readFileSync } from "node:fs";
import { DatabaseSync } from "node:sqlite";
import { fileURLToPath } from "node:url";
import { dirname, resolve } from "node:path";
import { readBodyLimited, readJsonObjectLimited, RequestBodyError, isSafeAmount } from "../lib/request-security.ts";
import { verifyPaystackWebhook } from "../lib/paystack-signature.ts";
import { imageDimensions } from "../lib/image-validation.ts";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const request = (body, contentType = "application/json") => new Request("https://example.invalid/api", { method: "POST", headers: { "Content-Type": contentType }, body });
const rejectsStatus = async (promise, status) => assert.rejects(promise, error => error instanceof RequestBodyError && error.status === status);

assert.deepEqual(await readJsonObjectLimited(request('{"ok":true}'), 100), { ok: true });
await rejectsStatus(readJsonObjectLimited(request("not json"), 100), 400);
await rejectsStatus(readJsonObjectLimited(request("{}", "text/plain"), 100), 415);
await rejectsStatus(readBodyLimited(request("x".repeat(101)), 100), 413);
await rejectsStatus(readBodyLimited(new Request("https://example.invalid", { method: "POST", body: "x".repeat(101), headers: { "Content-Length": "101" } }), 100), 413);
assert.equal(isSafeAmount(0), true);
assert.equal(isSafeAmount(Number.MAX_SAFE_INTEGER + 1), false);
assert.equal(isSafeAmount(-1), false);

const bytes = new TextEncoder().encode('{"event":"charge.success","data":{"reference":"test"}}');
const secret = "whsec_test", legacySecret = "sk_test";
const timestamp = String(Math.floor(Date.now() / 1000));
const modern = createHmac("sha512", secret).update(timestamp).update(".").update(bytes).digest("hex");
const legacy = createHmac("sha512", legacySecret).update(bytes).digest("hex");
const header = `t=${timestamp},v1=whk_test:${modern}`;
assert.equal(verifyPaystackWebhook(bytes, header, null, secret, legacySecret), true);
assert.equal(verifyPaystackWebhook(new TextEncoder().encode("tampered"), header, null, secret, legacySecret), false);
assert.equal(verifyPaystackWebhook(bytes, `t=${Number(timestamp) - 301},v1=whk_test:${modern}`, null, secret, legacySecret), false);
assert.equal(verifyPaystackWebhook(bytes, `t=${timestamp},v1=whk_test:${"0".repeat(128)}`, legacy, secret, legacySecret), false);
assert.equal(verifyPaystackWebhook(bytes, null, legacy, secret, legacySecret), true);

const png = readFileSync(resolve(root, "public/images/studio/mini-canvas.png"));
const jpeg = readFileSync(resolve(root, "public/images/erica-hermani/canvas.jpg"));
assert.ok(imageDimensions(png, "image/png"));
assert.ok(imageDimensions(jpeg, "image/jpeg"));
assert.equal(imageDimensions(png, "image/jpeg"), null);
assert.equal(imageDimensions(new Uint8Array([60, 115, 118, 103, 62]), "image/png"), null);

const database = new DatabaseSync(":memory:");
for (const name of ["0000_initial.sql", "0004_checkout_idempotency.sql"]) {
  database.exec(readFileSync(resolve(root, "drizzle", name), "utf8").replaceAll("--> statement-breakpoint", ""));
}
const insert = database.prepare("INSERT INTO orders (id,status,customer_name,customer_email,address_json,shipping_zone_id,shipping_cents,subtotal_cents,total_cents,currency,created_at,expires_at,checkout_key,checkout_payload_hash) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?)");
const values = id => [id, "pending", "Test", "test@example.invalid", "{}", "zone", 0, 100, 100, "ZAR", Date.now(), Date.now() + 60_000, "same-key", "hash"];
insert.run(...values("order-one"));
assert.throws(() => insert.run(...values("order-two")), /UNIQUE constraint failed/);
database.close();
console.log("Security checks passed: body limits, signatures, image formats and checkout idempotency.");
