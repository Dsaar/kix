// Server-only data for the explore pages (/category/[slug], /shop). The first page of products is
// read with the filters in the URL (parsed by ../components/explore/explore-url.ts, as the kit's
// shop store reads it), so a shared filtered link arrives already filtered; the store then adopts
// the same URL on hydration and re-queries.
//
// Sub-requests: categories (2) and the category's facets (2: price bounds and colors for the first
// paint, and to expand a color family in the URL), in parallel; then the product page (2: search +
// count). The sidebar's "All" count is one more unfiltered search + count (2), in the first wave,
// skipped on an unfiltered /shop (its own total is that count). The category page adds its own
// lookup (1) and SEO config (1). At most 10, well under the 20-per-request limit. Failures are logged without
// shopper data and render the island's error state.

import type { SideNavItem } from '../components/ui/react/SideNav';
import { readUrlSelection, type UrlChoice } from '../components/explore/explore-url';
import { fetchCategories, fetchFacetData, searchCatalog, type FacetSelection } from '../wix/storefront/catalog';
import { expandFacetChoiceIds } from '../wix/storefront/catalog-core';
import type { Category, FacetData, ProductSummary } from '../wix/storefront/types';

/** The parent of the sidebar's categories (catalog slugs, plan 05). */
const SPORTS_SLUG = 'sports';
const PAGE_SIZE = 24;
/** Heading labels where the category name doesn't read as an adjective ("4 Men's sneakers"). */
const HEADING_LABELS: Record<string, string> = { men: "Men's", women: "Women's", kids: "Kids'" };

export interface ExploreContext {
	list: 'category' | 'shop';
	categorySlug: string | null;
	/** "Lifestyle", "Men's"; empty on /shop. */
	headingLabel: string;
}

export interface ExploreData {
	context: ExploreContext;
	initialProducts: ProductSummary[];
	initialCategories: Category[];
	initialCategoryId: string | null;
	/** Count for the heading before the store's own query settles; null when unknown. */
	initialTotal: number | null;
	/** Facets and price bounds for the first paint; the store loads its own after hydration. */
	initialFacets: FacetData;
	/** The URL carries filters (a shared link): the empty state says "no match", not "nothing here". */
	filtersActive: boolean;
	sports: SideNavItem[];
	/** The first page couldn't be read: the island shows its error state until the store's query succeeds. */
	failed: boolean;
}

function logFailure(what: string, error: unknown) {
	// Wix error messages carry request ids and codes, never shopper data.
	console.error(`[explore] ${what} failed:`, error instanceof Error ? error.message : String(error));
}

/** Picks grouped per facet with their linked children (color families → colorways), as shop-store does. */
function facetSelections(choices: UrlChoice[], { facets }: FacetData): FacetSelection[] {
	const groups = new Map<string, FacetSelection>();
	for (const c of choices) {
		const facet = facets.find((f) => f.id === c.facetId) ?? facets.find((f) => f.choices.some((x) => x.id === c.choiceId));
		const key = `${c.kind}:${facet?.id ?? c.facetId}`;
		const group = groups.get(key) ?? { id: facet?.id ?? c.facetId, kind: c.kind, choiceIds: [] };
		for (const id of expandFacetChoiceIds(facet, [c.choiceId])) if (!group.choiceIds.includes(id)) group.choiceIds.push(id);
		groups.set(key, group);
	}
	return [...groups.values()];
}

export async function loadExploreData(category: Category | null, url: URL): Promise<ExploreData> {
	const selection = readUrlSelection(url.searchParams);
	const categoryId = category?.id ?? null;

	const filtersActive =
		selection.minPrice !== undefined || selection.maxPrice !== undefined || selection.inStockOnly || !!selection.search || selection.choices.length > 0;
	// The sidebar's "All": every visible product. An unfiltered /shop reads it from its own query below.
	const allCount = !category && !filtersActive ? null : searchCatalog({ limit: 1 }).then((r) => r.total).catch((error) => {
		logFailure('all-products count', error);
		return null;
	});
	// Neither read throws: an empty result is their failure.
	const [categories, facetData] = await Promise.all([fetchCategories(), fetchFacetData({ categoryId })]);
	if (categories.length === 0) logFailure('categories', 'empty result');
	if (facetData.facets.length === 0) logFailure('facets', 'empty result');
	const selections = facetSelections(selection.choices, facetData);

	let products: ProductSummary[] = [];
	let total: number | null = null;
	let failed = false;
	try {
		const res = await searchCatalog({
			limit: PAGE_SIZE,
			categoryId,
			sort: selection.sort,
			minPrice: selection.minPrice,
			maxPrice: selection.maxPrice,
			inStockOnly: selection.inStockOnly,
			search: selection.search,
			facetSelections: selections,
		});
		products = res.products;
		// The kit's count ignores search text (Count Products takes filters only): while searching,
		// the loaded page is the count when it is the whole result.
		total = selection.search ? (res.hasMore ? null : res.products.length) : res.total;
	} catch (error) {
		logFailure('products', error);
		failed = true;
	}

	const sportsParent = categories.find((c) => c.slug === SPORTS_SLUG);
	const sports: SideNavItem[] = [
		{ label: 'All', href: '/shop', count: allCount === null ? (failed ? null : total) : await allCount },
		...(sportsParent
			? categories
					.filter((c) => c.parentId === sportsParent.id)
					.sort((a, b) => a.index - b.index || a.name.localeCompare(b.name))
					.map((c) => ({ label: c.name, href: `/category/${c.slug}`, count: c.productCount }))
			: []),
	];

	return {
		context: {
			list: category ? 'category' : 'shop',
			categorySlug: category?.slug ?? null,
			headingLabel: category ? (HEADING_LABELS[category.slug] ?? category.name) : '',
		},
		initialProducts: products,
		initialCategories: categories,
		initialCategoryId: categoryId,
		initialTotal: total,
		initialFacets: facetData,
		filtersActive,
		sports,
		failed,
	};
}
