// Mock storefront data, shaped exactly like the kit's DTOs so wiring a page to Wix is a swap.
// Kix's own made-up products: never real brands' names (AGENTS.md › Brand). Prices are mock only;
// real prices live in Wix. Image URLs are filled from ./image-credits.ts.

import { stockImage } from './image-credits';
import type { Perk, Slide } from './content-types';
import type { Category, ProductOption, ProductSummary } from '../wix/storefront/types';

function product(fields: Pick<ProductSummary, 'id' | 'slug' | 'name' | 'price'> & Partial<ProductSummary>): ProductSummary {
	return {
		maxPrice: fields.price,
		fromPrice: false,
		compareAtPrice: null,
		discountNames: [],
		pricePerUnit: null,
		ribbon: null,
		ribbons: [],
		minPriceVariantId: null,
		availability: 'IN_STOCK',
		preorder: false,
		hasSubscriptions: false,
		imageUrl: '',
		hoverImageUrl: '',
		optionsSummary: '',
		swatches: [],
		quickAddable: false,
		...fields,
	};
}

export const products: ProductSummary[] = [
	product({
		id: 'mock-court-1-retro',
		slug: 'kix-court-1-retro',
		name: 'Kix Court 1 Retro',
		price: '$229',
		imageUrl: stockImage('card-court'),
	}),
	product({
		id: 'mock-glide-high',
		slug: 'kix-glide-high',
		name: 'Kix Glide High',
		price: '$89',
		imageUrl: stockImage('card-glide'),
	}),
	product({
		id: 'mock-halfpipe-mid',
		slug: 'kix-halfpipe-mid',
		name: 'Kix Halfpipe Mid',
		price: '$229',
		ribbon: 'New',
		ribbons: ['New'],
		imageUrl: stockImage('card-halfpipe'),
	}),
	product({
		id: 'mock-velo-premium',
		slug: 'kix-velo-premium',
		name: 'Kix Velo Premium',
		price: '$309',
		maxPrice: '$309',
		compareAtPrice: '$369',
		imageUrl: stockImage('card-velo'),
	}),
	product({ id: 'mock-strata-high', slug: 'kix-strata-high', name: 'Kix Strata High', price: '$279', imageUrl: stockImage('card-strata') }),
	product({ id: 'mock-torque-high', slug: 'kix-torque-high', name: 'Kix Torque High', price: '$349', imageUrl: stockImage('card-torque') }),
	product({ id: 'mock-kickflip-mid', slug: 'kix-kickflip-mid', name: 'Kix Kickflip Mid', price: '$229', imageUrl: stockImage('card-kickflip') }),
	product({ id: 'mock-aero-premium', slug: 'kix-aero-premium', name: 'Kix Aero Premium', price: '$309', imageUrl: stockImage('card-aero') }),
	product({ id: 'mock-drift-premium', slug: 'kix-drift-premium', name: 'Kix Drift Premium', price: '$95', imageUrl: stockImage('card-drift') }),
];

const bySlug = (slug: string) => products.find((p) => p.slug === slug)!;

// Home rows. Once wired: New Arrivals = searchCatalog sort "newest" (limit 3);
// Popular = fetchProductsByCategory(<the merchant-curated "popular" category>, limit 4).
export const newArrivals: ProductSummary[] = ['kix-court-1-retro', 'kix-glide-high', 'kix-strata-high'].map(bySlug);
export const popularProducts: ProductSummary[] = ['kix-torque-high', 'kix-kickflip-mid', 'kix-aero-premium', 'kix-drift-premium'].map(bySlug);

function category(index: number, name: string, image: Parameters<typeof stockImage>[0]): Category {
	const slug = name.toLowerCase();
	return {
		id: `mock-cat-${slug}`,
		slug,
		name,
		description: '',
		imageUrl: stockImage(image),
		parentId: null,
		index,
		productCount: null,
		breadcrumbs: [],
	};
}

/** Once wired: fetchCategories() (it never throws: treat [] as a failure). */
export const categories: Category[] = [
	category(0, 'Lifestyle', 'cat-lifestyle'),
	category(1, 'Running', 'cat-running'),
	category(2, 'Basketball', 'cat-basketball'),
	category(3, 'Skate', 'cat-skate'),
	category(4, 'Training', 'cat-training'),
];

/** Home hero slides (future CMS content). */
export const heroSlides: Slide[] = [
	{
		id: 'hero-strata',
		eyebrow: 'New release',
		title: 'Kix Strata High',
		subtitle: 'Strap in. Stand out.',
		ctaLabel: 'Shop Now',
		href: '/products/kix-strata-high',
		imageUrl: stockImage('hero-2'),
		imageAlt: 'Kix Strata High in red with an ankle strap',
	},
	{
		id: 'hero-court',
		eyebrow: 'New release',
		title: 'Kix Court 1 Retro',
		subtitle: 'Timeless style. Reimagined for today.',
		ctaLabel: 'Shop Now',
		href: '/products/kix-court-1-retro',
		imageUrl: stockImage('hero-1'),
		imageAlt: 'Kix Court 1 Retro high-top in red and cream',
	},
	{
		id: 'hero-customize',
		eyebrow: 'Make it yours',
		title: 'Design your pair',
		subtitle: 'Spin it. Recolor every part. Wear what you made.',
		ctaLabel: 'Customize',
		href: '/customize',
		imageUrl: stockImage('hero-3'),
		imageAlt: 'A Kix sneaker ready to customize',
	},
	{
		id: 'hero-glide',
		eyebrow: 'Just in',
		title: 'Kix Glide High',
		subtitle: 'Light on its feet. Built to move.',
		ctaLabel: 'Shop Now',
		href: '/products/kix-glide-high',
		imageUrl: stockImage('hero-4'),
		imageAlt: 'Kix Glide High in green with a gum sole',
	},
];

/** Feature banner slides (future CMS content). */
export const featureSlides: Slide[] = [
	{
		id: 'feature-next',
		eyebrow: 'Limited collection',
		title: 'Built for what’s next',
		subtitle: 'Icons, reimagined.',
		ctaLabel: 'Explore',
		href: '/shop',
		imageUrl: stockImage('banner-1'),
		imageAlt: 'Black and white high-top sneaker',
	},
	{
		id: 'feature-court',
		eyebrow: 'Court classics',
		title: 'High tops, higher game',
		subtitle: 'Made for the hardwood. Worn everywhere.',
		ctaLabel: 'Explore',
		href: '/category/basketball',
		imageUrl: stockImage('banner-2'),
		imageAlt: 'Basketball high-top sneaker',
	},
	{
		id: 'feature-skate',
		eyebrow: 'Skate',
		title: 'Grip. Flip. Repeat.',
		subtitle: 'Built to take the hits.',
		ctaLabel: 'Explore',
		href: '/category/skate',
		imageUrl: stockImage('banner-3'),
		imageAlt: 'Skate shoe',
	},
	{
		id: 'feature-run',
		eyebrow: 'Run club',
		title: 'Miles start here',
		subtitle: 'Light, quick, ready to go.',
		ctaLabel: 'Explore',
		href: '/category/running',
		imageUrl: stockImage('banner-4'),
		imageAlt: 'Running shoe',
	},
];

/**
 * Member perks from the home design. NOT confirmed store policies: the section stays hidden
 * until the owner confirms them and sets them up in Wix (AGENTS.md: never invent delivery promises).
 */
export const memberPerksConfirmed = false;
export const memberPerks: Perk[] = [
	{ id: 'shipping', icon: 'truck', title: 'Free Shipping', text: 'On orders over $100' },
	{ id: 'returns', icon: 'refresh-ccw', title: 'Easy Returns', text: '30-day return policy' },
	{ id: 'access', icon: 'lock', title: 'Exclusive Access', text: 'Early drops & member-only releases' },
];

/** Gallery views of one shoe, in the design's order. */
export const galleryViews: { key: string; label: string; imageUrl: string }[] = [
	{ key: 'side', label: 'Side', imageUrl: stockImage('view-side') },
	{ key: 'front', label: 'Front', imageUrl: stockImage('view-front') },
	{ key: 'back', label: 'Back', imageUrl: stockImage('view-back') },
	{ key: 'top', label: 'Top', imageUrl: stockImage('view-top') },
	{ key: 'bottom', label: 'Bottom', imageUrl: stockImage('view-bottom') },
	{ key: '3d', label: '3D View', imageUrl: stockImage('view-3d') },
];

/** Shoe color data (CMS preset-like), not UI styling. */
export const colorOption: ProductOption = {
	id: 'mock-color',
	key: 'Color',
	name: 'Color',
	isColor: true,
	choices: [
		{ choiceId: 'white', key: 'White', name: 'White', colorCode: '#FFFFFF', inStock: true, imageUrl: null },
		{ choiceId: 'black', key: 'Black', name: 'Black', colorCode: '#111111', inStock: true, imageUrl: null },
		{ choiceId: 'red', key: 'Red', name: 'Red', colorCode: '#D90000', inStock: true, imageUrl: null },
		{ choiceId: 'navy', key: 'Navy', name: 'Navy', colorCode: '#1E2F5C', inStock: true, imageUrl: null },
		{ choiceId: 'olive', key: 'Olive', name: 'Olive', colorCode: '#3F5222', inStock: true, imageUrl: null },
	],
};

export const sizeOption: ProductOption = {
	id: 'mock-size',
	key: 'Size',
	name: 'Size',
	isColor: false,
	choices: ['7', '7.5', '8', '8.5', '9', '9.5', '10', '10.5', '11', '12'].map((size) => ({
		choiceId: size,
		key: size,
		name: size,
		colorCode: null,
		inStock: true,
		imageUrl: null,
	})),
};
