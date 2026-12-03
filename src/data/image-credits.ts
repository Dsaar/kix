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
	'hero-2': { file: null, source: null, photographer: null, license: null, note: 'Hero 2: magenta strap high-top (Strata High)' },
	'hero-3': { file: null, source: null, photographer: null, license: null, note: 'Hero 3: any shoe for the customize slide' },
	'hero-4': { file: null, source: null, photographer: null, license: null, note: 'Hero 4: green high-top, gum sole (Glide High)' },
	'banner-1': { file: null, source: null, photographer: null, license: null, note: 'Banner 1: black/white high-top, gum sole' },
	'banner-2': { file: null, source: null, photographer: null, license: null, note: 'Banner 2: basketball high-top' },
	'banner-3': { file: null, source: null, photographer: null, license: null, note: 'Banner 3: skate shoe' },
	'banner-4': { file: null, source: null, photographer: null, license: null, note: 'Banner 4: running shoe' },
	'cat-lifestyle': { file: null, source: null, photographer: null, license: null, note: 'Category: Lifestyle (burgundy high-top)' },
	'cat-running': { file: null, source: null, photographer: null, license: null, note: 'Category: Running (teal low-top)' },
	'cat-basketball': { file: null, source: null, photographer: null, license: null, note: 'Category: Basketball (tan high-top)' },
	'cat-skate': { file: null, source: null, photographer: null, license: null, note: 'Category: Skate (navy low-top)' },
	'cat-training': { file: null, source: null, photographer: null, license: null, note: 'Category: Training (white/black low-top)' },
	'card-strata': { file: null, source: null, photographer: null, license: null, note: 'Card: magenta strap high-top' },
	'card-torque': { file: null, source: null, photographer: null, license: null, note: 'Card: black/white high-top' },
	'card-kickflip': { file: null, source: null, photographer: null, license: null, note: 'Card: tan high-top, gum sole' },
	'card-aero': { file: null, source: null, photographer: null, license: null, note: 'Card: white/black high-top' },
	'card-drift': { file: null, source: null, photographer: null, license: null, note: 'Card: purple/white high-top' },
} satisfies Record<string, StockImage>;

export type StockImageKey = keyof typeof imageCredits;

/** Public URL of a stock image, or "" (the kit's "no image" value) while it is a placeholder. */
export function stockImage(key: StockImageKey): string {
	return (imageCredits[key] as StockImage).file ?? '';
}
