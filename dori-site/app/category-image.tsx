import { Placeholder } from "./ui";
import type { MarketCategory } from "../lib/market";
import { studioPhotos } from "../lib/studio-photos";

export function CategoryImage({ category }: { category: MarketCategory }) {
  if (category.image_key) return <img src={`/api/images/${encodeURIComponent(category.image_key)}`} alt={category.title} loading="lazy" />;
  const photo = studioPhotos[category.slug]?.[0];
  if (photo) return <span className={photo.originalSrc ? "category-photo studio-generated" : "category-photo"}><img src={photo.src} alt={photo.alt} loading="lazy" /></span>;
  if (category.slug === "botanical-bookmarks") return <span className="category-coming-soon" role="img" aria-label="Botanical bookmarks are being made. More to come."><span className="category-coming-soon-kicker">From the studio</span><strong>In the making</strong><span>Botanical bookmarks are being made.<br/>More to come.</span></span>;
  return <Placeholder label={`${category.title} photography to come`} kind={category.slug === "japanese-journals" ? "book" : "botanical"} />;
}
