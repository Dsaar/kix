// Plan 11: the PostHog `order_paid` capture body for a paid Wix order. Pure (no I/O), so it can be
// checked on a sample order. Only order ids, numbers, amounts, counts and catalog product ids: never
// the buyer's email, name, phone, address or the coupon code text (AGENTS.md: no personal data).
// PostHog capture API: POST <host>/i/v0/e/ with api_key, event, distinct_id, properties, timestamp
// (posthog.com/docs/api/capture). Revenue: `revenue` + `currency`, set as the revenue properties in
// PostHog's Revenue settings (posthog.com/docs/revenue-analytics/capture-revenue-events).

type Raw = Record<string, any>;

export interface OrderPaidCapture {
	api_key: string;
	event: 'order_paid';
	distinct_id: string;
	timestamp: string;
	properties: {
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
		$lib: string;
		/** Guests: no person profile (posthog.com/docs/api/capture, anonymous events). */
		$process_person_profile?: false;
	};
}

const money = (p: Raw | undefined): number => {
	const n = Number(p?.amount ?? 0);
	return Number.isFinite(n) ? Math.round(n * 100) / 100 : 0;
};
const text = (t: Raw | string | null | undefined): string => (typeof t === 'string' ? t : (t?.translated ?? t?.original ?? ''));

/** A line carries a Design code: in modifierGroups (V3 carts) or, on older orders, a description line. */
function hasDesignCode(line: Raw): boolean {
	for (const g of (line.modifierGroups ?? []) as Raw[]) {
		for (const m of (g.modifiers ?? []) as Raw[]) {
			if (/^KX-/.test(text(m.details)) || /^KX-/.test(text(m.label))) return true;
		}
	}
	return ((line.descriptionLines ?? []) as Raw[]).some((d) => text(d.name) === 'Design code' && !!text(d.plainText));
}

/** Whether this update is the change to PAID (and not a repeat while already PAID). */
export function becamePaid(order: Raw | undefined, previousPaymentStatus: string | null | undefined): boolean {
	return order?.paymentStatus === 'PAID' && previousPaymentStatus !== 'PAID';
}

export function buildOrderPaidCapture(order: Raw, apiKey: string, eventTime?: Date | string | null): OrderPaidCapture {
	const ps: Raw = order.priceSummary ?? {};
	const lines = (order.lineItems ?? []) as Raw[];
	const memberId: string = order.buyerInfo?.memberId ?? '';
	const id: string = order._id ?? order.id ?? '';
	const when = eventTime ? new Date(eventTime) : new Date(order._updatedDate ?? order.updatedDate ?? Date.now());
	const properties: OrderPaidCapture['properties'] = {
		order_id: id,
		order_number: String(order.number ?? ''),
		revenue: money(ps.total),
		currency: order.currency ?? '',
		subtotal: money(ps.subtotal),
		discount: money(ps.discount),
		shipping: money(ps.shipping),
		tax: money(ps.tax),
		item_count: lines.reduce((n, l) => n + (Number(l.quantity) || 0), 0),
		product_ids: [...new Set(lines.map((l) => l.catalogReference?.catalogItemId).filter((x): x is string => typeof x === 'string' && x !== ''))],
		custom_design_count: lines.filter(hasDesignCode).length,
		coupon_used: ((order.appliedDiscounts ?? []) as Raw[]).some((d) => !!d.coupon),
		$lib: 'kix-wix-backend-event',
	};
	if (!memberId) properties.$process_person_profile = false;
	return {
		api_key: apiKey,
		event: 'order_paid',
		// Members: the id browser identify() uses, so revenue joins their person. Guests: the order.
		distinct_id: memberId || `order_${id}`,
		timestamp: (Number.isNaN(when.getTime()) ? new Date() : when).toISOString(),
		properties,
	};
}
