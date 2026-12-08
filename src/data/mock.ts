// Mock storefront data, shaped exactly like the kit's DTOs so wiring a page to Wix is a swap.
// Kix's own made-up products: never real brands' names (AGENTS.md › Brand). Prices are mock only;
// real prices live in Wix. Image URLs are filled from ./image-credits.ts.

import { stockImage } from './image-credits';
import type { Perk } from './content-types';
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

/** Sample categories for the design-system sheet. The home page reads Wix (src/server/home-data.ts). */
export const categories: Category[] = [
	category(0, 'Lifestyle', 'cat-lifestyle'),
	category(1, 'Running', 'cat-running'),
	category(2, 'Basketball', 'cat-basketball'),
	category(3, 'Skate', 'cat-skate'),
	category(4, 'Training', 'cat-training'),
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

/** The product page's vertical rail: one photo per colorway, then the disabled 3D view (plan 08). */
export const galleryRail: { key: string; label: string; imageUrl?: string; icon?: 'box'; disabled?: boolean; note?: string }[] = [
	{ key: 'side', label: 'Side', imageUrl: stockImage('view-side') },
	{ key: 'front', label: 'Front', imageUrl: stockImage('view-front') },
	{ key: '3d', label: '3D View', icon: 'box', disabled: true, note: "3D view isn't available yet" },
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

/** Explore primitives on the design-system sheet and twins page (plan 07): sample sidebar links and color families. */
export const sideNavSample: { label: string; href: string; count: number }[] = [
	{ label: 'All', href: '#all', count: 12 },
	{ label: 'Lifestyle', href: '#lifestyle', count: 4 },
	{ label: 'Running', href: '#running', count: 2 },
	{ label: 'Basketball', href: '#basketball', count: 2 },
	{ label: 'Skate', href: '#skate', count: 2 },
	{ label: 'Training', href: '#training', count: 2 },
];
export const colorFamilySample: { id: string; name: string; colorCode: string; count: number }[] = [
	{ id: 'white', name: 'White', colorCode: '#F4F4F2', count: 1 },
	{ id: 'beige', name: 'Beige', colorCode: '#E6DAC3', count: 2 },
	{ id: 'orange', name: 'Orange', colorCode: '#F08A3E', count: 1 },
	{ id: 'green', name: 'Green', colorCode: '#4F8A5B', count: 2 },
	{ id: 'blue', name: 'Blue', colorCode: '#2F6FC0', count: 3 },
	{ id: 'purple', name: 'Purple', colorCode: '#7E57C2', count: 3 },
	{ id: 'brown', name: 'Brown', colorCode: '#7A5236', count: 2 },
	{ id: 'black', name: 'Black', colorCode: '#151515', count: 3 },
	{ id: 'gray', name: 'Gray', colorCode: '#9A9EA4', count: 2 },
	{ id: 'pink', name: 'Pink', colorCode: '#F2A7BC', count: 2 },
];

/** Design-system samples for the shoe customizer's primitives (plan 10). Shoe colors, not UI tokens. */
export const partChipsSample = [
	{ value: 'upper', label: 'Upper', dot: '#B3202A' },
	{ value: 'sole', label: 'Midsole and outsole', dot: '#F4F4F2' },
	{ value: 'laces', label: 'Laces', dot: '#1F1F1F' },
];
export const designPieSample = 'conic-gradient(#B3202A 0% 55%, #F4F4F2 55% 85%, #1F1F1F 85% 100%)';
export const anyColorSample = '#4C8BA0';
