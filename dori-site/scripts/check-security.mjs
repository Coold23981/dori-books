import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { readBodyLimited, readJsonObjectLimited, RequestBodyError } from "../lib/request-security.ts";
import { initialCategories } from "../lib/market.ts";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const request = (body, contentType = "application/json") => new Request("https://example.invalid/api", {
  method: "POST", headers: { "Content-Type": contentType }, body,
});
const rejectsStatus = (promise, status) => assert.rejects(promise,
  error => error instanceof RequestBodyError && error.status === status);

assert.deepEqual(await readJsonObjectLimited(request('{"ok":true}'), 100), { ok: true });
await rejectsStatus(readJsonObjectLimited(request("not json"), 100), 400);
await rejectsStatus(readJsonObjectLimited(request("{}", "text/plain"), 100), 415);
await rejectsStatus(readBodyLimited(request("x".repeat(101)), 100), 413);

assert.equal(initialCategories.filter(category => category.active === 1).length, 4);
for (const category of initialCategories.filter(category => category.active === 1)) {
  const prefix = category.slug === "a4-drawings" ? "a4-original" :
    category.slug === "mini-canvases" ? "mini-canvas" :
    category.slug === "samplers" ? "binding-sampler" : "small-journal";
  assert.ok(existsSync(resolve(root, "public/images/studio", `${prefix}.png`)), `${category.slug} image is missing`);
}
console.log("Security and static catalogue checks passed.");
