// Promo code card (plan 11): apply or remove the cart's one coupon through the kit's cart store,
// then the perks list. The typed code is never sent to analytics: the form and the applied row carry
// ph-no-capture (autocapture would otherwise record the code in element text and labels).
import { useState, type FormEvent } from 'react';
import type { Cart } from '../../wix/storefront/types';
import { Alert } from '../ui/react/Alert';
import { Button } from '../ui/react/Button';
import { Icon } from '../ui/react/Icon';
import { IconButton } from '../ui/react/IconButton';
import { Input } from '../ui/react/Input';
import { CartPerks } from './CartPerks';

interface Props {
	cart: Cart;
	busy: boolean;
	/** Free shipping and returns: only once the owner confirms those policies (home's flag). */
	showPolicyPerks: boolean;
	/** Resolves to null when applied, else the buyer-facing reason. */
	onApply: (code: string) => Promise<string | null>;
	onRemove: () => void;
}

export function PromoCode({ cart, busy, showPolicyPerks, onApply, onRemove }: Props) {
	const [code, setCode] = useState('');
	const [error, setError] = useState<string | null>(null);
	async function submit(event: FormEvent) {
		event.preventDefault();
		if (!code.trim() || busy) return;
		setError(null);
		const problem = await onApply(code.trim());
		if (problem) setError(problem);
		else setCode('');
	}
	return (
		<section className="cart-card cart-promo" aria-labelledby="cart-promo-title">
			<h2 className="cart-promo-title" id="cart-promo-title">
				Promo Code
			</h2>
			{cart.coupon ? (
				<p className="cart-coupon ph-no-capture" role="status">
					<Icon name="tag" size={20} />
					<span className="cart-coupon-text">{cart.coupon.code} applied!</span>
					<IconButton variant="bare" icon="x" label="Remove promo code" onClick={onRemove} disabled={busy} className="cart-coupon-remove" />
				</p>
			) : (
				<form className="cart-promo-form ph-no-capture" onSubmit={submit} noValidate>
					<Input
						label="Promo code"
						placeholder="Enter promo code"
						value={code}
						onChange={(e) => setCode(e.target.value)}
						autoComplete="off"
						autoCapitalize="characters"
						spellCheck={false}
						maxLength={50}
						invalid={error !== null}
						className="cart-promo-field"
					/>
					<Button type="submit" caps disabled={busy}>
						Apply
					</Button>
				</form>
			)}
			{error && <Alert variant="error" message={error} className="cart-promo-alert" />}
			<hr className="divider" />
			<CartPerks showPolicyPerks={showPolicyPerks} />
		</section>
	);
}
