// Shoe customizer events (plan 10) and its saved-design error reports. Catalog data and counts only:
// never a hex, a design code, a member id or anything typed. Tracking never blocks the page.
import { useMemo, useRef } from 'react';
import type { DesignColors } from '../../lib/design';
import { reportError, track, type DesignFailure, type Product3dBase } from '../../scripts/analytics';
import type { ProductPageView } from '../../server/product-data';
import type { ProductDetail } from '../../wix/storefront/types';

/** Parts that differ from the colorway, and the distinct colors in the design. */
export function designCounts(colors: DesignColors | null, start: DesignColors) {
	if (!colors) return { parts_changed: 0, colors_used: new Set(Object.values(start)).size };
	return {
		parts_changed: Object.entries(colors).filter(([label, hex]) => start[label] !== undefined && start[label] !== hex).length,
		colors_used: new Set(Object.values(colors)).size,
	};
}

export function useCustomizeTracking(product: ProductDetail, view: ProductPageView) {
	const open = useRef<{ startedAt: number; usedPicker: boolean } | null>(null);
	return useMemo(() => {
		const base: Product3dBase = {
			product_id: product.id,
			product_slug: product.slug,
			product_name: product.name,
			category_slug: view.sport?.slug ?? null,
		};
		return {
			opened(color: string | null) {
				open.current = { startedAt: performance.now(), usedPicker: false };
				track('product_customize_opened', { ...base, color });
			},
			usedPicker() {
				if (open.current) open.current.usedPicker = true;
			},
			closed(counts: { parts_changed: number; colors_used: number }) {
				const state = open.current;
				if (!state) return;
				open.current = null;
				track('product_customize_closed', { ...base, ...counts, used_picker: state.usedPicker, seconds_open: Math.round((performance.now() - state.startedAt) / 1000) });
			},
			saved(counts: { parts_changed: number; colors_used: number }) {
				track('product_design_saved', { ...base, ...counts });
			},
			designOpened(source: 'link' | 'panel') {
				track('product_design_opened', { ...base, source });
			},
			deleted() {
				track('product_design_deleted', { product_id: product.id, product_slug: product.slug, from: 'panel' });
			},
			failed(reason: DesignFailure, error: unknown) {
				reportError(error, { feature: 'product_design', reason, product_slug: product.slug });
			},
		};
		// One product per island.
		// eslint-disable-next-line react-hooks/exhaustive-deps
	}, []);
}
