// Server-only data for /cart (plan 11): our product slugs for the visitor's cart lines (Wix returns
// no product URL for a headless site) and "You might also like". The cart itself renders in the
// browser from the kit's cart store; this only reads which products are in it.
//
// Sub-requests, as the visitor (ambient auth, never elevated):
//   1. the current cart (1) and the categories (2), in parallel;
//   2. the cart products' slugs (1) and the first line's product (1), in parallel;
//   3. that product's sport, Popular and, when short, the whole shop (2 each: search + count).
// At most 11, under the 20-per-request limit. Failures are logged without shopper data; the page
// then links lines by id-less fallbacks and hides recommendations.
import { currentCartV2 } from '@wix/ecom';
import { productsV3 } from '@wix/stores';
import { wixModule } from '../wix/sdk';
import { fetchCategories, fetchProductBySlug, searchCatalog } from '../wix/storefront/catalog';
import type { Raw } from '../wix/storefront/catalog-core';
import type { Category, ProductSummary } from '../wix/storefront/types';
import { buildView } from './product-data';

const cartApi = wixModule(currentCartV2);
const productsApi = wixModule(productsV3);

const POPULAR_SLUG = 'popular';
const RECOMMENDATIONS = 4;

export interface CartPageData {
	/** Product id → our slug, for the lines' links. */
	slugs: Record<string, string>;
	recommendations: ProductSummary[];
	/** "View all" target: the first line's sport, else the shop. */
	recommendationsHref: string;
}

function logFailure(what: string, error: unknown) {
	console.error(`[cart] ${what} failed:`, error instanceof Error ? error.message : String(error));
}

async function cartProductIds(): Promise<string[]> {
	try {
		const { cart } = await cartApi.getCurrentCart();
		const ids: unknown[] = ((cart as Raw)?.lineItems ?? []).map((l: Raw) => l.catalogReference?.catalogItemId ?? l.source?.catalogReference?.catalogItemId);
		return [...new Set(ids.filter((id): id is string => typeof id === 'string' && id !== ''))];
	} catch {
		// No cart yet answers 404: an empty bag, not a failure.
		return [];
	}
}

async function slugsFor(ids: string[]): Promise<Record<string, string>> {
	if (!ids.length) return {};
	try {
		const res = await productsApi.queryProducts().in('_id', ids).find();
		return Object.fromEntries(((res.items ?? []) as Raw[]).filter((p) => p._id && p.slug).map((p) => [p._id, p.slug]));
	} catch (error) {
		logFailure('cart product slugs', error);
		return {};
	}
}

async function search(what: string, categoryId: string | null, limit: number): Promise<ProductSummary[]> {
	try {
		return (await searchCatalog({ categoryId, limit })).products;
	} catch (error) {
		logFailure(`${what} recommendations`, error);
		return [];
	}
}

export async function loadCartPage(): Promise<CartPageData> {
	const [ids, categories] = await Promise.all([cartProductIds(), fetchCategories()]);
	if (categories.length === 0) logFailure('categories', 'empty result');
	const slugs = await slugsFor(ids);
	const firstSlug = ids.map((id) => slugs[id]).find(Boolean);
	const first = firstSlug ? await fetchProductBySlug(firstSlug).catch(() => null) : null;
	const sport = first ? buildView(first, categories).sport : null;
	const idOf = (slug?: string | null) => categories.find((c: Category) => c.slug === slug)?.id ?? null;
	const sportId = idOf(sport?.slug);
	const popularId = idOf(POPULAR_SLUG);

	const picked: ProductSummary[] = [];
	const inCart = new Set(ids);
	const add = (list: ProductSummary[]) => {
		for (const p of list) {
			if (picked.length >= RECOMMENDATIONS) return;
			if (!inCart.has(p.id) && !picked.some((x) => x.id === p.id)) picked.push(p);
		}
	};
	const wanted = RECOMMENDATIONS + ids.length;
	const [sportList, popularList] = await Promise.all([
		sportId ? search('sport', sportId, wanted) : Promise.resolve([]),
		popularId ? search('popular', popularId, wanted) : Promise.resolve([]),
	]);
	add(sportList);
	add(popularList);
	if (picked.length < RECOMMENDATIONS) add(await search('shop', null, wanted + RECOMMENDATIONS));
	return { slugs, recommendations: picked, recommendationsHref: sport ? `/category/${sport.slug}` : '/shop' };
}
