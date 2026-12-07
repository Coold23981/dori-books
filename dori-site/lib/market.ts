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

export async function getMarketCategories(): Promise<MarketCategory[]> {
  return visibleCategories(initialCategories);
}

export async function getMarketCategory(slug: string): Promise<MarketCategory | null> {
  if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug)) return null;
  return (await getMarketCategories()).find(category => category.slug === slug) ?? null;
}
