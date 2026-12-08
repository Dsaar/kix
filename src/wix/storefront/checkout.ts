// Kix (plan 11): the hosted-checkout redirect with our own return pages. The kit's checkoutUrl()
// (./cart.ts) hardcodes "/" for its callbacks; this repeats its two calls unchanged — read the
// current cart, refuse an empty or unavailable one (the kit's assertCheckoutable), then create a
// redirect session whose checkout id IS the cart id — and only sets the callbacks:
//   thankYouPageUrl → /thank-you (Wix appends ?orderId=<GUID> after an eCommerce checkout)
//   postFlowUrl     → /cart (abandoned or interrupted checkout comes back to the bag)
//   cartPageUrl     → /cart (Wix's own "back to cart" links)
// docs: https://dev.wix.com/docs/api-reference/business-management/headless/redirects/create-redirect-session
// Call from the browser: the return origin must be the site's real origin (window.location.origin).
import { currentCartV2 } from "@wix/ecom";
import { redirects as redirectsModule } from "@wix/redirects";
import { wixModule } from "../sdk";
import { assertCheckoutable, cartErrorMessage, rawId } from "./cart-core";
import type { Raw } from "./catalog-core";

const cartApi = wixModule(currentCartV2);
const redirects = wixModule(redirectsModule);

/** Why a checkout couldn't start, for analytics (never the message text). */
export type CheckoutFailure = "empty" | "unavailable" | "error";

export class CheckoutError extends Error {
	constructor(message: string, readonly reason: CheckoutFailure) {
		super(message);
	}
}

/** The Wix-hosted checkout URL for the current cart, returning to our pages. Throws CheckoutError with buyer copy. */
export async function kixCheckoutUrl(origin: string = window.location.origin): Promise<string> {
	let raw: Raw;
	try {
		raw = (await cartApi.getCurrentCart()).cart as Raw;
	} catch (e) {
		throw new CheckoutError(cartErrorMessage(e), "error");
	}
	try {
		assertCheckoutable(raw);
	} catch (e) {
		const message = e instanceof Error ? e.message : String(e);
		throw new CheckoutError(message, (raw?.lineItems ?? []).length ? "unavailable" : "empty");
	}
	try {
		const session = await redirects.createRedirectSession({
			ecomCheckout: { checkoutId: rawId(raw) },
			callbacks: { thankYouPageUrl: `${origin}/thank-you`, postFlowUrl: `${origin}/cart`, cartPageUrl: `${origin}/cart` },
		});
		const url = session?.redirectSession?.fullUrl;
		if (!url) throw new Error("Checkout couldn't start: no redirect URL returned.");
		return url;
	} catch (e) {
		throw new CheckoutError(cartErrorMessage(e), "error");
	}
}
