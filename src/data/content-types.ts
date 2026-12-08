// Kix's own editorial content shapes (not Wix Stores DTOs). Today they're filled from mock.ts;
// later they come from Wix CMS collections, so keep every field plain, serializable JSON.

import type { IconName } from '../components/ui/icon-config';

/** One carousel slide (home hero and feature banner). */
export interface Slide {
	id: string;
	/** hero: the top carousel · feature: the banner between the product rows. */
	placement: 'hero' | 'feature';
	/** Small line above the headline, e.g. "New release". */
	eyebrow: string;
	title: string;
	subtitle: string;
	ctaLabel: string;
	href: string;
	/** Resolved https or site-relative URL; "" while there is no photo (placeholder). */
	imageUrl: string;
	imageAlt: string;
}

/** A member benefit tile. Only show perks the store actually offers. */
export interface Perk {
	id: string;
	icon: IconName;
	title: string;
	text: string;
}
