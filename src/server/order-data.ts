// Server-only: the order /thank-you shows (plan 11). Wix returns the shopper to /thank-you?orderId=<GUID>
// after its hosted checkout. Get Order needs ECOM.READ_ORDERS, which a visitor doesn't have, so it runs
// elevated, and only for a well-formed id. The page then shows it only when it was placed in the last
// 24 hours, or when it belongs to the signed-in member: a guest can't prove the order is theirs, so an
// old link shows nothing. The view never carries a name, email or address (order-view.ts).
// Sub-requests: Get Order (1), plus the current member (1) only when the order is older than 24 hours.
import { orders } from '@wix/ecom';
import { auth } from '@wix/essentials';
import { fetchCurrentMember } from '../wix/members/members';
import { toOrderView, type OrderView } from './order-view';

const GUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const FRESH_MS = 24 * 3600_000;

export type ThankYouResult = { order: OrderView; isMember: boolean } | { order: null; reason: 'invalid' | 'not_found' | 'expired' | 'failed' };

export async function loadThankYouOrder(orderId: string | null): Promise<ThankYouResult> {
	if (!orderId || !GUID.test(orderId)) return { order: null, reason: 'invalid' };
	let view: OrderView;
	try {
		const getOrder = auth.elevate(orders.getOrder);
		view = toOrderView(await getOrder(orderId));
	} catch (error) {
		const message = error instanceof Error ? error.message : String(error);
		// Wix error messages carry request ids and codes, never shopper data.
		console.error('[thank-you] order read failed:', message);
		return { order: null, reason: /not.?found|404/i.test(message) ? 'not_found' : 'failed' };
	}
	const fresh = view.createdDate !== '' && Date.now() - Date.parse(view.createdDate) < FRESH_MS;
	const member = fresh && !view.memberId ? null : await fetchCurrentMember();
	const own = !!member && !!view.memberId && member.id === view.memberId;
	if (!fresh && !own) return { order: null, reason: 'expired' };
	return { order: view, isMember: !!member };
}
