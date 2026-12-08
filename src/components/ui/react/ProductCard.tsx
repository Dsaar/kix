// React twin of ../ProductCard.astro — same classes, same price rules and data-product-* tracking
// attributes; keep them in step. No rating prop: there is no StarRating twin (no review data yet).
import type { ProductList } from '../../../scripts/analytics';
import type { ProductSummary } from '../../../wix/storefront/types';
import { Badge } from './Badge';
import { Icon } from './Icon';
import { Photo } from './Photo';

export type Tile = 'sand' | 'mint' | 'peach' | 'blush' | 'sky' | 'lavender' | 'lilac' | 'clay';

interface Props {
	product: ProductSummary;
	tile?: Tile;
	size?: 'sm' | 'md' | 'lg';
	href?: string;
	list?: ProductList;
	position?: number;
	className?: string;
}

const amount = (price: unknown) => (typeof price === 'string' ? Number(price.replace(/[^0-9.]/g, '')) : NaN);
const shown = (price: string | null) => price?.replace(/\.00(?!\d)/, '') ?? '';

export function ProductCard({ product, tile = 'sand', size = 'sm', href = `/products/${product.slug}`, list, position, className }: Props) {
	const hasPrice = typeof product.price === 'string' && product.price.trim() !== '';
	const onSale = hasPrice && typeof product.compareAtPrice === 'string' && product.compareAtPrice.trim() !== '';
	const ratio = onSale ? amount(product.price) / amount(product.compareAtPrice) : NaN;
	const discount = Number.isFinite(ratio) ? Math.round((1 - ratio) * 100) : 0;
	const badge = onSale && discount > 0 ? `${discount}% off` : product.ribbon;
	const tracking = list
		? {
				'data-product-id': product.id,
				'data-product-slug': product.slug,
				'data-product-name': product.name,
				'data-product-list': list,
				'data-product-position': position,
				'data-product-on-sale': String(onSale),
			}
		: {};
	const addIcon = { sm: 14, md: 18, lg: 20 }[size];
	const photo = { sm: [360, 288], md: [640, 640], lg: [840, 747] }[size];

	return (
		<article className={['product-card', `product-card-${size}`, className].filter(Boolean).join(' ')} {...tracking}>
			<div className={['product-card-media', `tile-${tile}`].join(' ')}>
				<Photo src={product.imageUrl} alt={product.name} width={photo[0]} height={photo[1]} />
				{badge && (
					<Badge tone="card" className="product-card-badge">
						{badge}
					</Badge>
				)}
				<a className="product-card-add" href={href} aria-label={`Choose a size for ${product.name}`} data-product-target="bag_button">
					<Icon name="shopping-bag" size={addIcon} />
				</a>
			</div>
			<div className="product-card-body">
				<h3 className="product-card-name">
					<a className="product-card-link" href={href}>
						{product.name}
					</a>
				</h3>
				{hasPrice && (
					<p className="product-card-price">
						{onSale ? (
							<>
								<span className="product-card-price-sale">{shown(product.price)}</span>
								<s className="product-card-price-compare">
									<span className="sr-only">Was </span>
									{shown(product.compareAtPrice)}
								</s>
							</>
						) : (
							<span>{shown(product.price)}</span>
						)}
					</p>
				)}
			</div>
		</article>
	);
}
