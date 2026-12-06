// Home page click tracking: one delegated listener on <main>. Product cards (ProductCard with
// `list`) and carousel slides (PromoCarousel) carry data-product-* / data-promotion-* attributes;
// this reads them when a link inside is clicked. Tracking never blocks navigation.

import { track, type ProductList } from './analytics';

const PRODUCT_LISTS: readonly ProductList[] = ['new_arrivals', 'popular'];

function trackProduct(card: HTMLElement, link: HTMLAnchorElement) {
	const { productId, productSlug, productName, productList, productPosition, productOnSale } = card.dataset;
	const list = PRODUCT_LISTS.find((l) => l === productList);
	if (!productId || !productSlug || !productName || !list) return;
	track('product_clicked', {
		product_id: productId,
		product_slug: productSlug,
		product_name: productName,
		list,
		position: Number(productPosition),
		target: link.dataset.productTarget === 'bag_button' ? 'bag_button' : 'card',
		on_sale: productOnSale === 'true',
	});
}

function trackPromotion(slide: HTMLElement, link: HTMLAnchorElement) {
	const { promotionId, promotionName, promotionPlacement, promotionPosition } = slide.dataset;
	if (!promotionId || !promotionName) return;
	if (promotionPlacement !== 'hero' && promotionPlacement !== 'feature') return;
	track('promotion_clicked', {
		promotion_id: promotionId,
		promotion_name: promotionName,
		placement: promotionPlacement,
		position: Number(promotionPosition),
		href: link.getAttribute('href') ?? '',
	});
}

function onClick(event: MouseEvent) {
	const link = (event.target as Element | null)?.closest?.('a');
	if (!link) return;
	const card = link.closest<HTMLElement>('[data-product-id]');
	if (card) return trackProduct(card, link);
	const slide = link.closest<HTMLElement>('[data-promotion-id]');
	if (slide) trackPromotion(slide, link);
}

document.querySelector('main')?.addEventListener('click', onClick);
