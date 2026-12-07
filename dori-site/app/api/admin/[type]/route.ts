import { db } from "../../../../lib/catalog";
import { isAdmin, safeSlug } from "../../../../lib/admin";
import { json, sameOrigin } from "../../../../lib/server";
import { isSafeAmount, readJsonObjectLimited, RequestBodyError } from "../../../../lib/request-security";

const tables = { artworks: "artworks", categories: "market_categories", collections: "collections", journal: "journal", shipping: "shipping_zones", orders: "orders", content: "site_content" } as const;
type Type = keyof typeof tables;
const imageKey = /^artwork-[0-9a-f-]{36}\.(jpg|png|webp)$/;
const idPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const requiredText = (value: unknown, max: number) => typeof value === "string" && value.trim().length > 0 && value.length <= max;
const optionalText = (value: unknown, max: number) => value == null || (typeof value === "string" && value.length <= max);
const optionalImage = (value: unknown) => value == null || value === "" || (typeof value === "string" && imageKey.test(value));

export async function GET(_request: Request, { params }: { params: Promise<{ type: string }> }) {
  if (!await isAdmin()) return json("Forbidden", 403);
  const type = (await params).type as Type;
  const database = db();
  if (!tables[type] || !database) return json("Unknown resource", 404);
  const result = await database.prepare(`SELECT * FROM ${tables[type]} ORDER BY rowid DESC LIMIT 200`).all();
  return Response.json({ items: result.results });
}

export async function POST(request: Request, { params }: { params: Promise<{ type: string }> }) {
  if (!await isAdmin()) return json("Forbidden", 403);
  if (!sameOrigin(request)) return json("Invalid origin", 403);
  const type = (await params).type as Type;
  const database = db();
  if (!tables[type] || type === "orders" || !database) return json("Unknown resource", 404);
  let d: Record<string, unknown>;
  try { d = await readJsonObjectLimited(request, 64_000); }
  catch (error) { return error instanceof RequestBodyError ? json(error.message, error.status) : json("Invalid request."); }
  if (d.id != null && (typeof d.id !== "string" || !idPattern.test(d.id))) return json("Invalid record ID");
  const id = typeof d.id === "string" ? d.id : crypto.randomUUID();

  try {
    if (type === "artworks") {
      if (!safeSlug(d.slug) || !requiredText(d.title, 120) || !safeSlug(d.category) ||
          !["draft", "available", "sold_out", "coming_soon", "archived"].includes(String(d.status)) ||
          !isSafeAmount(d.stock_total) || (d.price_cents !== null && !isSafeAmount(d.price_cents)) ||
          (d.edition_size !== null && (!Number.isSafeInteger(d.edition_size) || Number(d.edition_size) < 1)) ||
          (d.edition_size !== null && Number(d.stock_total) > Number(d.edition_size)) ||
          (d.year != null && (!Number.isSafeInteger(d.year) || Number(d.year) < 1000 || Number(d.year) > 2100)) ||
          ![d.description, d.species, d.materials, d.binding, d.dimensions, d.signature, d.framing].every(value => optionalText(value, 5_000)) ||
          (d.collection_id != null && d.collection_id !== "" && (typeof d.collection_id !== "string" || !idPattern.test(d.collection_id)))) return json("Invalid artwork fields");
      const images = Array.isArray(d.images) ? d.images : [];
      if (images.length > 12 || images.some(value => typeof value !== "string" || !imageKey.test(value))) return json("Invalid artwork images");
      await database.prepare("INSERT INTO artworks (id,slug,title,category,description,species,materials,binding,dimensions,year,edition_size,signature,framing,price_cents,currency,stock_total,status,featured,collection_id,images_json,created_at) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?) ON CONFLICT(id) DO UPDATE SET slug=excluded.slug,title=excluded.title,category=excluded.category,description=excluded.description,species=excluded.species,materials=excluded.materials,binding=excluded.binding,dimensions=excluded.dimensions,year=excluded.year,edition_size=excluded.edition_size,signature=excluded.signature,framing=excluded.framing,price_cents=excluded.price_cents,stock_total=excluded.stock_total,status=excluded.status,featured=excluded.featured,collection_id=excluded.collection_id,images_json=excluded.images_json")
        .bind(id,d.slug,d.title,d.category,d.description||null,d.species||null,d.materials||null,d.binding||null,d.dimensions||null,d.year||null,d.edition_size,d.signature||null,d.framing||null,d.price_cents,"ZAR",d.stock_total,d.status,d.featured?1:0,d.collection_id||null,JSON.stringify(images),new Date().toISOString()).run();
    } else if (type === "categories") {
      if (!safeSlug(d.slug) || !requiredText(d.title, 120) || typeof d.description !== "string" || d.description.length > 500 ||
          !isSafeAmount(d.sort_order) || !optionalImage(d.image_key)) return json("Invalid category fields");
      await database.prepare("INSERT INTO market_categories (id,slug,title,description,image_key,sort_order,active) VALUES (?,?,?,?,?,?,?) ON CONFLICT(id) DO UPDATE SET slug=excluded.slug,title=excluded.title,description=excluded.description,image_key=excluded.image_key,sort_order=excluded.sort_order,active=excluded.active")
        .bind(id,d.slug,String(d.title).trim(),d.description,d.image_key||null,d.sort_order,d.active?1:0).run();
    } else if (type === "collections") {
      if (!safeSlug(d.slug) || !requiredText(d.title, 120) || !optionalText(d.description, 5_000) || !optionalText(d.release_date, 40) ||
          !optionalImage(d.image_key) || !["draft", "available", "coming_soon", "archived"].includes(String(d.status))) return json("Invalid collection fields");
      await database.prepare("INSERT INTO collections (id,slug,title,description,release_date,status,image_key) VALUES (?,?,?,?,?,?,?) ON CONFLICT(id) DO UPDATE SET slug=excluded.slug,title=excluded.title,description=excluded.description,release_date=excluded.release_date,status=excluded.status,image_key=excluded.image_key")
        .bind(id,d.slug,d.title,d.description||null,d.release_date||null,d.status,d.image_key||null).run();
    } else if (type === "journal") {
      if (!safeSlug(d.slug) || !requiredText(d.title, 120) || typeof d.body !== "string" || d.body.length > 40_000 ||
          !optionalText(d.summary, 1_000) || !optionalText(d.seo_description, 500) || !optionalText(d.published_at, 40) ||
          !optionalImage(d.image_key) || !["draft", "published"].includes(String(d.status))) return json("Invalid journal fields");
      await database.prepare("INSERT INTO journal (id,slug,title,body,summary,published_at,image_key,seo_description,status) VALUES (?,?,?,?,?,?,?,?,?) ON CONFLICT(id) DO UPDATE SET slug=excluded.slug,title=excluded.title,body=excluded.body,summary=excluded.summary,published_at=excluded.published_at,image_key=excluded.image_key,seo_description=excluded.seo_description,status=excluded.status")
        .bind(id,d.slug,d.title,d.body,d.summary||null,d.status==="published"?(d.published_at||new Date().toISOString()):null,d.image_key||null,d.seo_description||null,d.status).run();
    } else if (type === "shipping") {
      if (!requiredText(d.name, 120) || !Array.isArray(d.countries) || d.countries.length < 1 || d.countries.length > 100 ||
          d.countries.some(value => typeof value !== "string" || !/^[A-Z]{2}$/.test(value)) || !isSafeAmount(d.price_cents)) return json("Invalid shipping fields");
      await database.prepare("INSERT INTO shipping_zones (id,name,countries_json,price_cents,active) VALUES (?,?,?,?,?) ON CONFLICT(id) DO UPDATE SET name=excluded.name,countries_json=excluded.countries_json,price_cents=excluded.price_cents,active=excluded.active")
        .bind(id,d.name,JSON.stringify(d.countries),d.price_cents,d.active?1:0).run();
    } else if (type === "content") {
      if (!["hero_title", "hero_intro", "home_intro"].includes(String(d.key)) || typeof d.value !== "string" || d.value.length > 2_000) return json("Invalid content fields");
      await database.prepare("INSERT INTO site_content (key,value) VALUES (?,?) ON CONFLICT(key) DO UPDATE SET value=excluded.value").bind(d.key,d.value).run();
    }
    return Response.json({ id });
  } catch { return json("Could not save. Check unique slugs and field values.", 409); }
}
