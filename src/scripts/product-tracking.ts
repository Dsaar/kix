// product_clicked from any product grid or row: ProductCard (Astro or React) with `list` carries
// data-product-* attributes; a delegated click listener passes its event here. Tracking never
// blocks navigation.

import { track, type ProductList } from './analytics';

const PRODUCT_LISTS: readonly ProductList[] = ['new_arrivals', 'popular', 'category', 'shop', 'recommended', 'cart_recommendations'];

/** Sends product_clicked when the click landed on a link inside a tracked product card. Returns whether it did. */
export function trackProductClick(event: Event): boolean {
	const link = (event.target as Element | null)?.closest?.('a');
	const card = link?.closest<HTMLElement>('[data-product-id]');
	if (!link || !card) return false;
	const { productId, productSlug, productName, productList, productPosition, productOnSale } = card.dataset;
	const list = PRODUCT_LISTS.find((l) => l === productList);
	if (!productId || !productSlug || !productName || !list) return false;
	track('product_clicked', {
		product_id: productId,
		product_slug: productSlug,
		product_name: productName,
		list,
		position: Number(productPosition),
		target: link.dataset.productTarget === 'bag_button' ? 'bag_button' : 'card',
		on_sale: productOnSale === 'true',
	});
	return true;
}
