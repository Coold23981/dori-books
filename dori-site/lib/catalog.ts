// Public catalogue content lives in the repository until a future host provides
// persistent inventory and order storage. Approved galleries use studio-photos.ts.
export type Work = {
  id: string; slug: string; title: string; category: string; description: string | null;
  species: string | null; materials: string | null; binding: string | null;
  dimensions: string | null; year: number | null; edition_size: number | null;
  signature: string | null; framing: string | null; price_cents: number | null;
  currency: string; stock_total: number; available_stock: number; status: string;
  featured: number; collection_id: string | null; images_json: string; created_at: string;
};
export type Collection = { id: string; slug: string; title: string; description: string | null; release_date: string | null; status: string; image_key: string | null };
export type Journal = { id: string; slug: string; title: string; body: string; summary: string | null; published_at: string | null; image_key: string | null; seo_description: string | null; status: string };

const works: Work[] = [];
const journal: Journal[] = [];

export async function getWorks(category?: string): Promise<Work[]> {
  return works.filter(work => !category || category === "all" || work.category === category);
}
export async function getCategories(): Promise<string[]> {
  return [...new Set(works.map(work => work.category))];
}
export async function getFeatured(): Promise<Work[]> {
  return works.filter(work => work.featured === 1 && work.status === "available").slice(0, 3);
}
export async function getWork(slug: string): Promise<Work | null> {
  return works.find(work => work.slug === slug) ?? null;
}
export async function getLatestCollection(): Promise<Collection | null> { return null; }
export async function getJournal(): Promise<Journal[]> { return journal; }
export async function getEntry(slug: string): Promise<Journal | null> {
  return journal.find(entry => entry.slug === slug) ?? null;
}
export async function getContent(): Promise<Record<string, string>> { return {}; }
export function imageKeys(work: Work): string[] {
  try {
    const value: unknown = JSON.parse(work.images_json);
    return Array.isArray(value) ? value.filter((key): key is string => typeof key === "string" && /^\/images\/[a-z0-9/_-]+\.(?:jpg|png|webp)$/.test(key)) : [];
  } catch { return []; }
}
export { money } from "./format";
