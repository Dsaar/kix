// The explore page (plan 07): sidebar (sports with counts, price and color filters), heading with
// the live count, search, and the product grid. Every query, the paging and the URL sync run in the
// kit's shop store through useShop; this file only renders its state and calls its actions.
// The design's sidebar replaces the kit's FilterPanel (AGENTS.md: kit UI only where it matches).

import { useEffect, useId, useMemo, useRef, useState } from 'react';
import { useShop } from '../../hooks/storefront/useShop';
import { trackProductClick } from '../../scripts/product-tracking';
import type { ExploreContext } from '../../server/explore-data';
import type { Category, FacetChoice, FacetData, ProductSummary } from '../../wix/storefront/types';
import type { SideNavItem } from '../ui/react/SideNav';
import { Alert } from '../ui/react/Alert';
import { Button } from '../ui/react/Button';
import { Icon } from '../ui/react/Icon';
import { ProductCard, type Tile } from '../ui/react/ProductCard';
import { RangeSlider } from '../ui/react/RangeSlider';
import { SearchField } from '../ui/react/SearchField';
import { SideNav } from '../ui/react/SideNav';
import { SwatchFilter } from '../ui/react/SwatchFilter';
import { cleanAddress } from './explore-url';
import { useExploreTracking } from './useExploreTracking';

interface Props {
	context: ExploreContext;
	initialProducts: ProductSummary[];
	initialCategories: Category[];
	initialCategoryId: string | null;
	initialTotal: number | null;
	initialFacets: FacetData;
	filtersActive: boolean;
	sports: SideNavItem[];
	failed: boolean;
}

const TILES: Tile[] = ['sand', 'sky', 'blush', 'mint', 'peach', 'lavender', 'lilac', 'clay'];
const SKELETONS = 6;

// Swatches in the design run light to dark: light neutrals, then colors by hue, then dark neutrals.
function hsl(hex: string | null): { h: number; s: number; l: number } {
	const m = /^#?([0-9a-f]{6})$/i.exec(hex ?? '');
	if (!m) return { h: 0, s: 0, l: 0.5 };
	const n = parseInt(m[1], 16);
	const [r, g, b] = [(n >> 16) & 255, (n >> 8) & 255, n & 255].map((v) => v / 255);
	const max = Math.max(r, g, b), min = Math.min(r, g, b), l = (max + min) / 2, d = max - min;
	if (d === 0) return { h: 0, s: 0, l };
	const s = d / (1 - Math.abs(2 * l - 1));
	const h = max === r ? ((g - b) / d + 6) % 6 : max === g ? (b - r) / d + 2 : (r - g) / d + 4;
	return { h: h * 60, s, l };
}
function swatchOrder(choices: FacetChoice[]): FacetChoice[] {
	const rank = (c: FacetChoice) => {
		const { h, s, l } = hsl(c.colorCode);
		if (s < 0.15) return l > 0.75 ? [0, -l] : [2, -l];
		return [1, h];
	};
	return [...choices].sort((a, b) => {
		const [ga, va] = rank(a), [gb, vb] = rank(b);
		return ga - gb || va - vb;
	});
}

function headingText(count: number | null, label: string): string {
	const noun = count === 1 ? 'sneaker' : 'sneakers';
	return [count === null ? null : String(count), label || null, noun].filter(Boolean).join(' ');
}

export default function ExploreView(props: Props) {
	const { context, initialProducts, initialCategories, initialCategoryId, initialTotal, initialFacets, filtersActive, sports, failed } = props;
	// Hooks first, branches after. The address is cleaned during the first client render, before
	// the store's start() (an effect) reads it.
	useState(cleanAddress);
	const shop = useShop({ initialProducts, initialCategories, initialCategoryId });
	const [mounted, setMounted] = useState(false);
	// The products on screen when the shopper last acted (undefined: no action yet). The kit's store
	// marks a selection current before its response arrives (`loading` is only true before start()),
	// but every response assigns a new products array, so a change is in flight until that array is
	// replaced or an error arrives.
	const [actedOn, setActedOn] = useState<ProductSummary[] | null | undefined>(undefined);
	const [filtersOpen, setFiltersOpen] = useState(filtersActive);
	const panelId = useId();
	useEffect(() => setMounted(true), []);

	// Until the store has its own facets (after hydration), show the server's and keep them disabled:
	// the store ignores a pick of a facet it hasn't loaded.
	const storeHasFacets = shop.facets.length > 0;
	const facets = storeHasFacets ? shop.facets : initialFacets.facets;
	const priceRange = shop.priceRange ?? initialFacets.priceRange;
	const colorFacet = facets.find((f) => f.isColor);
	const swatches = useMemo(() => swatchOrder(colorFacet?.choices ?? []), [colorFacet]);
	const colorNames = (ids: string[]) => ids.map((id) => colorFacet?.choices.find((c) => c.id === id)?.name).filter((n): n is string => !!n);

	// The heading's count: the store's once its query for the current selection settles; while
	// searching, the loaded page (the kit's count ignores search text); the last known one meanwhile.
	const inFlight = actedOn !== undefined && shop.products === actedOn && !shop.error;
	// The store has replaced the server's seed with its own first response.
	const revalidated = shop.products !== initialProducts || !!shop.error;
	// A shared link that picks a color family: the store's first query runs before its facets load,
	// so it can't expand the family to its colorways and briefly finds nothing. Keep the server's
	// (expanded) results until the store has its facets and has queried again.
	// Once the facets arrive the store re-queries (the key gains the colorways), so wait for the
	// products to change after that; a pick with no linked colorways needs no wait.
	const productsAtFacets = useRef<ProductSummary[] | null | undefined>(undefined);
	if (storeHasFacets && productsAtFacets.current === undefined) productsAtFacets.current = shop.products;
	const linkedPicked = shop.selectedChoiceIds.some((id) => facets.some((f) => f.choices.some((c) => c.id === id && c.childIds.length > 0)));
	const facetsPending =
		mounted && actedOn === undefined && linkedPicked && !shop.error && (!storeHasFacets || shop.products === productsAtFacets.current);
	const settled = mounted && revalidated && !inFlight && !facetsPending && !shop.error && shop.products !== null;
	const searching = !!shop.filters.search?.trim();
	const lastCount = useRef<number | null>(initialTotal);
	if (settled) lastCount.current = searching ? (shop.hasMore ? null : shop.products!.length) : shop.total;
	const count = lastCount.current;

	const tracking = useExploreTracking(shop, context, settled, count, colorNames);

	// ---- actions (each notes its analytics event, then calls the store) ----
	const act = (fn: () => void) => {
		setActedOn(shop.products);
		fn();
	};
	const minPrice = shop.filters.minPrice === undefined || shop.filters.minPrice === '' ? undefined : Number(shop.filters.minPrice);
	const maxPrice = shop.filters.maxPrice === undefined || shop.filters.maxPrice === '' ? undefined : Number(shop.filters.maxPrice);
	const clamp = (n: number) => (priceRange ? Math.min(Math.max(n, priceRange.min), priceRange.max) : n);
	const priceValue: [number, number] = priceRange ? [clamp(minPrice ?? priceRange.min), clamp(maxPrice ?? priceRange.max)] : [0, 0];
	const onPrice = ([lo, hi]: [number, number]) => {
		if (!priceRange) return;
		const next = { minPrice: lo > priceRange.min ? lo : undefined, maxPrice: hi < priceRange.max ? hi : undefined };
		if (next.minPrice === minPrice && next.maxPrice === maxPrice) return;
		tracking.noteFilter('price');
		act(() => shop.setFilters({ ...shop.filters, ...next }));
	};
	const onColor = (choiceId: string) => {
		tracking.noteFilter('color');
		act(() => shop.toggleChoice(choiceId));
	};
	const onSearch = (text: string) => {
		if (text === (shop.filters.search ?? '').trim()) return;
		tracking.noteFilter('search');
		act(() => shop.setFilters({ ...shop.filters, search: text || undefined }));
	};
	const onClear = () => {
		tracking.noteFilter('clear');
		act(() => shop.clearFilters());
	};
	const onMore = () => {
		tracking.notePage();
		void shop.loadMore();
	};

	// ---- states ----
	const products = facetsPending ? initialProducts : (shop.products ?? []);
	// Before hydration the server's view is final; after it, the store's flags decide.
	const anyFilters = mounted ? shop.hasActiveFilters : filtersActive;
	const showError = mounted ? !!shop.error : failed;
	// The store's first revalidation keeps the server's view; only the shopper's own changes, or a
	// failed server read, wait on screen.
	const waiting = mounted && !shop.error && (inFlight || (failed && !revalidated));
	const showSkeleton = waiting && products.length === 0;
	const showEmpty = !showError && !showSkeleton && products.length === 0;
	const dimmed = inFlight && products.length > 0;
	const status = showError ? '' : waiting ? 'Loading sneakers' : `${count ?? products.length} ${count === 1 ? 'sneaker' : 'sneakers'}`;
	const current = context.categorySlug ? `/category/${context.categorySlug}` : '/shop';

	return (
		<main className="explore">
			<div className="explore-head">
				<h1 className="listing-title">{headingText(count, context.headingLabel)}</h1>
				<SearchField className="explore-search" label="Search sneakers" value={shop.filters.search ?? ''} onSearch={onSearch} />
			</div>

			<aside className="explore-side" aria-label="Categories and filters">
				<h2 className="side-title">
					<a href="/shop" aria-current={current === '/shop' ? 'page' : undefined}>
						Sneakers
					</a>
				</h2>
				{sports.length > 0 && <SideNav className="explore-sports" label="Sneaker categories" items={sports} current={current} />}

				{(priceRange || swatches.length > 1) && (
					<section className="explore-filters" aria-label="Filters">
						<h2 className="side-title explore-filter-title">Filter</h2>
						<button
							type="button"
							className="disclosure-toggle explore-filter-toggle"
							aria-expanded={filtersOpen}
							aria-controls={panelId}
							onClick={() => setFiltersOpen((open) => !open)}
						>
							<span className="side-title">Filter</span>
							<Icon name={filtersOpen ? 'chevron-up' : 'chevron-down'} size={20} />
						</button>
						<div id={panelId} className="explore-filter-panel" data-open={filtersOpen ? '' : undefined}>
							{priceRange && (
								<div className="explore-filter-group">
									<h3 className="filter-label">Price</h3>
									<RangeSlider label="Price" min={priceRange.min} max={priceRange.max} value={priceValue} prefix="$" onCommit={onPrice} disabled={!storeHasFacets} />
								</div>
							)}
							{swatches.length > 1 && (
								<div className="explore-filter-group">
									<h3 className="filter-label">Color</h3>
									<SwatchFilter label="Color" choices={swatches} selected={shop.selectedChoiceIds} onToggle={onColor} disabled={!storeHasFacets} />
								</div>
							)}
							{anyFilters && (
								<Button variant="outline" size="sm" className="explore-clear" onClick={onClear}>
									Clear filters
								</Button>
							)}
						</div>
					</section>
				)}
			</aside>

			<div className="explore-results">
				<p className="sr-only" role="status">
					{mounted ? status : ''}
				</p>
				{showError && (
					<div className="explore-message">
						<Alert variant="error" message="We couldn't load the sneakers right now." />
						<Button variant="secondary" size="sm" icon="refresh-ccw" onClick={() => act(() => shop.retry())}>
							Try again
						</Button>
					</div>
				)}
				{showEmpty &&
					(anyFilters ? (
						<div className="explore-message">
							<p className="empty-text">No sneakers match these filters.</p>
							<Button variant="secondary" size="sm" onClick={onClear}>
								Clear filters
							</Button>
						</div>
					) : (
						<div className="explore-message">
							<p className="empty-text">No sneakers here yet.</p>
						</div>
					))}
				{showSkeleton && (
					<ul className="explore-grid" aria-hidden="true">
						{Array.from({ length: SKELETONS }, (_, i) => (
							<li key={i} className="explore-skeleton">
								<div className="skeleton explore-skeleton-photo" />
								<div className="skeleton explore-skeleton-line" />
							</li>
						))}
					</ul>
				)}
				{!showError && products.length > 0 && (
					<ul className={['explore-grid', dimmed && 'busy'].filter(Boolean).join(' ')} aria-busy={dimmed || undefined} onClick={(e) => trackProductClick(e.nativeEvent)}>
						{products.map((product, i) => (
							<li key={product.id}>
								<ProductCard product={product} size="lg" tile={TILES[i % TILES.length]} list={context.list} position={i + 1} className="explore-card" />
							</li>
						))}
					</ul>
				)}
				{shop.hasMore && !showError && (
					<div className="explore-more">
						<Button variant="secondary" onClick={onMore} disabled={shop.loadingMore}>
							{shop.loadingMore ? 'Loading…' : 'Load more'}
						</Button>
					</div>
				)}
			</div>
		</main>
	);
}
