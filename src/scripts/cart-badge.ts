// Header bag count (plan 11). Imports the kit's cart store when the browser is idle, so pages don't
// load @wix/ecom up front; the store's first subscriber triggers its one cart read. Islands that
// import the same store (product page, cart page) share this module instance, so an add or a
// quantity change updates the badge without a reload. Hidden at 0.

type Idle = (cb: () => void) => void;
const whenIdle: Idle = (cb) => {
	const ric = (window as unknown as { requestIdleCallback?: (cb: () => void, opts?: { timeout: number }) => void }).requestIdleCallback;
	if (ric) ric(cb, { timeout: 2000 });
	else setTimeout(cb, 200);
};

function render(count: number) {
	for (const bag of document.querySelectorAll<HTMLElement>('[data-cart-bag]')) {
		const badge = bag.querySelector<HTMLElement>('[data-cart-count]');
		const link = bag.querySelector<HTMLElement>('a, button');
		if (badge) {
			badge.textContent = count > 99 ? '99+' : String(count);
			badge.hidden = count < 1;
		}
		link?.setAttribute('aria-label', count > 0 ? `Bag, ${count} ${count === 1 ? 'item' : 'items'}` : 'Bag');
	}
}

let started = false;

export function initCartBadge(): void {
	if (started || !document.querySelector('[data-cart-bag]')) return;
	started = true;
	whenIdle(async () => {
		try {
			const { subscribeCart, getCartState } = await import('../wix/storefront/cart-store');
			let last = -1;
			const update = () => {
				const count = getCartState().cart?.itemCount ?? 0;
				if (count !== last) render((last = count));
			};
			subscribeCart(update);
			update();
		} catch {
			/* the badge is a nicety: the bag link still works */
		}
	});
}
