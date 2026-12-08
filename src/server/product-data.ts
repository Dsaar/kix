// Server-only data for the product page (/products/[slug]): the product itself, what the page derives
// from it (gender label, sport, description split, info-section text) and the recommendations.
//
// Sub-requests: the product (1), the categories (2) and the 3D model row (1, plan 09), in parallel with
// the page's SEO config (1); then the sport and gender searches (2 each: search + count), in parallel,
// and a whole-shop search (2) only when those two hold fewer than 4 other products. At most 11, well
// under the 20-per-request limit. Failures are logged without shopper data; the page renders without recommendations.

import { fetchCategories, fetchProductBySlug, searchCatalog } from '../wix/storefront/catalog';
import type { Category, ProductDetail, ProductSummary } from '../wix/storefront/types';
import { loadProductModel, type ProductModel } from './product-model';

/** The parent of the sport categories (catalog slugs, plan 05). */
const SPORTS_SLUG = 'sports';
/** Gender categories → the label above the name. */
const GENDER_LABELS: Record<string, string> = { men: "Men's Shoe", women: "Women's Shoe", kids: "Kids' Shoe" };
const RECOMMENDATIONS = 4;

/** What the page shows beyond the kit's ProductDetail: all derived from Wix data on the server. */
export interface ProductPageView {
	/** "Men's Shoe"; null when the product is in no gender category. */
	genderLabel: string | null;
	/** `/category/men` for the header's current item; undefined when none. */
	genderHref?: string;
	/** The product's sport category (Lifestyle, Running…); null when none. */
	sport: { slug: string; name: string } | null;
	/** The description's first paragraph (HTML): the short text in the buy column. */
	summaryHtml: string;
	/** The rest of the description (HTML) for About This Product; "" when there is only one paragraph. */
	aboutHtml: string;
	/** The "Features" info section, one entry per paragraph, as text. */
	features: string[];
	/** The "Materials" and "Care" info sections as text; "" when missing. */
	material: string;
	care: string;
}

export interface ProductPageData {
	product: ProductDetail;
	view: ProductPageView;
	recommendations: ProductSummary[];
	/** The product's 3D model; null when it has none (the 3D controls render disabled). */
	model: ProductModel | null;
}

function logFailure(what: string, error: unknown) {
	// Wix error messages carry request ids and codes, never shopper data.
	console.error(`[product] ${what} failed:`, error instanceof Error ? error.message : String(error));
}

/** Paragraph elements of an HTML string, in order; the whole string when it has none. */
export function paragraphs(html: string): string[] {
	const found = html.match(/<p\b[^>]*>[\s\S]*?<\/p>/gi);
	if (found?.length) return found.filter((p) => textOf(p) !== '');
	return textOf(html) ? [html] : [];
}

const ENTITIES: Record<string, string> = { amp: '&', lt: '<', gt: '>', quot: '"', '#39': "'", apos: "'", nbsp: ' ' };

/** Plain text of an HTML fragment (rendered by React as text, so escaped again on output). */
export function textOf(html: string): string {
	return html
		.replace(/<br\s*\/?>/gi, ' ')
		.replace(/<[^>]*>/g, '')
		.replace(/&(amp|lt|gt|quot|#39|apos|nbsp);/g, (_, e: string) => ENTITIES[e])
		.replace(/\s+/g, ' ')
		.trim();
}

function section(product: ProductDetail, title: string): string {
	return product.infoSections.find((s) => s.title.trim().toLowerCase() === title)?.html ?? '';
}

export function buildView(product: ProductDetail, categories: Category[]): ProductPageView {
	const own = categories.filter((c) => product.categoryIds.includes(c.id));
	const sportsId = categories.find((c) => c.slug === SPORTS_SLUG)?.id;
	const sport = own.filter((c) => sportsId && c.parentId === sportsId).sort((a, b) => a.index - b.index)[0];
	const gender = own.find((c) => c.slug in GENDER_LABELS);
	const [summary = '', ...rest] = paragraphs(product.descriptionHtml);
	return {
		genderLabel: gender ? GENDER_LABELS[gender.slug] : null,
		genderHref: gender ? `/category/${gender.slug}` : undefined,
		sport: sport ? { slug: sport.slug, name: sport.name } : null,
		summaryHtml: summary,
		aboutHtml: rest.join(''),
		features: paragraphs(section(product, 'features')).map(textOf).filter(Boolean),
		material: textOf(section(product, 'materials')),
		care: textOf(section(product, 'care')),
	};
}

async function search(what: string, categoryId: string | null, limit: number): Promise<ProductSummary[]> {
	try {
		return (await searchCatalog({ categoryId, limit })).products;
	} catch (error) {
		logFailure(`${what} recommendations`, error);
		return [];
	}
}

/** Up to 4 other products: the same sport first, then the same gender, then the whole shop. */
async function loadRecommendations(product: ProductDetail, categories: Category[], view: ProductPageView): Promise<ProductSummary[]> {
	const bySlug = (slug?: string) => categories.find((c) => c.slug === slug)?.id ?? null;
	const sportId = bySlug(view.sport?.slug);
	const genderId = bySlug(view.genderHref?.replace('/category/', ''));
	const picked: ProductSummary[] = [];
	const add = (list: ProductSummary[]) => {
		for (const p of list) {
			if (picked.length >= RECOMMENDATIONS) return;
			if (p.id !== product.id && !picked.some((x) => x.id === p.id)) picked.push(p);
		}
	};
	const [sportList, genderList] = await Promise.all([
		sportId ? search('sport', sportId, RECOMMENDATIONS + 1) : Promise.resolve([]),
		genderId ? search('gender', genderId, RECOMMENDATIONS * 2) : Promise.resolve([]),
	]);
	add(sportList);
	add(genderList);
	if (picked.length < RECOMMENDATIONS) add(await search('shop', null, RECOMMENDATIONS * 2));
	return picked;
}

/** null when the slug matches no product (the kit's read also returns null on a failed read). */
export async function loadProductPage(slug: string): Promise<ProductPageData | null> {
	const [product, categories, found] = await Promise.all([fetchProductBySlug(slug), fetchCategories(), loadProductModel(slug)]);
	if (!product) return null;
	// Read by slug to stay in wave 1; a row for another product (a renamed slug) doesn't count.
	const model = found?.productId === product.id ? found : null;
	if (found && !model) logFailure('3D model match', `row ${found.productId} is not product ${product.id}`);
	// fetchCategories never throws: an empty result is its failure.
	if (categories.length === 0) logFailure('categories', 'empty result');
	const view = buildView(product, categories);
	const recommendations = await loadRecommendations(product, categories, view);
	return { product, view, recommendations, model };
}
