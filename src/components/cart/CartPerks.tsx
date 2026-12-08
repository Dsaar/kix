// The cart's perks list (plan 11). Secure Checkout is true of Wix's hosted checkout. Free shipping and
// returns are store policies: they show only once the owner confirms them (`memberPerksConfirmed`,
// the flag that also hides home's perks) and sets them up in Wix.
import type { IconName } from '../ui/icon-config';
import { Icon } from '../ui/react/Icon';

interface Perk {
	icon: IconName;
	title: string;
	text: string;
	policy: boolean;
}

const PERKS: Perk[] = [
	{ icon: 'truck', title: 'Free Shipping', text: 'On all orders over $50', policy: true },
	{ icon: 'box', title: 'Easy Returns', text: '30-day hassle free returns', policy: true },
	{ icon: 'shield-check', title: 'Secure Checkout', text: 'Your payment details go through an encrypted checkout.', policy: false },
];

export function CartPerks({ showPolicyPerks }: { showPolicyPerks: boolean }) {
	const perks = PERKS.filter((p) => showPolicyPerks || !p.policy);
	return (
		<ul className="cart-perks">
			{perks.map((perk) => (
				<li className="cart-perk" key={perk.title}>
					<Icon name={perk.icon} size={28} className="cart-perk-icon" />
					<div>
						<p className="cart-perk-title">{perk.title}</p>
						<p className="cart-perk-text">{perk.text}</p>
					</div>
				</li>
			))}
		</ul>
	);
}
