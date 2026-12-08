// Stock photo register: every stock image the site shows, with its source and license
// (AGENTS.md › Images). Files live in public/images/stock/ until they move to Wix Media.
// An entry with file: null renders as a marked placeholder.

export interface StockImage {
	/** Path under /public, or null while no suitable photo has been found (placeholder). */
	file: string | null;
	source: string | null;
	photographer: string | null;
	license: string | null;
	/** What the photo shows / what it stands in for. */
	note: string;
}

export const imageCredits = {
	'card-court': { file: null, source: null, photographer: null, license: null, note: 'Card 1: burgundy/white low-top' },
	'card-glide': { file: null, source: null, photographer: null, license: null, note: 'Card 2: green/white high-top' },
	'card-halfpipe': { file: null, source: null, photographer: null, license: null, note: 'Card 3: tan high-top' },
	'card-velo': { file: null, source: null, photographer: null, license: null, note: 'Card 4: navy/blue low-top' },
	'view-side': { file: null, source: null, photographer: null, license: null, note: 'Gallery: side view' },
	'view-front': { file: null, source: null, photographer: null, license: null, note: 'Gallery: front view' },
	'view-back': { file: null, source: null, photographer: null, license: null, note: 'Gallery: back view' },
	'view-top': { file: null, source: null, photographer: null, license: null, note: 'Gallery: top view' },
	'view-bottom': { file: null, source: null, photographer: null, license: null, note: 'Gallery: sole view' },
	'view-3d': { file: null, source: null, photographer: null, license: null, note: 'Gallery: three-quarter view' },
	'hero-1': { file: null, source: null, photographer: null, license: null, note: 'Hero 1: red/cream high-top (Court 1 Retro)' },
	'hero-2': {
		file: '/images/stock/strata-high.jpg',
		source: 'https://www.shopify.com/stock-photos/photos/hightop-sneaker',
		photographer: 'Matthew Henry (Burst)',
		license: 'Creative Commons Zero via Burst (free commercial use, no attribution required; https://www.shopify.com/stock-photos/licenses/creative-commons)',
		note: 'Hero: Kix Strata High (unbranded red strap high-top, LED sole)',
	},
	'hero-3': { file: null, source: null, photographer: null, license: null, note: 'Hero 3: any shoe for the customize slide' },
	'hero-4': { file: null, source: null, photographer: null, license: null, note: 'Hero 4: green high-top, gum sole (Glide High)' },
	'banner-1': { file: null, source: null, photographer: null, license: null, note: 'Banner 1: black/white high-top, gum sole' },
	'banner-2': { file: null, source: null, photographer: null, license: null, note: 'Banner 2: basketball high-top' },
	'banner-3': { file: null, source: null, photographer: null, license: null, note: 'Banner 3: skate shoe' },
	'banner-4': { file: null, source: null, photographer: null, license: null, note: 'Banner 4: running shoe' },
	'cat-lifestyle': { file: null, source: null, photographer: null, license: null, note: 'Category: Lifestyle (burgundy high-top)' },
	'cat-running': {
		file: '/images/stock/cat-running.jpg',
		source: 'https://www.shopify.com/stock-photos/photos/black-and-white-running-shoe',
		photographer: 'Shopify Partners (Burst)',
		license: 'Burst Some Rights Reserved (free commercial use, no attribution required; https://www.shopify.com/stock-photos/licenses/shopify-some-rights-reserved)',
		note: 'Category: Running (unbranded black/white mesh runner)',
	},
	'cat-basketball': { file: null, source: null, photographer: null, license: null, note: 'Category: Basketball (tan high-top)' },
	'cat-skate': {
		file: '/images/stock/cat-skate.jpg',
		source: 'https://www.shopify.com/stock-photos/photos/navy-blue-and-white-left-shoe',
		photographer: 'Shopify Partners (Burst)',
		license: 'Burst Some Rights Reserved (free commercial use, no attribution required; https://www.shopify.com/stock-photos/licenses/shopify-some-rights-reserved)',
		note: 'Category: Skate (unbranded navy canvas low-top, side view)',
	},
	'cat-training': {
		file: '/images/stock/cat-training.jpg',
		source: 'https://www.shopify.com/stock-photos/photos/fashionable-black-and-white-sneakers',
		photographer: 'Sarah Pflug (Burst)',
		license: 'Burst Some Rights Reserved (free commercial use, no attribution required; https://www.shopify.com/stock-photos/licenses/shopify-some-rights-reserved)',
		note: 'Category: Training (unbranded black/white chunky pair)',
	},
	'card-strata': {
		file: '/images/stock/strata-high.jpg',
		source: 'https://www.shopify.com/stock-photos/photos/hightop-sneaker',
		photographer: 'Matthew Henry (Burst)',
		license: 'Creative Commons Zero via Burst (free commercial use, no attribution required; https://www.shopify.com/stock-photos/licenses/creative-commons)',
		note: 'Card: Kix Strata High (same photo as the hero slide)',
	},
	'card-torque': {
		file: '/images/stock/card-torque.jpg',
		source: 'https://www.shopify.com/stock-photos/photos/right-foot-all-black-sneaker',
		photographer: 'Shopify Partners (Burst)',
		license: 'Burst Some Rights Reserved (free commercial use, no attribution required; https://www.shopify.com/stock-photos/licenses/shopify-some-rights-reserved)',
		note: 'Card: Kix Torque High (unbranded all-black mesh sneaker)',
	},
	'card-kickflip': { file: null, source: null, photographer: null, license: null, note: 'Card: tan high-top, gum sole' },
	'card-aero': { file: null, source: null, photographer: null, license: null, note: 'Card: white/black high-top' },
	'card-drift': { file: null, source: null, photographer: null, license: null, note: 'Card: purple/white high-top' },
	// Auth panels (plan 03). Searched Burst, Pexels and Unsplash; no unbranded shoe on a cream plinth exists,
	// so both use Matthew Henry's plain-background high-top series. Rejected: Burst new-shoes and
	// sneakers-on-ladder (Air Jordan 1/4 designs), womans-sneakers (Vans checkerboard), Pexels 18155790
	// (Louis Vuitton) and 29853661 (Jordan logos).
	'auth-sign-in': {
		file: '/images/stock/strata-high.jpg',
		source: 'https://www.shopify.com/stock-photos/photos/hightop-sneaker',
		photographer: 'Matthew Henry (Burst)',
		license: 'Creative Commons Zero via Burst (free commercial use, no attribution required; https://www.shopify.com/stock-photos/licenses/creative-commons)',
		note: 'Sign-in panel: one high-top (same photo as the Strata High hero and card)',
	},
	'auth-create': {
		file: '/images/stock/auth-pair.jpg',
		source: 'https://www.shopify.com/stock-photos/photos/hightop-lighted-sneakers',
		photographer: 'Matthew Henry (Burst)',
		license: 'Creative Commons Zero via Burst (free commercial use, no attribution required; https://www.shopify.com/stock-photos/licenses/creative-commons)',
		note: 'Create-account panel: an unbranded pair of red high-tops with LED soles, plain light background',
	},
} satisfies Record<string, StockImage>;

export type StockImageKey = keyof typeof imageCredits;

/** Public URL of a stock image, or "" (the kit's "no image" value) while it is a placeholder. */
export function stockImage(key: StockImageKey): string {
	return (imageCredits[key] as StockImage).file ?? '';
}
