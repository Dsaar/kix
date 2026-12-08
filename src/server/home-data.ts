// Server-only data for the home page (src/pages/index.astro). Two waves of Wix reads:
//   1. categories (Stores, 2 sub-requests) + slides (CMS `Slides`, 1), in parallel;
//   2. the New Arrivals and Popular categories' products (2 each: search + count), in parallel.
// 7 sub-requests in all, well under the 20-per-request limit. Category ids come from wave 1.
// A failed read hides only its own section; failures are logged without personal data.

import type { Slide } from '../data/content-types';
import { queryItems } from '../wix/cms/items';
import type { CmsItem } from '../wix/cms/types';
import { fetchCategories, fetchProductsByCategory } from '../wix/storefront/catalog';
import type { Category, ProductSummary } from '../wix/storefront/types';

/** Catalog slugs (plan 05): the parent of the five sport tiles, and the two curated rows. */
const SPORTS_SLUG = 'sports';
const NEW_ARRIVALS_SLUG = 'new-arrivals';
const POPULAR_SLUG = 'popular';
const NEW_ARRIVALS_LIMIT = 3;
const POPULAR_LIMIT = 4;

export interface HomeData {
	heroSlides: Slide[];
	featureSlides: Slide[];
	/** Sports' children, by the owner's order (`index`). */
	sportCategories: Category[];
	newArrivals: ProductSummary[];
	popular: ProductSummary[];
	/** Every store read failed: show the error alert instead of the shop sections. */
	storeFailed: boolean;
}

function logFailure(what: string, error: unknown) {
	// Wix error messages carry request ids and codes, never shopper data.
	console.error(`[home] ${what} failed:`, error instanceof Error ? error.message : String(error));
}

const text = (value: unknown) => (typeof value === 'string' ? value.trim() : '');

/** One CMS row → the carousel's Slide; null when it lacks what a slide can't render without. */
function toSlide(item: CmsItem): Slide | null {
	const placement = item.placement === 'hero' || item.placement === 'feature' ? item.placement : null;
	const slide: Slide | null = placement && {
		id: item._id,
		placement,
		eyebrow: text(item.eyebrow),
		title: text(item.title),
		subtitle: text(item.subtitle),
		ctaLabel: text(item.ctaLabel),
		href: text(item.href),
		imageUrl: text(item.image),
		imageAlt: text(item.imageAlt),
	};
	return slide && slide.title && slide.ctaLabel && slide.href ? slide : null;
}

async function readSlides(): Promise<Slide[]> {
	try {
		const page = await queryItems('Slides', { sort: [{ field: 'order', direction: 'asc' }], limit: 50 });
		return page.items.map(toSlide).filter((slide): slide is Slide => slide !== null);
	} catch (error) {
		logFailure('Slides query', error);
		return [];
	}
}

async function readCategoryProducts(category: Category | undefined, limit: number, label: string): Promise<ProductSummary[] | null> {
	if (!category) return null;
	try {
		return await fetchProductsByCategory(category.id, { limit });
	} catch (error) {
		logFailure(`${label} products`, error);
		return null;
	}
}

export async function loadHomeData(): Promise<HomeData> {
	const [categories, slides] = await Promise.all([fetchCategories(), readSlides()]);
	// fetchCategories never throws: an empty list is its failure.
	if (categories.length === 0) logFailure('categories', 'empty result');

	const bySlug = (slug: string) => categories.find((c) => c.slug === slug);
	const sports = bySlug(SPORTS_SLUG);
	const sportCategories = sports
		? categories.filter((c) => c.parentId === sports.id).sort((a, b) => a.index - b.index)
		: [];

	const [newArrivals, popular] = await Promise.all([
		readCategoryProducts(bySlug(NEW_ARRIVALS_SLUG), NEW_ARRIVALS_LIMIT, 'New Arrivals'),
		readCategoryProducts(bySlug(POPULAR_SLUG), POPULAR_LIMIT, 'Popular'),
	]);

	return {
		heroSlides: slides.filter((s) => s.placement === 'hero'),
		featureSlides: slides.filter((s) => s.placement === 'feature'),
		sportCategories,
		newArrivals: newArrivals ?? [],
		popular: popular ?? [],
		storeFailed: sportCategories.length === 0 && newArrivals === null && popular === null,
	};
}
