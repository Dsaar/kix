// Mock storefront data, shaped exactly like the kit's DTOs so wiring a page to Wix is a swap.
// Kix's own made-up products: never real brands' names (AGENTS.md › Brand). Prices are mock only;
// real prices live in Wix. Image URLs are filled from ./image-credits.ts.

import { stockImage } from './image-credits';
import type { ProductOption, ProductSummary } from './types';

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
