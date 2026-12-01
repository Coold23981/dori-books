import { db } from "./catalog";

export type MarketCategory = {
  id: string;
  slug: string;
  title: string;
  description: string;
  image_key: string | null;
  sort_order: number;
  active: number;
};

export const initialCategories: MarketCategory[] = [
  { id: "a4e46b34-64f9-4ee4-a001-75f24a584001", slug: "a4-drawings", title: "A4 originals", description: "Original botanical drawings on A4 paper.", image_key: null, sort_order: 1, active: 1 },
  { id: "a4e46b34-64f9-4ee4-a001-75f24a584002", slug: "mini-canvases", title: "Canvases", description: "Original botanical drawings on small canvases.", image_key: null, sort_order: 2, active: 1 },
  { id: "a4e46b34-64f9-4ee4-a001-75f24a584005", slug: "samplers", title: "Samplers", description: "Framed samplers of Japanese paper, card and decorative binding.", image_key: null, sort_order: 3, active: 1 },
  { id: "a4e46b34-64f9-4ee4-a001-75f24a584003", slug: "japanese-journals", title: "Small books", description: "Small hand bound books with botanical artwork.", image_key: null, sort_order: 4, active: 1 },
  { id: "a4e46b34-64f9-4ee4-a001-75f24a584004", slug: "botanical-bookmarks", title: "Botanical bookmarks", description: "Botanical bookmarks are being made. More to come.", image_key: null, sort_order: 5, active: 0 },
];

// Keep the category and its content intact while it is temporarily hidden.
const visibleCategories = (categories: MarketCategory[]) => categories.filter(category => category.active === 1 && category.slug !== "botanical-bookmarks");

const originalTitles: Record<string, string> = {
  "a4-drawings": "Original A4 botanical drawings",
  "mini-canvases": "Mini botanical canvases",
  "japanese-journals": "Japanese botanical journals",
};

export async function getMarketCategories(): Promise<MarketCategory[]> {
  if (!db()) return visibleCategories(initialCategories);
  try {
    const categories = (await db()!.prepare("SELECT * FROM market_categories WHERE active = 1 ORDER BY sort_order, title").all<MarketCategory>()).results;
    const refreshed = categories.map(category => {
      const seed = initialCategories.find(item => item.slug === category.slug);
      if (category.slug === "botanical-bookmarks" && category.description === "Hand drawn botanical bookmarks.") {
        return { ...category, description: seed!.description, sort_order: seed!.sort_order };
      }
      return seed && category.title === originalTitles[category.slug]
        ? { ...category, title: seed.title, description: seed.description, sort_order: seed.sort_order }
        : category;
    });
    if (!categories.some(category => category.slug === "samplers")) {
      const sampler = await db()!.prepare("SELECT active FROM market_categories WHERE slug = 'samplers'").first<{ active: number }>();
      if (!sampler) refreshed.push(initialCategories[2]);
    }
    return visibleCategories(refreshed).sort((a, b) => a.sort_order - b.sort_order || a.title.localeCompare(b.title));
  } catch {
    return visibleCategories(initialCategories);
  }
}

export async function getMarketCategory(slug: string): Promise<MarketCategory | null> {
  if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug)) return null;
  return (await getMarketCategories()).find(category => category.slug === slug) ?? null;
}
