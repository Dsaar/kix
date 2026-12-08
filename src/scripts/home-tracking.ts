// Home page click tracking: one delegated listener on <main>. Product cards (ProductCard with
// `list`, sent by product-tracking.ts) and carousel slides (PromoCarousel) carry data-product-* /
// data-promotion-* attributes; this reads them when a link inside is clicked. Tracking never blocks navigation.

import { track } from './analytics';
import { trackProductClick } from './product-tracking';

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
	if (trackProductClick(event)) return;
	const link = (event.target as Element | null)?.closest?.('a');
	if (!link) return;
	const slide = link.closest<HTMLElement>('[data-promotion-id]');
	if (slide) trackPromotion(slide, link);
}

document.querySelector('main')?.addEventListener('click', onClick);
