import type { Metadata } from "next";
import Link from "../../site-link";
import { notFound } from "next/navigation";
import { getWorks } from "../../../lib/catalog";
import { getMarketCategory, getMarketCategories } from "../../../lib/market";
import { WorkGrid } from "../../works";
import { CategoryImage } from "../../category-image";
import { studioPhotos } from "../../../lib/studio-photos";

export const dynamic = "force-dynamic";
type Props = { params: Promise<{ category: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const category = await getMarketCategory((await params).category);
  return { title: category?.title ?? "Market", description: category?.description ?? "Botanical works by Mandy Lebides." };
}

export default async function CategoryPage({ params }: Props) {
  const category = await getMarketCategory((await params).category);
  if (!category) notFound();
  const [works, categories] = await Promise.all([getWorks(category.slug), getMarketCategories()]);
  const related = categories.filter(item => item.slug !== category.slug).slice(0, 3);
  const photos = studioPhotos[category.slug] ?? [];
  const isSampler = category.slug === "samplers";
  const isBookmark = category.slug === "botanical-bookmarks";
  return <main id="main">
    <div className="wrap page-intro market-intro"><Link href="/market" className="text-link">← Back to market</Link><p className="eyebrow" style={{marginTop:40}}>The market</p><h1>{category.title}</h1><p>{category.description}</p></div>
    {photos.length > 0 ? <section className="wrap studio-work-preview" aria-label={`${category.title} photographs`}>
      <div className="studio-photo-grid">{photos.map(photo => <figure className={photo.originalSrc ? "studio-photo studio-generated" : "studio-photo"} key={photo.src}><a href={photo.src} target="_blank" rel="noopener noreferrer" aria-label={`View full studio image: ${photo.caption}`}><img src={photo.src} alt={photo.alt}/></a><figcaption>{photo.caption}{photo.originalSrc && <> · <a href={photo.originalSrc} target="_blank" rel="noopener noreferrer">View original photo</a></>}</figcaption></figure>)}</div>
      <div className="studio-work-copy"><p className="eyebrow">From the studio</p><h2>{isSampler ? "Japanese binding sampler" : <i>Erica hermani</i>}</h2><p>{photos[0]?.description ?? "This Hermanus area species is listed as endangered on the South African Red List."}</p>{isSampler ? <p className="studio-order-note">A larger book using this binding is made to order.</p> : <a className="text-link" href="https://redlist.sanbi.org/species.php?species=1820-1276" target="_blank" rel="noopener noreferrer">About the species ↗</a>}</div>
    </section> : <section className="wrap collection-showcase" aria-label={`${category.title} preview`}><div className="collection-showcase-media"><CategoryImage category={category}/></div><div className="collection-showcase-copy"><p className="eyebrow">From the studio</p><h2>{category.title}</h2><p>{isBookmark ? "The bookmarks are being made. Photographs and details will follow when they are ready." : category.description}</p><Link href="/process" className="btn">The making process</Link></div></section>}
    <section className="wrap section-sm line">{works.length ? <WorkGrid works={works}/> : <div className="empty collection-empty"><p className="eyebrow">In preparation</p><h2>{isBookmark ? "Botanical bookmarks are coming." : "New pieces are on their way."}</h2><p>{isBookmark ? "Products are being made. More to come." : isSampler ? "Ordering details and prices for larger books will be added when confirmed." : photos[0]?.description ? "Availability and prices will be added when confirmed." : photos.length ? "The artist's descriptions, availability and prices will be added when confirmed." : "Photographs, descriptions, availability and prices will be added when confirmed."}</p><div className="studio-next-actions"><Link href="/market" className="btn">Browse all collections</Link><Link href="/artist" className="text-link">Meet the artist ↗</Link></div></div>}</section>
    {related.length > 0 && <section className="wrap collection-related"><div className="section-heading"><div><p className="eyebrow">Keep exploring</p><h2>Other collections</h2></div></div><div className="collection-related-grid">{related.map(item => <Link href={`/market/${item.slug}`} className="collection-related-card" key={item.slug}><span className="collection-related-media"><CategoryImage category={item}/></span><span className="collection-related-title">{item.title}<span aria-hidden="true">↗</span></span></Link>)}</div></section>}
  </main>;
}
