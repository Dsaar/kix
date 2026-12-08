// Server-only: /account's "Orders" (plan 11). eCommerce has no member-facing orders API, and Search
// Orders needs ECOM.READ_ORDERS, so it runs elevated: only after requireMember() verified who is
// signing in, and only filtered to that member's own id (`buyerInfo.memberId`). One sub-request.
// docs: https://dev.wix.com/docs/api-reference/business-solutions/e-commerce/orders/orders/search-orders
import { orders } from '@wix/ecom';
import { auth } from '@wix/essentials';
import { toOrderView, type OrderView } from './order-view';

export const ORDERS_SHOWN = 10;

export interface MemberOrders {
	orders: OrderView[];
	/** More orders exist than shown. */
	more: boolean;
	failed: boolean;
}

/** The member's most recent orders, newest first. `memberId` must come from requireMember(), never from the request. */
export async function loadMemberOrders(memberId: string): Promise<MemberOrders> {
	if (!memberId) return { orders: [], more: false, failed: false };
	try {
		const searchOrders = auth.elevate(orders.searchOrders);
		const res = await searchOrders({
			filter: { 'buyerInfo.memberId': { $eq: memberId } },
			sort: [{ fieldName: '_createdDate', order: 'DESC' }],
			cursorPaging: { limit: ORDERS_SHOWN },
		});
		// Belt and braces: never show an order that isn't the member's.
		const own = (res.orders ?? []).map(toOrderView).filter((o) => o.memberId === memberId);
		return { orders: own, more: !!res.metadata?.hasNext, failed: false };
	} catch (error) {
		console.error('[account] orders read failed:', error instanceof Error ? error.message : String(error));
		return { orders: [], more: false, failed: true };
	}
}
