// PostHog capture helper for browser scripts. The snippet in components/posthog.astro defines
// window.posthog (calls made before it loads are queued). Identity comes from account-menu.ts
// (member id only). Analytics never sends personal data or text the shopper typed (AGENTS.md):
// every event and its properties are declared in EventMap, so a new one is a reviewed change.

import type { AuthForm } from './auth-messages';

type AuthMethod = 'password' | 'email_code';

/** The event catalog: event name → its properties. No emails, names or typed text. */
export interface EventMap {
	user_signed_up: { method: AuthMethod };
	user_signed_in: { method: AuthMethod };
	user_signed_out: { source: 'header_menu' | 'account_page' };
	auth_failed: { form: AuthForm; step: 'credentials' | 'verify'; error_code: string };
	google_auth_clicked: { form: AuthForm };
	password_reset_requested: { source: 'account' | 'forgot_password' };
	profile_update_submitted: Record<string, never>;
	/** A product card (photo or name) or its bag link, in a home row or an explore grid. */
	product_clicked: {
		product_id: string;
		product_slug: string;
		product_name: string;
		list: ProductList;
		/** 1-based position in the row or grid. */
		position: number;
		target: 'card' | 'bag_button';
		on_sale: boolean;
	};
	/** A carousel slide's call-to-action button. */
	promotion_clicked: {
		/** The CMS Slides item id. */
		promotion_id: string;
		promotion_name: string;
		placement: 'hero' | 'feature';
		/** 1-based position in its carousel. */
		position: number;
		href: string;
	};
	/** An explore page's first results, once per page load (a shared filtered link counts as filtered). */
	product_list_viewed: {
		list: Listing;
		/** null on /shop. */
		category_slug: string | null;
		/** null when the count isn't known (a search with more than one page). */
		results_count: number | null;
		filters_active: boolean;
	};
	/** A shopper's filter change, sent when its results arrive; a change superseded first isn't sent. Never the search text. */
	product_list_filtered: {
		list: Listing;
		category_slug: string | null;
		filter: 'price' | 'color' | 'search' | 'clear';
		results_count: number | null;
		price_min: number | null;
		price_max: number | null;
		/** Color family names (catalog data). */
		colors: string[];
		has_search: boolean;
	};
	/** A product page loaded (once per page load, on hydration). Catalog data only. */
	product_viewed: ProductEventBase;
	/** Wix accepted an Add to Cart from the product page (never sent for a blocked press or a refusal). */
	product_added_to_cart: ProductEventBase & {
		variant_id: string;
		/** Choice names (catalog data). */
		color: string | null;
		size: string | null;
		quantity: number;
		/** The 3D view was shown on this page load before the add (plan 09). */
		viewed_3d: boolean;
		/** The custom design circle was checked: the line carries a Design code (plan 10). */
		custom_design: boolean;
	};
	/** The shopper opened the product's 3D view (plan 09); `design_link` = a saved design's link (plan 10). `color` is the picked color's name. */
	product_3d_opened: Product3dBase & { source: 'button' | 'thumbnail' | 'design_link'; color: string | null };
	/** The model's first frame rendered, once per open. */
	product_3d_loaded: Product3dBase & { color: string | null; /** Press to first frame, rounded. */ load_ms: number };
	/** The first drag, zoom or arrow turn of an open. */
	product_3d_interacted: Product3dBase & { interaction: 'drag' | 'zoom' | 'arrow' };
	/** A swatch picked while the 3D view shows. */
	product_3d_color_changed: Product3dBase & { color: string | null };
	/** Back to the photos. */
	product_3d_closed: Product3dBase & { seconds_open: number; via: 'button' | 'thumbnail' };
	/** The 3D view fell back to the photos. */
	product_3d_failed: Product3dBase & { reason: Viewer3dFailure; color: string | null };
	/** The Customize panel opened (plan 10). `color` is the colorway the design starts from. Counts only, never hexes. */
	product_customize_opened: Product3dBase & { color: string | null };
	/** The Customize panel closed (its button, the pill, or leaving 3D). */
	product_customize_closed: Product3dBase & DesignCounts & { used_picker: boolean; seconds_open: number };
	/** A signed-in shopper saved a design. */
	product_design_saved: Product3dBase & DesignCounts;
	/** A saved design was shown again: from its link (?design=) or the panel's list. */
	product_design_opened: Product3dBase & { source: 'link' | 'panel' };
	/** A saved design was deleted, on the product page's panel or on /account. */
	product_design_deleted: { product_id: string; product_slug: string; from: 'panel' | 'account' };
	/** Plan 11: /cart's first loaded cart, once per page load. */
	cart_viewed: { item_count: number; line_count: number };
	/** A line's stepper changed (the confirmed quantities). */
	cart_quantity_changed: { product_id: string; from: number; to: number };
	cart_line_removed: { product_id: string; custom_design: boolean };
	/** A promo code was tried. Never the code: it is text the shopper typed. */
	coupon_applied: { success: boolean };
	/** Checkout pressed and the redirect to Wix's hosted checkout is starting. */
	checkout_started: { item_count: number; line_count: number };
	checkout_failed: { reason: 'empty' | 'unavailable' | 'error' };
	/** The thank-you page showed an order (the order id is an opaque GUID, not personal data). */
	checkout_completed: { order_id: string };
	/**
	 * Sent by the Wix backend event (server, src/extensions), not by the browser; listed here so the
	 * catalog stays complete. Revenue is the order total in `currency`. No email, name, address or code text.
	 */
	order_paid: {
		order_id: string;
		order_number: string;
		revenue: number;
		currency: string;
		subtotal: number;
		discount: number;
		shipping: number;
		tax: number;
		item_count: number;
		product_ids: string[];
		custom_design_count: number;
		coupon_used: boolean;
	};
	/** "Load more" results arrived. */
	product_list_paged: {
		list: Listing;
		category_slug: string | null;
		/** 2 for the first "Load more". */
		page: number;
		results_shown: number;
	};
}

/** The product every product-page event describes. */
export interface ProductEventBase {
	product_id: string;
	product_slug: string;
	product_name: string;
	/** The product's sport category (lifestyle, running…); null when none. */
	category_slug: string | null;
	/** Site currency (USD): the resolved variant's price, else the cheapest variant's; null when unknown. */
	price: number | null;
	on_sale: boolean;
}

/** The product every 3D viewer event describes. Catalog data only. */
export interface Product3dBase {
	product_id: string;
	product_slug: string;
	product_name: string;
	category_slug: string | null;
}

/** A design's size, without its colors: parts that differ from the colorway, distinct colors in it. */
export interface DesignCounts {
	parts_changed: number;
	colors_used: number;
}

/** Why the 3D view fell back to the photos. */
export type Viewer3dFailure = 'webgl_unavailable' | 'load_failed' | 'context_lost' | 'render_error';

/** Explore pages: a category's (/category/<slug>) or every sneaker (/shop). */
export type Listing = 'category' | 'shop';
/** Where a product card sits: a home row, an explore grid, or the product page's "You Might Also Like". */
export type ProductList = 'new_arrivals' | 'popular' | Listing | 'recommended' | 'cart_recommendations';
export type AnalyticsEvent = keyof EventMap;

type LogLevel = 'info' | 'warn' | 'error';

// Structured log line sent to PostHog Logs through posthog.logger (nothing is written to the console).
// Only call sites that use this helper are exported; the app's console output is not forwarded.
// The snippet stub does not queue logger calls, so wait briefly for the SDK to finish loading.
// Attributes must never contain PII, secrets or request bodies.
export function log(level: LogLevel, message: string, attributes?: Record<string, unknown>, attempt = 0) {
	try {
		const logger = (window as any).posthog?.logger;
		if (logger?.[level]) logger[level](message, attributes);
		else if (attempt < 10) setTimeout(() => log(level, message, attributes, attempt + 1), 500);
	} catch {
		/* logging must never break the page */
	}
}

/** A saved-design call that failed (plan 10). */
export type DesignFailure = 'save_failed' | 'list_failed' | 'open_failed' | 'delete_failed';

/** Properties on a reported exception: what failed and where. Catalog data only, never shopper data. */
export type ErrorContext =
	| { feature: 'product_3d'; reason: Viewer3dFailure; product_slug: string; color: string | null }
	| { feature: 'product_design'; reason: DesignFailure; product_slug: string };

// PostHog error tracking (posthog.com/docs/error-tracking/capture): captureException(error, properties).
// Our snippet's stub predates captureException, so calls made before the SDK loads would be lost:
// wait for the loaded SDK, as log() does. Never throws.
export function reportError(error: unknown, context: ErrorContext, attempt = 0) {
	try {
		const posthog = (window as any).posthog;
		const err = error instanceof Error ? error : new Error(String(error));
		// The stub is an array until the SDK loads and replaces window.posthog.
		if (posthog && !Array.isArray(posthog) && typeof posthog.captureException === 'function') posthog.captureException(err, context);
		else if (attempt < 10) setTimeout(() => reportError(err, context, attempt + 1), 500);
	} catch {
		/* error reporting must never break the page */
	}
}

/** Events with no properties take none; every other event requires exactly its declared properties. */
type TrackArgs<E extends AnalyticsEvent> = EventMap[E] extends Record<string, never> ? [] : [properties: EventMap[E]];

export function track<E extends AnalyticsEvent>(event: E, ...[properties]: TrackArgs<E>) {
	try {
		// sendBeacon: many of these fire right before the page navigates away (links, Wix redirects, native posts).
		(window as any).posthog?.capture(event, properties, { transport: 'sendBeacon' });
	} catch {
		/* analytics must never break the page */
	}
}
