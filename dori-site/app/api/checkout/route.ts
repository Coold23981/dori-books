import { createHash } from "node:crypto";
import { db, type Work } from "../../../lib/catalog";
import { config, json, sameOrigin, validEmail } from "../../../lib/server";
import { isSafeAmount, readJsonObjectLimited, RequestBodyError } from "../../../lib/request-security";
import { initializePaystackTransaction } from "../../../lib/paystack";

type Zone = { id: string; countries_json: string; price_cents: number };
type Attempt = { status: string; checkout_payload_hash: string; authorization_url: string | null; expires_at: number };
const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

async function existingAttempt(key: string, hash: string): Promise<Response | null> {
  const attempt = await db()!.prepare("SELECT status,checkout_payload_hash,authorization_url,expires_at FROM orders WHERE checkout_key = ?")
    .bind(key).first<Attempt>();
  if (!attempt) return null;
  if (attempt.checkout_payload_hash !== hash) return json("This checkout attempt has different details.", 409);
  if (attempt.status === "pending" && attempt.expires_at > Date.now() && attempt.authorization_url) {
    return Response.json({ authorization_url: attempt.authorization_url });
  }
  if (attempt.status === "pending" && attempt.expires_at > Date.now()) {
    return Response.json({ message: "Checkout is still starting. Please retry.", retry_same_attempt: true },
      { status: 409, headers: { "Retry-After": "2" } });
  }
  return Response.json({ message: "This checkout attempt is no longer available. Please try again.", retry_new_attempt: true }, { status: 409 });
}

export async function POST(request: Request) {
  if (!sameOrigin(request)) return json("Request origin was not accepted.", 403);
  const c = config();
  if (c.CHECKOUT_ENABLED !== "true" || !c.DB || !c.SITE_URL || !c.PAYSTACK_SECRET_KEY) {
    return json("Checkout is not active yet.", 503);
  }
  let d: Record<string, unknown>;
  try { d = await readJsonObjectLimited(request, 16_000); }
  catch (error) { return error instanceof RequestBodyError ? json(error.message, error.status) : json("Invalid request."); }

  if (typeof d.checkoutAttemptId !== "string" || !uuid.test(d.checkoutAttemptId) ||
      typeof d.name !== "string" || d.name.trim().length < 2 || d.name.length > 100 || !validEmail(d.email) ||
      typeof d.address1 !== "string" || d.address1.trim().length < 4 || d.address1.length > 200 ||
      (d.address2 !== undefined && (typeof d.address2 !== "string" || d.address2.length > 200)) ||
      typeof d.city !== "string" || d.city.trim().length < 2 || d.city.length > 100 ||
      typeof d.postcode !== "string" || d.postcode.trim().length < 2 || d.postcode.length > 30 ||
      typeof d.country !== "string" || !/^[A-Z]{2}$/.test(d.country) ||
      typeof d.zoneId !== "string" || !uuid.test(d.zoneId) ||
      !Array.isArray(d.items) || d.items.length < 1 || d.items.length > 20) {
    return json("Please review your checkout details.");
  }
  const items = d.items as { id?: unknown; qty?: unknown }[];
  if (items.some(item => !item || typeof item !== "object" || Array.isArray(item) || typeof item.id !== "string" || !uuid.test(item.id) || !Number.isSafeInteger(item.qty) || Number(item.qty) < 1 || Number(item.qty) > 20) ||
      new Set(items.map(item => item.id)).size !== items.length) return json("Invalid bag items.");

  const name = d.name.trim();
  const email = String(d.email).trim().toLowerCase();
  const address = { address1: d.address1.trim(), address2: typeof d.address2 === "string" ? d.address2.trim() : "", city: d.city.trim(), postcode: d.postcode.trim(), country: d.country };
  const hash = createHash("sha256").update(JSON.stringify({ name, email, address, zoneId: d.zoneId, items: [...items].sort((a, b) => String(a.id).localeCompare(String(b.id))) })).digest("hex");
  try {
    const previous = await existingAttempt(d.checkoutAttemptId, hash);
    if (previous) return previous;
  } catch { return json("Checkout storage is unavailable.", 503); }

  const zone = await db()!.prepare("SELECT id,countries_json,price_cents FROM shipping_zones WHERE id = ? AND active = 1").bind(d.zoneId).first<Zone>();
  if (!zone) return json("Select an available shipping option.");
  let countries: string[];
  try { countries = JSON.parse(zone.countries_json); }
  catch { return json("Shipping configuration is invalid.", 503); }
  if (!Array.isArray(countries) || !countries.includes(d.country) || !isSafeAmount(zone.price_cents)) return json("Shipping configuration is invalid.", 503);

  const works: Work[] = [];
  let subtotal = 0;
  for (const item of items) {
    const work = await db()!.prepare("SELECT * FROM artworks WHERE id = ?").bind(item.id).first<Work>();
    if (!work || work.status !== "available" || !isSafeAmount(work.price_cents) || work.price_cents === 0 || work.currency !== "ZAR" ||
        !isSafeAmount(work.stock_total) || Number(item.qty) > work.stock_total || (work.edition_size === 1 && Number(item.qty) > 1)) {
      return json("A selected work is no longer available.", 409);
    }
    subtotal += work.price_cents * Number(item.qty);
    if (!Number.isSafeInteger(subtotal)) return json("Checkout total is invalid.", 503);
    works.push(work);
  }
  const total = subtotal + zone.price_cents;
  if (!Number.isSafeInteger(total) || total <= 0) return json("Checkout total is invalid.", 503);
  const now = Date.now(), id = crypto.randomUUID(), expiry = now + 30 * 60 * 1000;
  const statements = [
    db()!.prepare("INSERT INTO orders (id,status,customer_name,customer_email,address_json,shipping_zone_id,shipping_cents,subtotal_cents,total_cents,currency,created_at,expires_at,checkout_key,checkout_payload_hash) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?)")
      .bind(id, "pending", name, email, JSON.stringify(address), zone.id, zone.price_cents, subtotal, total, "ZAR", now, expiry, d.checkoutAttemptId, hash),
    ...items.map((item, index) => db()!.prepare("INSERT INTO order_items (id,order_id,artwork_id,title,quantity,unit_cents) VALUES (?,?,?,?,?,?)")
      .bind(crypto.randomUUID(), id, works[index].id, works[index].title, item.qty, works[index].price_cents)),
  ];
  try { await db()!.batch(statements); }
  catch {
    try { const previous = await existingAttempt(d.checkoutAttemptId, hash); if (previous) return previous; }
    catch { return json("Checkout storage is unavailable.", 503); }
    return json("A selected work has just become unavailable. Please review your bag.", 409);
  }
  let authorizationUrl: string;
  try { authorizationUrl = await initializePaystackTransaction({ id, total_cents: total, customer_email: email }); }
  catch {
    await db()!.prepare("UPDATE orders SET status = 'cancelled' WHERE id = ? AND status = 'pending'").bind(id).run();
    return Response.json({ message: "Paystack could not start the payment. Please try again.", retry_new_attempt: true }, { status: 502 });
  }
  try {
    await db()!.prepare("UPDATE orders SET authorization_url = ? WHERE id = ? AND status = 'pending'").bind(authorizationUrl, id).run();
  } catch {
    console.error("checkout_authorization_store_failed", { order_id: id });
    return json("Checkout is unavailable right now.", 503);
  }
  return Response.json({ authorization_url: authorizationUrl });
}
