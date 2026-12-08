// Server-only: a Wix eCommerce order → what /thank-you and /account show (plan 11). Never carries a
// name, email, phone or address: only the order number, dates, statuses, lines and amounts.
import type { orders } from '@wix/ecom';
import { designCodeOf, type DesignCodeView } from '../lib/design-code';
import { imgSrc } from '../wix/media';

type Order = orders.Order;
type Raw = Record<string, any>;

export interface OrderLineView {
	id: string;
	productId: string;
	name: string;
	imageUrl: string;
	quantity: number;
	/** Line total after discounts, formatted ("$229"). */
	price: string;
	/** "Color" choice value, "" when none. */
	color: string;
	/** "Size" choice value, "" when none. */
	size: string;
	/** Other description lines, "Label: value". */
	other: string[];
	design: DesignCodeView | null;
}

export interface OrderView {
	id: string;
	number: string;
	/** ISO date the order was placed. */
	createdDate: string;
	/** Plain status for the shopper: Canceled, Awaiting payment, Refunded, Shipped, Partly shipped, Processing. */
	statusLabel: string;
	paid: boolean;
	/** The buyer's member id; "" for a guest. Server use only (ownership checks). */
	memberId: string;
	lines: OrderLineView[];
	itemCount: number;
	totals: { subtotal: string; discount: string; shipping: string; tax: string; total: string };
}

/** Wix formats whole prices with cents ("$229.00"); the design shows "$229" (as ProductCard does). */
const shown = (price: string | null | undefined) => price?.replace(/\.00(?!\d)/, '') ?? '';
const amount = (p: Raw | undefined) => Number(p?.amount ?? 0);
const text = (t: Raw | string | null | undefined): string => (typeof t === 'string' ? t : (t?.translated ?? t?.original ?? ''));

/** Status copy (plan 11): cancellation first, then payment, then shipping. */
export function statusLabel(o: { status?: string | null; paymentStatus?: string | null; fulfillmentStatus?: string | null }): string {
	if (o.status === 'CANCELED') return 'Canceled';
	if (o.paymentStatus === 'FULLY_REFUNDED') return 'Refunded';
	if (o.paymentStatus === 'NOT_PAID' || o.paymentStatus === 'PENDING' || o.paymentStatus === 'UNSPECIFIED_PAYMENT_STATUS' || !o.paymentStatus) return 'Awaiting payment';
	if (o.fulfillmentStatus === 'FULFILLED') return 'Shipped';
	if (o.fulfillmentStatus === 'PARTIALLY_FULFILLED') return 'Partly shipped';
	return 'Processing';
}

function toLine(raw: Raw): OrderLineView {
	let color = '';
	let size = '';
	const other: string[] = [];
	for (const d of (raw.descriptionLines ?? []) as Raw[]) {
		const label = text(d.name);
		const value = text(d.plainText) || text(d.colorInfo);
		if (!value) continue;
		if (/^colou?r$/i.test(label)) color = value;
		else if (/^size$/i.test(label)) size = value;
		else if (label !== 'Design code') other.push(label ? `${label}: ${value}` : value);
	}
	// Free-text modifiers (the Design code) ride in modifierGroups, as on the cart line.
	const texts: { label: string; value: string }[] = [];
	for (const g of (raw.modifierGroups ?? []) as Raw[]) {
		for (const m of (g.modifiers ?? []) as Raw[]) {
			const details = text(m.details);
			const label = text(m.label);
			const value = details || label;
			if (value) texts.push({ label: details ? label || text(g.name) : text(g.name), value });
		}
	}
	// Older orders may carry it as a description line.
	for (const d of (raw.descriptionLines ?? []) as Raw[]) {
		if (text(d.name) === 'Design code' && text(d.plainText)) texts.push({ label: 'Design code', value: text(d.plainText) });
	}
	return {
		id: raw._id ?? '',
		productId: raw.catalogReference?.catalogItemId ?? '',
		name: text(raw.productName),
		imageUrl: raw.image ? imgSrc(raw.image, 300, 300) : '',
		quantity: raw.quantity ?? 0,
		price: shown(raw.totalPriceAfterTax?.formattedAmount ?? raw.price?.formattedAmount),
		color,
		size,
		other,
		design: designCodeOf(texts),
	};
}

export function toOrderView(order: Order): OrderView {
	const raw = order as unknown as Raw;
	const ps: Raw = raw.priceSummary ?? {};
	const lines = ((raw.lineItems ?? []) as Raw[]).map(toLine);
	return {
		id: raw._id ?? '',
		number: String(raw.number ?? ''),
		createdDate: raw._createdDate ? new Date(raw._createdDate).toISOString() : '',
		statusLabel: statusLabel(raw),
		paid: raw.paymentStatus === 'PAID',
		memberId: raw.buyerInfo?.memberId ?? '',
		lines,
		itemCount: lines.reduce((n, l) => n + l.quantity, 0),
		totals: {
			subtotal: shown(ps.subtotal?.formattedAmount),
			discount: amount(ps.discount) > 0 ? shown(ps.discount?.formattedAmount) : '',
			shipping: amount(ps.shipping) > 0 ? shown(ps.shipping?.formattedAmount) : 'Free',
			tax: amount(ps.tax) > 0 ? shown(ps.tax?.formattedAmount) : '',
			total: shown(ps.total?.formattedAmount),
		},
	};
}

/** "Dec 8, 2026" in UTC (server-rendered, so no hydration mismatch). */
export function orderDate(iso: string): string {
	return iso ? new Date(iso).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric', timeZone: 'UTC' }) : '';
}
