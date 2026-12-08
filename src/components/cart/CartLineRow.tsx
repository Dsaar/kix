// One cart line (plan 11): pastel photo tile, name, colorway, size, custom design, price with the
// struck compare-at price, the quantity stepper and Remove. Quantities are the cart's confirmed ones.
import { designCodeOf } from '../../lib/design-code';
import type { CartLine } from '../../wix/storefront/types';
import { Alert } from '../ui/react/Alert';
import { Icon } from '../ui/react/Icon';
import { Photo } from '../ui/react/Photo';
import { QuantityStepper } from '../ui/react/QuantityStepper';

/** Wix formats whole prices with cents ("$229.00"); the design shows "$229" (as ProductCard does). */
export const shown = (price: string | null) => price?.replace(/\.00(?!\d)/, '') ?? '';

/** The design's photo tiles, in order, repeated. */
const TILES = ['cream', 'mint', 'lilac', 'sky', 'peach', 'blush'] as const;
/** Without a counted stock level, the stepper stops at 10 (the kit's QuickAdd ceiling). */
const DEFAULT_MAX = 10;

interface Props {
	line: CartLine;
	index: number;
	/** Our product slug, from the server; links are left out when unknown. */
	slug: string | undefined;
	busy: boolean;
	/** Changes after a failed cart call, so the stepper drops its unconfirmed value. */
	resetKey: number;
	onQuantity: (line: CartLine, quantity: number) => void;
	onRemove: (line: CartLine) => void;
}

/** "Color: Silver / Sky" → { color: "Silver / Sky" }; "Size: 5" → { size: "5" }; anything else stays a line. */
function describe(lines: string[]) {
	let color = '';
	let size = '';
	const other: string[] = [];
	for (const text of lines) {
		const [label, ...rest] = text.split(': ');
		const value = rest.join(': ');
		if (value && /^colou?r$/i.test(label)) color = value;
		else if (value && /^size$/i.test(label)) size = value;
		else other.push(text);
	}
	return { color, size, other };
}

export function CartLineRow({ line, index, slug, busy, resetKey, onQuantity, onRemove }: Props) {
	const href = slug ? `/products/${slug}` : undefined;
	const { color, size, other } = describe(line.descriptionLines);
	const design = designCodeOf(line.customTexts);
	const unavailable = line.status !== 'IN_STOCK';
	const max = Math.max(line.quantity, line.availableQuantity ?? DEFAULT_MAX);
	const photo = <Photo src={line.imageUrl} alt={line.productName} width={300} height={300} loading={index < 3 ? 'eager' : 'lazy'} className="cart-line-img" />;
	return (
		<li className="cart-line">
			<div className={`cart-line-photo tile-${TILES[index % TILES.length]}`}>
				{href ? (
					<a href={href} tabIndex={-1} aria-hidden="true">
						{photo}
					</a>
				) : (
					photo
				)}
			</div>
			<div className="cart-line-info">
				{/* Name and details in column 1; the price (and its struck price) beside them, as designed. */}
				<div className="cart-line-text">
					<h2 className="cart-line-name">{href ? <a href={href}>{line.productName}</a> : line.productName}</h2>
					<p className="cart-line-price">
						<span className="cart-line-total">{shown(line.linePrice)}</span>
						{line.compareAtLinePrice && (
							<s className="cart-line-was">
								<span className="sr-only">Was </span>
								{shown(line.compareAtLinePrice)}
							</s>
						)}
					</p>
					{color && <p className="cart-line-color">{color}</p>}
					{size && <p className="cart-line-size">Size: {size}</p>}
					{other.map((text) => (
						<p className="cart-line-size" key={text}>
							{text}
						</p>
					))}
					{design && (
						<div className="cart-line-design">
							<p className="cart-line-design-code">
								Custom design · <span className="cart-line-design-id">{design.code}</span>
							</p>
							{design.parts.length > 0 && (
								<details className="cart-line-design-parts">
									<summary>Show colors</summary>
									<ul>
										{design.parts.map((part) => (
											<li key={part.label}>
												<span className="cart-line-design-dot" style={{ background: part.hex }} aria-hidden="true" />
												{part.label} <span className="text-muted-foreground">{part.hex}</span>
											</li>
										))}
									</ul>
								</details>
							)}
						</div>
					)}
					{line.subscription && <p className="cart-line-size">{line.subscription}</p>}
				</div>
				{unavailable && <Alert variant="error" message="No longer available. Remove it to check out." className="cart-line-alert" />}
				<div className="cart-line-actions">
					<QuantityStepper
						key={`${line.quantity}-${resetKey}`}
						name={`quantity-${line.lineItemId}`}
						label={`Quantity of ${line.productName}`}
						value={line.quantity}
						min={1}
						max={max}
						disabled={busy || unavailable}
						onChange={(quantity) => onQuantity(line, quantity)}
					/>
					<button type="button" className="cart-line-remove" onClick={() => onRemove(line)} disabled={busy} aria-label={`Remove ${line.productName}`}>
						<Icon name="trash" size={20} />
						<span>Remove</span>
					</button>
				</div>
			</div>
		</li>
	);
}
