// Product 3D viewer events (plan 09) and its error reports. Catalog data only: no personal data,
// nothing the shopper typed. "Once per open" flags reset on each open. Tracking never blocks the page
// (track() and reportError() swallow their own failures).
import { useMemo, useRef } from 'react';
import { reportError, track, type Product3dBase, type Viewer3dFailure } from '../../scripts/analytics';
import type { ProductPageView } from '../../server/product-data';
import type { ProductDetail } from '../../wix/storefront/types';

interface OpenState {
	startedAt: number;
	loaded: boolean;
	interacted: boolean;
}

export function useProduct3dTracking(product: ProductDetail, view: ProductPageView) {
	const open = useRef<OpenState | null>(null);
	/** The 3D shoe rendered at least once on this page load. */
	const shown = useRef(false);

	return useMemo(() => {
		const base: Product3dBase = {
			product_id: product.id,
			product_slug: product.slug,
			product_name: product.name,
			category_slug: view.sport?.slug ?? null,
		};
		return {
			opened(source: 'button' | 'thumbnail' | 'design_link', color: string | null) {
				open.current = { startedAt: performance.now(), loaded: false, interacted: false };
				track('product_3d_opened', { ...base, source, color });
			},
			loaded(color: string | null) {
				const state = open.current;
				if (!state || state.loaded) return;
				state.loaded = true;
				shown.current = true;
				track('product_3d_loaded', { ...base, color, load_ms: Math.round(performance.now() - state.startedAt) });
			},
			interacted(interaction: 'drag' | 'zoom' | 'arrow') {
				const state = open.current;
				if (!state || state.interacted) return;
				state.interacted = true;
				track('product_3d_interacted', { ...base, interaction });
			},
			colorChanged(color: string | null) {
				if (open.current) track('product_3d_color_changed', { ...base, color });
			},
			closed(via: 'button' | 'thumbnail') {
				const state = open.current;
				if (!state) return;
				open.current = null;
				track('product_3d_closed', { ...base, via, seconds_open: Math.round((performance.now() - state.startedAt) / 1000) });
			},
			/** The view fell back to the photos. A disabled WebGL is the browser's setting, not a bug: no exception. */
			failed(reason: Viewer3dFailure, color: string | null, error?: unknown) {
				open.current = null;
				track('product_3d_failed', { ...base, reason, color });
				if (reason !== 'webgl_unavailable') reportError(error ?? new Error(`3D view ${reason}`), { feature: 'product_3d', reason, product_slug: product.slug, color });
			},
			/** For product_added_to_cart's viewed_3d. */
			wasShown: () => shown.current,
		};
		// One product per island.
		// eslint-disable-next-line react-hooks/exhaustive-deps
	}, []);
}
