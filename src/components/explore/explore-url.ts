// The explore page's address, read the way the kit's shop store reads it (src/wix/storefront/
// shop-store.ts: sort, min, max, stock, q, choice=<kind>:<facetId>:<choiceId>), which the kit
// doesn't export. Shared by the server (the first page arrives filtered) and the island (malformed
// values are cleaned out of the address before the store reads it, so a hand-edited link can't
// put the store in an error that "Try again" repeats). If a kit update changes the keys, the store
// still corrects the view after load.

import { CATALOG_SORTS, priceBound, type CatalogSort } from '../../wix/storefront/catalog-core';

export interface UrlChoice {
	kind: 'option' | 'modifier';
	facetId: string;
	choiceId: string;
}

export interface UrlSelection {
	sort: CatalogSort;
	minPrice?: number;
	maxPrice?: number;
	inStockOnly: boolean;
	search: string;
	choices: UrlChoice[];
}

const MAX_SEARCH = 100; // the kit's limit

function decodeChoice(token: string): UrlChoice | null {
	const parts = token.split(':');
	if (parts.length === 3 && (parts[0] === 'option' || parts[0] === 'modifier') && parts[2]) return { kind: parts[0], facetId: parts[1], choiceId: parts[2] };
	if (parts.length === 1 && parts[0]) return { kind: 'option', facetId: '', choiceId: parts[0] };
	return null;
}

const safeBound = (value: string | null, name: string): number | undefined => {
	try {
		return priceBound(value ?? undefined, name);
	} catch {
		return undefined; // a malformed bound is dropped, not an error
	}
};

export function readUrlSelection(params: URLSearchParams): UrlSelection {
	const sort = params.get('sort');
	let minPrice = safeBound(params.get('min'), 'minPrice');
	let maxPrice = safeBound(params.get('max'), 'maxPrice');
	if (minPrice !== undefined && maxPrice !== undefined && minPrice > maxPrice) minPrice = maxPrice = undefined;
	return {
		sort: sort && sort in CATALOG_SORTS ? (sort as CatalogSort) : 'featured',
		minPrice,
		maxPrice,
		inStockOnly: params.get('stock') === '1',
		search: (params.get('q') ?? '').trim().slice(0, MAX_SEARCH),
		choices: params.getAll('choice').map(decodeChoice).filter((c): c is UrlChoice => c !== null),
	};
}

/** Browser only: drop price bounds and search text the store would reject, keeping every other key. */
export function cleanAddress(): void {
	if (typeof window === 'undefined') return;
	const params = new URLSearchParams(window.location.search);
	const { minPrice, maxPrice, search } = readUrlSelection(params);
	let changed = false;
	if (params.has('min') && minPrice === undefined) (params.delete('min'), (changed = true));
	if (params.has('max') && maxPrice === undefined) (params.delete('max'), (changed = true));
	if (params.has('q') && params.get('q') !== search) {
		if (search) params.set('q', search);
		else params.delete('q');
		changed = true;
	}
	if (!changed) return;
	const qs = params.toString();
	window.history.replaceState(window.history.state, '', `${window.location.pathname}${qs ? `?${qs}` : ''}${window.location.hash}`);
}
