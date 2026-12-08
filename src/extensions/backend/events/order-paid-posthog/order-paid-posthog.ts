// Plan 11: every Wix order that becomes paid → one `order_paid` event in PostHog with its revenue.
// Wix calls this backend event extension (it runs as the app, after a release) when an order's payment
// status changes; it sends only on the change to PAID. One outbound fetch, no Wix calls. Never throws
// to Wix: a failed send is logged without order data. The PostHog project token is public (the browser
// snippet ships it), read from the same Wix env values as the site (`wix env set`). Extensions are
// bundled in their own build where astro:env doesn't resolve, so they read process.env (wix-app SECRETS.md).
// docs: https://dev.wix.com/docs/api-reference/business-solutions/e-commerce/orders/orders/payment-status-updated
import { orders } from '@wix/ecom';
import { becamePaid, buildOrderPaidCapture } from './order-paid-payload';

function config(): { token: string; host: string } {
	// Read through globalThis: this project has no Node types.
	const env = (globalThis as { process?: { env?: Record<string, string | undefined> } }).process?.env ?? {};
	const token = (env.PUBLIC_POSTHOG_PROJECT_TOKEN ?? '').trim();
	const host = (env.PUBLIC_POSTHOG_HOST || 'https://us.i.posthog.com').trim().replace(/\/+$/, '');
	return { token, host };
}

export default orders.onOrderPaymentStatusUpdated(async (event) => {
	try {
		const order = event.data?.order;
		if (!order || !becamePaid(order, event.data?.previousPaymentStatus)) return;
		const { token, host } = config();
		if (!token) {
			console.error('[order_paid] PUBLIC_POSTHOG_PROJECT_TOKEN is not set; event not sent');
			return;
		}
		const body = buildOrderPaidCapture(order, token, event.metadata?.eventTime);
		const res = await fetch(`${host}/i/v0/e/`, {
			method: 'POST',
			headers: { 'Content-Type': 'application/json' },
			body: JSON.stringify(body),
		});
		if (!res.ok) console.error(`[order_paid] PostHog answered ${res.status}`);
	} catch (error) {
		console.error('[order_paid] failed:', error instanceof Error ? error.name : 'error');
	}
});
