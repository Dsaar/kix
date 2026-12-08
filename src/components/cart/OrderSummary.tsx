// The cart's order summary card (plan 11). Every amount is the kit's cart estimate (never summed
// here). Shipping and, unless the estimate has tax rows, tax resolve at Wix's hosted checkout.
import { useId, useState } from 'react';
import type { Cart } from '../../wix/storefront/types';
import { Button } from '../ui/react/Button';
import { Icon } from '../ui/react/Icon';
import { shown } from './CartLineRow';

interface Props {
	cart: Cart;
	checkingOut: boolean;
	/** Disabled while another cart call runs, or a line can't be bought. */
	disabled: boolean;
	onCheckout: () => void;
}

export function OrderSummary({ cart, checkingOut, disabled, onCheckout }: Props) {
	const [tip, setTip] = useState(false);
	const tipId = useId();
	const items = `${cart.itemCount} ${cart.itemCount === 1 ? 'item' : 'items'}`;
	const taxKnown = cart.taxes.length > 0 || cart.pricesIncludeTax;
	return (
		<section className="cart-card cart-summary" aria-labelledby="cart-summary-title">
			<h2 className="cart-card-title" id="cart-summary-title">
				Order Summary
			</h2>
			<dl className="cart-rows">
				<div className="cart-row">
					<dt>Subtotal ({items})</dt>
					<dd>{shown(cart.subtotal)}</dd>
				</div>
				<div className="cart-row">
					<dt className="cart-row-help">
						Shipping
						<button
							type="button"
							className="cart-help"
							aria-label="About shipping"
							aria-describedby={tip ? tipId : undefined}
							aria-expanded={tip}
							onClick={() => setTip((t) => !t)}
							onBlur={() => setTip(false)}
						>
							<Icon name="circle-question-mark" size={20} />
						</button>
						{tip && (
							<span className="cart-tip" role="tooltip" id={tipId}>
								Shipping is calculated at checkout from your address.
							</span>
						)}
					</dt>
					<dd className="cart-row-soft">Calculated at checkout</dd>
				</div>
				{cart.discounts.map((d) => (
					<div className="cart-row" key={`d-${d.name}`}>
						<dt>{d.name || 'Discount'}</dt>
						<dd className="cart-row-saving">− {shown(d.amount)}</dd>
					</div>
				))}
				{cart.fees.map((f) => (
					<div className="cart-row" key={`f-${f.name}`}>
						<dt>{f.name}</dt>
						<dd>{shown(f.amount)}</dd>
					</div>
				))}
				{taxKnown ? (
					cart.taxes.map((t) => (
						<div className="cart-row" key={`t-${t.name}`}>
							<dt>{t.name || 'Tax'}</dt>
							<dd>{shown(t.amount)}</dd>
						</div>
					))
				) : (
					<div className="cart-row">
						<dt>Tax</dt>
						<dd className="cart-row-soft">Calculated at checkout</dd>
					</div>
				)}
			</dl>
			<hr className="divider" />
			<div className="cart-total">
				<span className="cart-total-label">Total</span>
				<span className="cart-total-value">{shown(cart.total || cart.subtotal)}</span>
			</div>
			{/* Item discounts (a store-wide coupon) are already inside the lines and the subtotal: savings, not a row to subtract. */}
			{cart.itemDiscounts.map((d) => (
				<p className="cart-savings" key={`s-${d.name}`}>
					You saved {shown(d.amount)}
					{d.name ? ` (${d.name})` : ''}
				</p>
			))}
			{cart.pricesIncludeTax && <p className="cart-note">Prices include tax.</p>}
			<Button block caps loading={checkingOut} disabled={disabled || checkingOut} onClick={onCheckout} className="cart-checkout">
				{checkingOut ? 'Starting checkout…' : 'Checkout'}
			</Button>
		</section>
	);
}
