// Product page events (plan 08): product_viewed once per page load, product_added_to_cart after Wix
// accepts an add. Catalog data only: no personal data, nothing the shopper typed. Tracking never
// blocks the page (track() swallows its own failures).
import { useEffect, useRef } from 'react';
import { track, type ProductEventBase } from '../../scripts/analytics';
import type { ProductPageView } from '../../server/product-data';
import type { ProductDetail, ProductVariant } from '../../wix/storefront/types';

interface AddedState {
	variant: ProductVariant | null;
	quantity: number;
}

function base(product: ProductDetail, view: ProductPageView, variant: ProductVariant | null): ProductEventBase {
	const prices = product.variants.map((v) => v.priceAmount).filter((n) => Number.isFinite(n));
	return {
		product_id: product.id,
		product_slug: product.slug,
		product_name: product.name,
		category_slug: view.sport?.slug ?? null,
		price: variant ? variant.priceAmount : prices.length ? Math.min(...prices) : null,
		on_sale: variant ? variant.compareAtPrice !== null : product.compareAtPrice !== null || product.variants.some((v) => v.compareAtPrice !== null),
	};
}

export function useProductTracking(product: ProductDetail, view: ProductPageView) {
	const viewed = useRef(false);
	useEffect(() => {
		if (viewed.current) return;
		viewed.current = true;
		track('product_viewed', base(product, view, null));
		// Once per page load: the island mounts once.
		// eslint-disable-next-line react-hooks/exhaustive-deps
	}, []);

	return {
		/** Call after add() resolves, with the state the shopper added from and whether 3D was shown. */
		added({ variant, quantity }: AddedState, viewed3d: boolean, customDesign: boolean) {
			if (!variant) return;
			const colorName = product.options.find((o) => o.isColor)?.name;
			const sizeName = product.options.find((o) => !o.isColor)?.name;
			track('product_added_to_cart', {
				...base(product, view, variant),
				variant_id: variant.variantId,
				color: (colorName && variant.choices[colorName]) || null,
				size: (sizeName && variant.choices[sizeName]) || null,
				quantity,
				viewed_3d: viewed3d,
				custom_design: customDesign,
			});
		},
	};
}
