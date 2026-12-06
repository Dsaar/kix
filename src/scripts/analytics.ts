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
	/** A product card (photo or name) or its bag link, in a home row. */
	product_clicked: {
		product_id: string;
		product_slug: string;
		product_name: string;
		list: ProductList;
		/** 1-based position in the row. */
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
}

export type ProductList = 'new_arrivals' | 'popular';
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
