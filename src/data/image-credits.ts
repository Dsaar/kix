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
} satisfies Record<string, StockImage>;

export type StockImageKey = keyof typeof imageCredits;

/** Public URL of a stock image, or "" (the kit's "no image" value) while it is a placeholder. */
export function stockImage(key: StockImageKey): string {
	return (imageCredits[key] as StockImage).file ?? '';
}
