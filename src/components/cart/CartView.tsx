// /cart's island (plan 11): the visitor's cart from the kit's cart store (useCart), the order summary
// and the promo code, and checkout through our redirect session (checkout.ts → Wix's hosted checkout,
// back to /thank-you or /cart). Totals are the kit's cart estimate; nothing is summed here.
// States: loading (before the first cart read), empty, lines, operation errors.
import { useEffect, useRef, useState } from 'react';
import { useCart } from '../../hooks/storefront/useCart';
import { designCodeOf } from '../../lib/design-code';
import { track } from '../../scripts/analytics';
import type { CartLine } from '../../wix/storefront/types';
import { Alert } from '../ui/react/Alert';
import { Button } from '../ui/react/Button';
import { Icon } from '../ui/react/Icon';
import { CartLineRow } from './CartLineRow';
import { OrderSummary } from './OrderSummary';
import { PromoCode } from './PromoCode';

interface Props {
	/** Product id → our slug (server). */
	slugs: Record<string, string>;
	showPolicyPerks: boolean;
}

/** Buyer copy for Wix error codes the kit's table doesn't map (seen live: INVALID_COUPON_CODE). */
const CODES: Record<string, string> = {
	INVALID_COUPON_CODE: "That code doesn't exist. Check it and try again.",
	ERROR_COUPON_DOES_NOT_EXIST: "That code doesn't exist. Check it and try again.",
	ERROR_COUPON_EXPIRED: 'That code has expired.',
	ERROR_COUPON_NOT_APPLICABLE: "That code doesn't apply to this bag.",
	ERROR_COUPON_USAGE_EXCEEDED: 'That code has been used up.',
};
const NETWORK = "We couldn't update your bag. Check your connection and try again.";

/**
 * The kit passes some failures through raw: transport errors ("System error occurred: {}") and Wix
 * error bodies as JSON text. Map those to plain copy; the kit's own refusal copy stays.
 */
function plain(message: string | null, fallback = "We couldn't update your bag. Try again."): string | null {
	if (!message) return null;
	const text = message.trim();
	if (text.startsWith('{')) {
		try {
			const code = JSON.parse(text)?.details?.applicationError?.code;
			return (typeof code === 'string' && CODES[code]) || fallback;
		} catch {
			return fallback;
		}
	}
	if (/system error|failed to fetch|networkerror|load failed|network request failed|\{\}/i.test(text)) return NETWORK;
	return text;
}

export default function CartView({ slugs, showPolicyPerks }: Props) {
	const c = useCart();
	const cart = c.cart;
	const [checkingOut, setCheckingOut] = useState(false);
	const [checkoutError, setCheckoutError] = useState<string | null>(null);
	const [opError, setOpError] = useState<string | null>(null);
	/** Bumped on each failed call: remounts the steppers from the confirmed quantities. */
	const [failures, setFailures] = useState(0);
	const viewed = useRef(false);

	useEffect(() => {
		if (!cart || viewed.current) return;
		viewed.current = true;
		track('cart_viewed', { item_count: cart.itemCount, line_count: cart.lines.length });
	}, [cart]);

	async function run(op: () => Promise<void>, fallback?: string): Promise<string | null> {
		setOpError(null);
		setCheckoutError(null);
		try {
			await op();
			return null;
		} catch (e) {
			setFailures((n) => n + 1);
			return plain(e instanceof Error ? e.message : String(e), fallback) ?? fallback ?? "We couldn't update your bag. Try again.";
		}
	}

	async function changeQuantity(line: CartLine, quantity: number) {
		if (quantity === line.quantity) return;
		const problem = await run(() => c.updateQuantity(line.lineItemId, quantity));
		if (problem) setOpError(problem);
		else track('cart_quantity_changed', { product_id: line.productId, from: line.quantity, to: quantity });
	}

	async function remove(line: CartLine) {
		const problem = await run(() => c.removeLine(line.lineItemId));
		if (problem) setOpError(problem);
		else track('cart_line_removed', { product_id: line.productId, custom_design: designCodeOf(line.customTexts) !== null });
	}

	async function applyCoupon(code: string): Promise<string | null> {
		const problem = await run(() => c.applyCoupon(code), "That code didn't work. Check it and try again.");
		track('coupon_applied', { success: problem === null });
		return problem;
	}

	async function removeCoupon() {
		const problem = await run(() => c.removeCoupon());
		if (problem) setOpError(problem);
	}

	async function checkout() {
		if (!cart || checkingOut) return;
		setCheckoutError(null);
		setOpError(null);
		setCheckingOut(true);
		try {
			const { kixCheckoutUrl } = await import('../../wix/storefront/checkout');
			const url = await kixCheckoutUrl();
			track('checkout_started', { item_count: cart.itemCount, line_count: cart.lines.length });
			window.location.href = url;
		} catch (e) {
			const reason = (e as { reason?: 'empty' | 'unavailable' | 'error' }).reason ?? 'error';
			track('checkout_failed', { reason });
			const message = plain(e instanceof Error ? e.message : String(e), "Checkout couldn't start. Try again.");
			setCheckoutError(message === NETWORK ? "Checkout couldn't start. Check your connection and try again." : message);
			setCheckingOut(false);
		}
	}

	const count = cart?.itemCount ?? 0;
	const heading = (
		<div className="cart-head">
			<div>
				<h1 className="cart-title">Your Cart</h1>
				{cart && count > 0 && (
					<p className="cart-count">
						{count} {count === 1 ? 'item' : 'items'}
					</p>
				)}
			</div>
			<a href="/shop" className="cart-continue">
				Continue shopping
				<Icon name="arrow-right" size={20} />
			</a>
		</div>
	);

	// Loading: the store reads the cart after hydration (SSR renders this state).
	if (!cart) {
		return (
			<div className="cart-view" aria-busy="true">
				{heading}
				<div className="cart-grid">
					<ul className="cart-lines" aria-label="Loading your bag">
						{[0, 1, 2].map((i) => (
							<li className="cart-line" key={i}>
								<div className="cart-line-photo skeleton" />
								<div className="cart-line-info">
									<div className="skeleton cart-skeleton-name" />
									<div className="skeleton cart-skeleton-text" />
									<div className="skeleton cart-skeleton-text" />
								</div>
							</li>
						))}
					</ul>
					<div className="cart-side">
						<div className="cart-card cart-summary">
							<p className="cart-card-title">Order Summary</p>
							<div className="skeleton cart-skeleton-text" />
							<div className="skeleton cart-skeleton-text" />
							<Button block caps disabled className="cart-checkout">
								Checkout
							</Button>
						</div>
					</div>
				</div>
			</div>
		);
	}

	// Our own copy of each failed call's message (the store's `error` holds the raw one).
	const error = opError ?? checkoutError;

	if (cart.lines.length === 0) {
		return (
			<div className="cart-view">
				{heading}
				{error && <Alert variant="error" message={error} className="cart-alert" />}
				<div className="cart-empty">
					<p className="cart-empty-title">Your bag is empty.</p>
					<p className="empty-text">Find your next pair.</p>
					<a className="btn btn-primary btn-caps" href="/shop">
						<span>Shop sneakers</span>
					</a>
				</div>
			</div>
		);
	}

	const blocked = cart.lines.some((l) => l.status !== 'IN_STOCK');
	return (
		<div className="cart-view">
			{heading}
			{error && <Alert variant="error" message={error} className="cart-alert" />}
			<div className="cart-grid">
				<ul className={['cart-lines', c.busy && 'busy'].filter(Boolean).join(' ')} aria-label="Items in your bag" aria-busy={c.busy || undefined}>
					{cart.lines.map((line, i) => (
						<CartLineRow
							key={line.lineItemId}
							line={line}
							index={i}
							slug={slugs[line.productId]}
							busy={c.busy || checkingOut}
							resetKey={failures}
							onQuantity={changeQuantity}
							onRemove={remove}
						/>
					))}
				</ul>
				<div className="cart-side">
					<OrderSummary cart={cart} checkingOut={checkingOut} disabled={c.busy || blocked} onCheckout={checkout} />
					<PromoCode cart={cart} busy={c.busy || checkingOut} showPolicyPerks={showPolicyPerks} onApply={applyCoupon} onRemove={removeCoupon} />
				</div>
			</div>
		</div>
	);
}
