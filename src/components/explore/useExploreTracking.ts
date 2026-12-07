// Explore analytics (plan 07). The island calls note*() right before a shopper's action; the event
// is sent once the store has settled on that action's results, with the result count. A newer
// action before that replaces the pending one, so only what the shopper ended up seeing is sent.
// No typed text: search is reported as has_search only (AGENTS.md).

import { useEffect, useRef } from 'react';
import type { UseShop } from '../../hooks/storefront/useShop';
import { track, type EventMap } from '../../scripts/analytics';
import type { ExploreContext } from '../../server/explore-data';

type FilterKind = EventMap['product_list_filtered']['filter'];

const num = (value: number | string | undefined): number | null => {
	if (value === undefined || value === '') return null;
	const n = Number(value);
	return Number.isFinite(n) ? n : null;
};

/**
 * `settled`: the store's results for the current selection are on screen (the island derives it:
 * the kit's `loading` flag is false while a query is in flight).
 */
export function useExploreTracking(shop: UseShop, context: ExploreContext, settled: boolean, count: number | null, colorNames: (ids: string[]) => string[]) {
	const viewed = useRef(false);
	const pendingFilter = useRef<FilterKind | null>(null);
	const pendingPage = useRef(false);
	const base = { list: context.list, category_slug: context.categorySlug };

	useEffect(() => {
		if (!settled) {
			if (shop.error) pendingFilter.current = null; // a failed query reports nothing
			return;
		}
		if (!viewed.current) {
			viewed.current = true;
			track('product_list_viewed', { ...base, results_count: count, filters_active: shop.hasActiveFilters });
			// A change made before the first results arrived is reported below, on the same results.
		}
		if (pendingFilter.current) {
			const filter = pendingFilter.current;
			pendingFilter.current = null;
			track('product_list_filtered', {
				...base,
				filter,
				results_count: count,
				price_min: num(shop.filters.minPrice),
				price_max: num(shop.filters.maxPrice),
				colors: colorNames(shop.selectedChoiceIds),
				has_search: !!shop.filters.search?.trim(),
			});
		}
	});

	useEffect(() => {
		if (!pendingPage.current || shop.loadingMore) return;
		pendingPage.current = false;
		const shown = shop.products?.length ?? 0;
		if (!shop.error) track('product_list_paged', { ...base, page: Math.ceil(shown / 24), results_shown: shown });
	}, [shop.loadingMore]);

	return {
		noteFilter(filter: FilterKind) {
			pendingFilter.current = filter;
		},
		notePage() {
			pendingPage.current = true;
		},
	};
}
