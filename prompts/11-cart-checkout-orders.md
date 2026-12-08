# 11 · Cart page, hosted checkout, thank-you page, past orders and paid-order revenue in PostHog

Status: done

<!-- review → approved → done, or dropped. Only the user approves. -->

**Request:** "Build the cart page from the attached design using Wix's cart. and send shoppers to Wix's hosted checkout with a thank you page at the end. Let shoppers add a customized shoe to the cart with its design code, using the wix manage skill to add a design code field to the products. Show past orders on the account page, and use the wix app skill to add a backend event that sends every paid order to PostHog with its revenue." (Design: `prompts/prompt-assets/wix-cart.png`.)

## Goal

A shopper opens `/cart` from the header bag, which shows how many items are in it. They see each shoe with its colorway, size, price, quantity and any custom design code. They change quantities, remove lines, apply a promo code and press **Checkout** to pay on Wix's hosted checkout. Afterwards Wix returns them to `/thank-you`, which shows the order number, the shoes and the totals. Members see their past orders on `/account`. Every order that becomes paid sends one `order_paid` event to PostHog with its revenue, from a Wix backend event. No browser is involved.

## Out of scope

- Shop Pay, and any express-pay button on our page. Wix's hosted checkout shows whatever payment methods the owner connects.
- Shipping rates, free-shipping rules and a returns policy: owner settings in Wix. The cart says shipping is calculated at checkout.
- Reviews and star ratings on the recommendations (no data source).
- A cart drawer. The bag goes to the cart page; the product page keeps its inline "added" state.
- Order details pages, reorder, cancel, returns or tracking links on `/account`. Each order shows inline.
- Guest order lookup by email.
- PostHog insights, dashboards and the Revenue analytics settings (you set the revenue property in PostHog; see You need to).
- Photos of custom designs. Cart, thank-you and order lines show the product's main photo (the kit's line image).

## Decisions

- **Design code field: already exists.** Plan 05 created the "Design code" free-text modifier on all 12 products, and plan 10 raised it to 500 characters. The product page already sends custom designs with it. Step 1 re-checks it with the wix-manage recipe *Update Product with Options (Catalog V3)* (Get Product, read `modifiers`) and adds it only to a product that lacks it. Nothing else is written to the catalog.
- **Perks: Secure Checkout only.** *(You chose.)* Free Shipping and Easy Returns are built, but they sit behind the same `memberPerksConfirmed` flag that hides home's perks. They stay hidden until you set those policies up in Wix. Secure Checkout reads "Secure Checkout / Your payment details go through an encrypted checkout." This is true of Wix's hosted checkout, and the copy doesn't name Wix.
- **Thank-you page: order number, items, totals.** *(You chose.)* It shows these for an order created in the last 24 hours, or for any order whose `buyerInfo.memberId` is the signed-in member. It never shows a name, email or address. Anything else, including a bad id, an old order or a failed read, shows "We couldn't show that order" with links to the shop and to `/account`.
- **Test data.** *(You chose.)* I create coupon `KIXTEST10` (10% off, expires in 7 days) with the wix-manage *Pricing: Create Coupon* recipe and delete it after verification. I place 1–2 test orders through checkout with manual payment. You mark one paid in the dashboard. Wix can't delete orders, so they stay (archived if the API allows).
- **Release at the end.** *(You chose.)* `npm run release -- --version-type major`, the project's first app extension, after every local check passes.
- **Scale: design-system sizes, layout stretches.** The image is 1024px wide, yet its quantity steppers and promo field are about 48px tall, like ours, so 1 image px = 1 CSS px for type and controls. This matches your choice on home, explore and product. Columns stretch to the 1440 container.
- **No "Shipping FREE", no Shop Pay, no stars.** Kit rule and AGENTS.md: no invented delivery promises; shipping resolves at checkout. Shop Pay is another company's product that Wix checkout doesn't offer, so the "OR" divider goes too. The Shipping row reads "Calculated at checkout", with the design's help icon as a tooltip button: "Shipping is calculated at checkout from your address."
- **Totals come only from the kit's cart estimate** (`subtotal`, `discounts`, `taxes`, `fees`, `total`). The label stays "Total", as designed, because the Shipping row above it already says shipping comes at checkout.
- **Design codes in the cart: an additive edit to the kit's `toLine`.** Wix returns the code in `lineItems[].modifierGroups[].modifiers[]` (plan 10), and `CartLine` doesn't carry it. A separate raw cart read on every change would double the cart calls, so `cart-core.ts` gains one mapped field, `CartLine.customTexts: { label, value }[]`, marked "Kix addition (plan 11)". No existing logic changes. AGENTS.md records it, because re-running `deploy.mjs` doesn't overwrite files.
- **Checkout callbacks: our own small `checkout.ts`, not an edit to the kit.** The kit's `checkoutUrl()` hardcodes `/` for both callbacks. Ours repeats its two calls (`getCurrentCart`, then `createRedirectSession` with `ecomCheckout.checkoutId` = the cart id). It uses the kit's own `assertCheckoutable` and `rawId`, and these callbacks: `thankYouPageUrl` `/thank-you` (Wix appends `orderId`), `postFlowUrl` `/cart` (abandoned checkout comes back here) and `cartPageUrl` `/cart`. The URL comes from `redirectSession.fullUrl`. Docs: Create Redirect Session (`callbacks.thankYouPageUrl`: "After an eCommerce checkout: `orderId`").
- **Past orders: elevated `searchOrders`, filtered to the member.** eCommerce has no member-facing orders API, and Search Orders needs `ECOM.READ_ORDERS`. `/account` already gets the member from `requireMember` (server-verified). Only then does `auth.elevate(orders.searchOrders)` run, with `filter: { 'buyerInfo.memberId': { $eq: member.id } }`, sorted by `_createdDate` DESC, `cursorPaging.limit` 10. This is one sub-request. Orders a member placed as a guest before signing up don't appear; that's a known limit.
- **Paid-order event: `orders.onOrderPaymentStatusUpdated`** (`@wix/ecom`, scope Read Orders). It sends only when the new `paymentStatus` is `PAID` and the previous one wasn't, which is checked against the payload in step 9.
  - **Revenue:** `priceSummary.total` (after discounts, with shipping and tax) as a decimal number, plus `currency`.
  - **`distinct_id`:** the buyer's member id when there is one (the same id `identify` uses, so revenue joins the member's person). For a guest it's `order_<orderId>` with `$process_person_profile: false`.
  - **Properties:** `order_id`, `order_number`, `revenue`, `currency`, `subtotal`, `discount`, `shipping`, `tax`, `item_count`, `product_ids`, `custom_design_count`, `coupon_used`. No email, name, address or coupon code text.
  - **Transport:** a plain `fetch` POST to `<host>/i/v0/e/` with `api_key`, `event`, `distinct_id`, `properties`, `timestamp` (docs: posthog.com/docs/api/capture). No new dependency.
- **PostHog token in the event:** the same public project token and host the browser uses (`PUBLIC_POSTHOG_PROJECT_TOKEN`, `PUBLIC_POSTHOG_HOST`, already in Wix env). It isn't a secret. Step 9 confirms whether extension code reads them from `astro:env` or from `process.env`, and uses the one that works.
- **Header bag count.** The bag gets a count badge from the kit's cart store. A small header script imports the store on idle (`requestIdleCallback`), so pages don't pay for `@wix/ecom` up front. The product page's island imports the same module, so an add updates the badge. The badge is hidden at 0.
- **Recommendations ("You might also like").** The server reads the visitor's cart product ids with one raw `getCurrentCart`. It then shows 4 products from the first line's sport category, filled from Popular, excluding what's in the cart. It reuses the product page's `ProductCard` and pastel tiles. An empty cart shows Popular. If the read fails, the section is hidden.
- **Analytics (browser).** New `EventMap` entries:
  - `cart_viewed { item_count, line_count }`
  - `cart_quantity_changed { product_id, from, to }`
  - `cart_line_removed { product_id, custom_design }`
  - `coupon_applied { success }`: never the typed code
  - `checkout_started { item_count }`
  - `checkout_failed { reason: 'unavailable' | 'empty' | 'error' }`
  - `checkout_completed { order_id }`: on the thank-you page; the order id is an opaque GUID
  - Recommendation clicks reuse `product_clicked` with list `cart_recommendations`.
  - `order_paid` is added to the catalog's type for documentation only; it's sent from the server.
- **Phones (390px), derived:** title, then the lines (photo 120px wide at left, info at right, stepper and Remove under the info), then the summary card, the promo card, and recommendations in 2 columns, as on explore.

## Context

- Read: `AGENTS.md`; plans 05 (data map, Design code modifier), 08 (product page, scale), 10 (customizer: line text format, modifierGroups lesson); `src/wix/storefront/cart*.ts` and `hooks/storefront/useCart.ts` (identical to the shipped kit 1.42.1); `src/pages/account.astro`, `src/server/auth-page.ts`, `src/server/saved-designs.ts`, `src/server/product-data.ts`; `src/components/site/Header.astro` (bag already links to `/cart`); `src/components/product/ProductView.tsx` (add-to-cart with Design code); `src/scripts/analytics.ts`; `src/components/posthog.astro`; `astro.config.mjs`; `src/styles/global.css` tokens; `src/data/mock.ts` (`memberPerksConfirmed`).
- Skills loaded: `wix-headless-kit` (storefront `INSTRUCTIONS.md`: cart totals, checkout only through the redirect session, "shipping calculated at checkout"), `wix-app` (`BACKEND_EVENT.md`, `COMMON-EVENTS.md`, `SECRETS.md`, `EXTENSION_METADATA.md`; `sdk-lookup.cjs orders --intent all`), `wix-manage` (Stores and eCommerce routing).
- Docs read:
  - Create Redirect Session (callbacks, `orderId` on the thank-you URL): https://dev.wix.com/docs/api-reference/business-management/headless/redirects/create-redirect-session
  - Redirect using the JS SDK: https://dev.wix.com/docs/go-headless/business-solutions/wix-hosted-pages/redirect-using-the-js-sdk
  - Search Orders (`ECOM.READ_ORDERS`, cursor paging, PENDING excluded by default): https://dev.wix.com/docs/api-reference/business-solutions/e-commerce/orders/orders/search-orders
  - Payment Status Updated event: https://dev.wix.com/docs/api-reference/business-solutions/e-commerce/orders/orders/payment-status-updated
  - Elevate with the Astro integration: https://dev.wix.com/docs/go-headless/authentication/admin/elevate-api-call-permissions-with-the-astro-integration
  - PostHog capture API, revenue analytics, `$process_person_profile`: posthog.com/docs/api/capture, /docs/revenue-analytics/capture-revenue-events
- Versions: `@wix/astro` 2.75.5, `@wix/cli` 1.2.21, `@wix/ecom` 1.0.2727 (`@wix/auto_sdk_ecom_orders` 1.0.356), `@wix/essentials` 1.0.15, `astro` 5. The event builder is `extensions.event` in `@wix/astro/builders`, scaffolded with `npm run generate -- --params '{"extensionType":"EVENT","folder":"order-paid-posthog"}'`.

## Approach

**Who owns what:** Wix eCommerce owns the cart, coupons, checkout and orders, through the kit's data layer, plus our `checkout.ts` and `member-orders.ts`. The UI uses our primitives. PostHog gets browser events through `track()` and `order_paid` from the Wix backend event.

**The design, element by element** (estimated from the image, at 1 image px = 1 CSS px):
1. **Header:** the existing `page` header. The bag `IconButton` gets a count badge: ink circle, 16px, white `--text-caption` bold numerals, at the icon's lower right. It's labeled "Bag, 3 items".
2. **Title row:**
   - "YOUR CART": condensed bold uppercase, `--text-display` (56px; the image's cap height of about 54px suggests ~64px, so this is estimated down to the token).
   - Below it, "3 ITEMS": condensed medium uppercase, `--text-h3`, `--color-muted-foreground`. The count is `cart.itemCount`, singular at 1.
   - At the right, on the title's baseline: "CONTINUE SHOPPING →" as a `TextLink`, condensed uppercase `--text-body`, muted, with the `arrow-right` icon. It goes to `/shop`.
   - Top margin is about 48px from the header.
3. **Two columns** from 64rem: `grid-template-columns: minmax(0, 1fr) 23rem`, gap 40px; the summary column is about 368px in the image. The right column is a flex column with `position: sticky; top: 24px` (AGENTS gotcha: a flex column, not a grid item).
4. **Line (repeat):**
   - Grid `13.5rem minmax(0, 1fr) auto`, gap 20px, padding 24px 0, `Divider` between lines.
   - **Photo tile:** 216×196, `--radius-md`, pastel `tile-*` cycling (cream, mint, lilac, then sky, peach, blush) behind the product photo (`Photo`, `object-fit: contain`). It links to the product.
   - **Name:** condensed bold uppercase `--text-title`, linking to `productUrl` (our `/products/<slug>` from the line's product, not Wix's URL).
   - **Color:** muted `--text-body`, from the "Color" description line. **Size:** `--text-body` ink, "Size: 9.5".
   - **Price** at the right: condensed bold `--text-h3` (`linePrice`). Below it, struck `compareAtLinePrice` in muted `--text-body`, when present.
   - **Bottom row:** `QuantityStepper` (48px tall, about 128px wide; max = `availableQuantity` or 10), and at the right a ghost button with the `trash` icon (to be added) and "Remove", condensed `--text-body`.
   - **Custom design:** under Size, "Custom design · KX-B1MSXA" in `--text-small` medium. A native `<details>` "Show colors" lists each part from the code text ("Midsole and outsole #E6194B") with a 12px color dot. Parsed from the "Design code" value; malformed text shows only the raw code line.
   - **Unavailable line** (`status` isn't `IN_STOCK`): an error Alert under the name, "No longer available. Remove it to check out."
5. **Order summary card:**
   - White `--color-background`, `--radius-lg`, `--shadow-card`, padding 28px.
   - "ORDER SUMMARY": condensed bold uppercase `--text-h2`.
   - Rows (`--text-price`, label muted, value ink, row gap 12px):
     - Subtotal (N items)
     - Shipping, with a `circle-help` tooltip button: "Calculated at checkout"
     - Each discount row: name, value "−$50" in `--color-success`
     - Tax rows, or "Tax calculated at checkout" unless `cart.taxes` has rows or `pricesIncludeTax`
     - Fee rows
   - Then a divider and the **Total** row: "Total" `--text-h3` medium, value condensed bold `--text-h2`.
   - **CHECKOUT:** a block ink `Button`, `size lg` (the image's is about 54px; existing `lg` if it's within 4px, else a proposed `--size-button-lg`), caps. Busy label "Starting checkout…".
6. **Promo code card:**
   - Same card styling, 24px below the summary. "PROMO CODE": condensed bold uppercase `--text-title`.
   - **Field row:** an `Input` ("Enter promo code", 48px), gap 12px, then an ink "APPLY" `Button`.
   - **Applied:** a row with the `tag` icon (to be added), "KIXTEST10 applied!" (condensed medium `--text-body`, `--color-success`), and a bare `x` IconButton "Remove code" at the right.
   - **Error:** an error Alert under the field, the kit's coupon copy.
   - Then a divider and the **perks list:** rows of a 28px icon plus title `--text-body` medium and subtitle `--text-small` muted, row padding 16px, dividers between. Shown: `shield-check` Secure Checkout. Built but hidden (`memberPerksConfirmed`): `truck` "Free Shipping / On all orders over $50" and `box` "Easy Returns / 30-day hassle free returns".
7. **"YOU MIGHT ALSO LIKE":** `SectionHeader` (condensed bold `--text-h2`) with a "VIEW ALL →" link to `/shop`. Below, 4 `ProductCard`s in a 4-column grid, gap 20px, pastel tiles, with the bag button as on home. No stars. Struck prices show only where the DTO has a compare-at price.
8. **Footer:** the existing one.

**States:**
- **Loading:** before the first cart response, three skeleton rows (panel-colored blocks) and the summary with a disabled Checkout.
- **Empty:** "Your bag is empty." (`--text-h3`), "Find your next pair." and a Shop button. No summary or promo cards. Recommendations stay.
- **Errors:**
  - Operation errors (quantity, remove, coupon, checkout) show in an Alert above the lines. Transport errors ("System error occurred…") are replaced with "We couldn't update your bag. Check your connection and try again." (the AGENTS gotcha). The kit's refusal copy stays.
  - The initial load can't fail visibly: the kit's `fetchCart()` returns an empty cart on error. This is a known limit, listed in Risks.
- **Busy:** steppers, Remove and Apply are disabled while `busy`.

**Thank-you page `/thank-you?orderId=`:**
- **Server:** check `orderId` is a GUID, then make one elevated `orders.getOrder`. Show the order when `_createdDate` is within 24 hours or `buyerInfo.memberId` is the signed-in member (`fetchCurrentMember`, one sub-request, only when the first check fails).
- **Headers:** `Cache-Control: private, no-store`, `noindex`, `<meta name="referrer" content="no-referrer">`.
- **Layout:**
  - "THANK YOU" in `--text-display`, then "Order #10012 is in." (`--text-h3`).
  - A status line: "Paid" or "Payment pending. We'll update your order when it comes through." (from `paymentStatus`).
  - The lines (photo tile, name, description lines, custom design, quantity, price).
  - A totals card (subtotal, discount, shipping, tax, total from `priceSummary`).
  - Buttons "Keep shopping" (`/shop`) and, for members, "View your orders" (`/account#orders`).
- **Not shown:** the "We couldn't show that order" state above.
- **Client:** refreshes the cart store, so the badge clears, and tracks `checkout_completed`.

**Account orders:**
- **Card:** a new "Orders" `account-card` (`id="orders"`) between Profile and Saved designs, in the existing account-card style.
- **Each order:** a row with "Order #10012 · Dec 8, 2026", a status `Badge`, and the total at the right. Below it, the lines: a 64px photo tile, name, description lines and custom design code, × quantity.
- **Status labels:**
  - Canceled: `status` CANCELED.
  - "Awaiting payment": NOT_PAID or PENDING.
  - "Refunded": FULLY_REFUNDED.
  - "Shipped" or "Partly shipped": fulfillment status FULFILLED or PARTIALLY_FULFILLED.
  - Otherwise "Processing".
- **Empty:** "No orders yet." with a Shop link. **Error:** "We couldn't load your orders. Refresh to try again." When there are more than 10 orders: "Showing your 10 most recent orders."
- **Privacy:** the card carries `ph-no-capture`, as the whole page does.

**Paid-order backend event:** described in Decisions. The handler sits in a try/catch. It logs `[order_paid] failed: <status>` without order data on failure, and never throws to Wix.

**Tokens:** no new color, font or radius tokens expected. Possible: `--size-button-lg` (step 4 decides), `--size-cart-photo` (13.5rem) and `--size-summary-col` (23rem) as layout sizes in `site.css`.

**Icons:** add `trash` (check the exact Lucide 1.x name), `tag` and `circle-help` (likely `circle-question-mark` in 1.x) to both registries after listing `node_modules/@lucide/astro/src/icons`.

**Sub-requests:**
- `/cart` server: 1 raw cart read, plus 2 for recommendations.
- `/thank-you`: 1–2.
- `/account`: today's calls, plus 1.
- Event: 1 outbound `fetch`.

## Steps

- [x] 1. Re-check the Design code modifier on all 12 products (wix-manage *Update Product with Options* recipe, read-only Get Product). Fix only a product that lacks it. (check: a script prints `12/12 Design code, FREE_TEXT, 500, optional`)
- [x] 2. Kit additions: `CartLine.customTexts` in `types.ts` and `cart-core.ts toLine` (from `modifierGroups[].modifiers[]` `label` and `details`, falling back to `catalogReference.options.customTextFields`). Add `src/wix/storefront/checkout.ts` (redirect session with our callbacks). (check: `npm run check`; a CDP test adds a custom design on the product page, then reads `getCartState().cart.lines[0].customTexts` with the Design code)
- [x] 3. Icons (`trash`, `tag`, help circle), the `QuantityStepper` twin made controllable (syncs to a changed `value` prop, takes `disabled`), and the cart and perk sizes. Show them on `/design-system`. (check: the sheet renders; the twin's classes match the Astro version)
- [x] 4. Header bag badge (`src/scripts/cart-badge.ts`: idle import of the cart store, subscribe, update the badge). (check: CDP on `/products/<slug>`: add to cart, and the badge shows 1 without a reload; the badge is hidden on a fresh visitor)
- [x] 5. `/cart` page and `CartView.tsx` island: lines, steppers, remove, custom design, summary, promo, perks, every state; server recommendations (`src/server/cart-data.ts`). (check: CDP: change quantity, remove, apply `KIXTEST10` and an invalid code, remove the coupon, and the totals follow the estimate; empty, loading and error states seen by blocking `wixapis.com` with `Network.setBlockedURLs`)
- [ ] 6. Checkout → hosted checkout → `/thank-you`. Confirm `localhost:4321` and the live domain are on the OAuth app's allowed redirect domains. Place a test order with manual payment. (check: Checkout lands on Wix checkout; after placing, the browser returns to `/thank-you?orderId=…`, which shows the order; `/thank-you?orderId=<random guid>` shows the not-found state; the response has `Cache-Control: private, no-store`) *(result: partly verified. Checkout reaches Wix's hosted page locally and live; the not-found state verified; no order placed: no payment method, and you chose to skip live order tests)*
- [ ] 7. `/account` Orders card (`src/server/member-orders.ts`, elevated `searchOrders` after `requireMember`). (check: signed in as the test member who placed order 2, the card lists it with its design code; a member with no orders sees the empty state; a blocked request shows the error state) *(result: the search filter was verified by REST (200, 0 orders); the signed-in card is unverified: no test member and no orders)*
- [ ] 8. Browser events in `EventMap` and calls in the cart, thank-you and badge code. (check: the `sendBeacon` wrapper test records each event with only the listed properties and no coupon text) *(result: cart events verified with declared properties only; checkout_started and checkout_completed are unverified, since there was no order)*
- [x] 9. Backend event: `npm run generate -- --params '{"extensionType":"EVENT","folder":"order-paid-posthog"}'`. Replace the sample with `orders.onOrderPaymentStatusUpdated`, and check the payload's fields (new and previous payment status) against the method schema. Add the `name` "Order Paid Send To PostHog" (if the builder takes it) and confirm how the token is read. Check the PostHog capture docs for a dedup `uuid`, and use one derived from the order id only if documented. (check: `npm run check` and `npm run build` pass; a unit run of the pure `buildOrderPaidEvent(order)` on a sample order prints the payload with no personal fields)
- [x] 10. Compare `/cart`, `/thank-you` and the `/account` Orders card at 1440px and 390px with the design (cart) and the design system (the other two). List the differences, fix, and repeat. (check: screenshots for each pass)
- [x] 11. `npm run check`, `npm run build`, then `npm run release -- --version-type major --comment "Cart, checkout, thank-you, orders, paid-order event"`. (check: the release prints the live URL; `/cart` loads live)
- [ ] 12. Live revenue event: you mark the test order paid in the dashboard. (check: Dev Center Webhooks logs show `SUCCESS`, which you confirm; the `order_paid` event appears in PostHog with `revenue` and `currency`, through the PostHog MCP if authorized, else your screenshot) *(result: skipped by your choice; the payload builder was unit-tested)*
- [x] 13. Delete `KIXTEST10`; archive the test orders if the API allows. Close out: Result, index, proposed AGENTS.md edits.

## Files

- Create:
  - `src/pages/cart.astro`, `src/pages/thank-you.astro`
  - `src/components/cart/CartView.tsx`, `CartLine.tsx`, `OrderSummary.tsx`, `PromoCode.tsx`, `CartPerks.tsx`
  - `src/components/orders/OrderLines.astro` (shared by thank-you and account)
  - `src/server/cart-data.ts`, `src/server/order-data.ts` (thank-you), `src/server/member-orders.ts`
  - `src/wix/storefront/checkout.ts`
  - `src/lib/design-code.ts` (parse the line text into code and parts)
  - `src/scripts/cart-badge.ts`, `src/scripts/cart-tracking.ts`
  - The event extension files from `wix generate`, plus `src/extensions.ts` registration and a pure `order-paid-payload.ts`
- Change:
  - `src/wix/storefront/types.ts`, `cart-core.ts` (additive `customTexts`)
  - `src/components/site/Header.astro` (badge)
  - `src/components/ui/react/QuantityStepper.tsx` (controlled), the icon registries and `icon-config.ts`
  - `src/scripts/analytics.ts` (events)
  - `src/pages/account.astro` (Orders card)
  - `src/styles/site.css` (cart, thank-you and orders layout), `src/styles/global.css` (only if a size token is needed)
  - `src/pages/design-system/index.astro`
  - `prompts/README.md`

## Acceptance criteria

- WHEN a shopper opens `/cart` with items, THE SITE SHALL list each line with photo, name, colorway, size, price (struck compare-at when discounted), a quantity stepper and Remove, and show totals from Wix's cart estimate.
- WHEN a line carries a Design code, THE SITE SHALL show "Custom design · <code>" and its part colors on the cart, thank-you page and account orders.
- WHEN the cart is empty, THE SITE SHALL show the empty state with a shop link and no checkout.
- WHEN a shopper applies a valid code, THE SITE SHALL show "<CODE> applied!" and the discount row; WHEN the code is invalid, THE SITE SHALL show the kit's coupon error and keep the totals.
- WHEN a shopper presses Checkout, THE SITE SHALL send them to Wix's hosted checkout through a redirect session, and WHEN they complete it, Wix SHALL return them to `/thank-you?orderId=…`, which shows the order number, lines and totals, and never a name, email or address.
- WHEN a shopper abandons checkout, THE SITE SHALL bring them back to `/cart`.
- WHEN `/thank-you` gets an unknown, malformed or older-than-24-hours order id (not the member's own), THE SITE SHALL show "We couldn't show that order".
- WHEN a member opens `/account`, THE SITE SHALL list their 10 most recent orders with number, date, status, total and lines; with none, an empty state.
- WHEN an order's payment status changes to PAID, THE SITE SHALL send exactly one `order_paid` event to PostHog with `revenue` (the order total) and `currency`, keyed to the member id or to an anonymous order id, without personal data.
- THE header bag SHALL show the cart's item count on every page once the cart loads, hidden at 0.
- THE cart SHALL show Shipping as "Calculated at checkout" and only the Secure Checkout perk while `memberPerksConfirmed` is false.

## Verification

- `npm run check` and `npm run build` output.
- CDP runs (Node 24, real key events, the `HeadlessChrome` user agent overridden), steps 2, 4–8: logged assertions for each.
- Screenshots of `/cart` (with items, applied coupon, custom design line, empty, loading, error) at 1440 and 390, beside the design, with a difference list per pass. Also `/thank-you` (found and not found) and the `/account` Orders card at both widths.
- Response headers of `/thank-you` (`Cache-Control: private, no-store`).
- `sendBeacon` payload dump showing the browser events and properties.
- The order list in the Wix dashboard (`ecom-platform/orders-list`) showing the test orders, and Dev Center Webhooks logs `SUCCESS` (you confirm).
- PostHog: the `order_paid` event with `revenue` and `currency` (MCP query if authorized; else your screenshot).
- Release output with the live URL.

## Risks and open questions

- **Payments:** checkout can only place an order once a payment method exists. If none is connected, you enable **manual payments** first (You need to). Until then, shoppers see "We can't accept online payments…".
- **Order scope:** the elevated order reads and the event need the project app's Read Orders permission. If `searchOrders` or `getOrder` returns 403, you add "Read Orders" under the app's Permissions in Dev Center and re-approve.
- **Duplicate deliveries:** Wix may deliver an event more than once. Without a documented PostHog dedup field, a repeated PAID delivery could count revenue twice. The handler only sends on the change to PAID, which limits this.
- **Initial cart load errors** show as an empty cart (kit `fetchCart` behavior). The badge and the cart can't tell "failed" from "empty" without changing kit logic.
- **Guest thank-you pages:** anyone holding an order link can see that order's items and totals for 24 hours. The page has no personal data, isn't indexed and sends no referrer.
- **Live test orders:** they stay in the store's order list (Wix can't delete orders). The coupon is deleted after the test.
- **Release:** a major release of the live site; nothing else changes in Wix. No Wix AI credits, no money.
- **PostHog MCP isn't authorized in this session.** Verifying the event in PostHog needs it, or your screenshot.

## Result

**Shipped and released (major).** Live: https://headless-ryngfifbmrx-danieljoshuasaar-1410.wix-site-host.com
- **`/cart`** follows the design: lines with photo tiles, colorway, size, any custom design code with its colors, quantity steppers, Remove, struck prices, totals from Wix's estimate, a promo code card, Secure Checkout, and "You might also like" from the first line's sport, then Popular. It has loading, empty and error states. The header bag shows the item count on every page.
- **Checkout** goes to Wix's hosted checkout through our `checkout.ts`. It returns to `/thank-you?orderId=` after an order and to `/cart` when abandoned.
- **`/thank-you`** shows the order number, lines and totals: for 24 hours, or always for the member's own order. It has no personal data, sends `private, no-store` and `no-referrer`, and tracks `checkout_completed`.
- **`/account`** has an Orders card: the 10 most recent, read with elevation only after `requireMember`, filtered to that member.
- **Backend event** `orders.onOrderPaymentStatusUpdated` sends one PostHog `order_paid` (revenue = order total, plus `currency`) on the change to PAID. A member's order uses their member id as `distinct_id`; a guest's uses `order_<id>` with no person profile.
- **Design code field:** already on 12/12 products (FREE_TEXT, 500, optional); re-checked read-only, nothing written.

**Differed from the plan:**
- **No live order.** No payment method is connected, so Wix's checkout says "We can't accept online payments". You chose to skip live order tests, so the thank-you return, the signed-in Orders card, `checkout_started`/`checkout_completed` and the PostHog event are built but unverified.
- **Coupons are item-scope in Wix.** A store coupon is a `LINE_ITEM` discount: the line price drops and the subtotal is already after it. Instead of a "Discount −$50" row (which would look like a second deduction), the cart shows "You saved $X (coupon name)" under the total, from a new additive `Cart.itemDiscounts`. With 2 lines, `KIXTEST10` discounted only one ($13.90 of $139); Wix's rule, shown as Wix computes it.
- **More additive kit fields than planned:** `CartLine.productId` and `Cart.itemDiscounts` beside `CartLine.customTexts`. Wix returns no product URL for a headless line, so the server maps ids to our slugs.
- **Extension config:** `astro:env` doesn't resolve in the extension's separate build; the event reads `process.env` (the Wix env values).
- **`wix generate` added `@wix/crm`** for its sample handler; reverted (not used).
- **Not in the plan:** a `caps` variant for `SectionHeader` (the cart design's uppercase "YOU MIGHT ALSO LIKE / VIEW ALL →"), an `Input` React twin, `caps` on the Button twin, and a one-time retry in the Photo twin.
- **Checkout button** is our 48px button (the image's is ~54px); not a new token.
- **Design differences** (1440, estimated from the image): no Shop Pay or "OR" (another company's product); Shipping reads "Calculated at checkout", not FREE; a Tax row from the estimate (the design has none); only Secure Checkout of the 3 perks; no stars on recommendations; "Continue shopping" sits on the item-count line, not mid-title; the nav says MEMBERSHIP; product names, photos and prices are catalog data.

**Lessons:**
- Wix's image service can fail the first request for a new transform size, and Chrome blocks that response as `ERR_BLOCKED_BY_ORB`. A retry with a query string (which Wix ignores) loads it.
- `cartErrorMessage` passes Wix error bodies through as JSON text (`INVALID_COUPON_CODE` isn't in its table): parse `details.applicationError.code`.
- Wix event extensions in `@wix/astro` are bundled separately: no `astro:env`; read `process.env`.
- PostHog autocapture records `aria-label` and element text. A label carrying shopper-typed text (a coupon code) leaks it; use `ph-no-capture`.
- The `wixSession` cookie has no `maxAge`, so each fresh headless Chrome launch is a new visitor with an empty cart: fill and test in one session.
- In CDP tests, an `evaluate` that returns a DOM node gives an empty value; coerce with `!!`.
- A stepper that moves before the server confirms must remount after a failure, or it shows an unconfirmed quantity.

**One-pass prompt:** "Build /cart from the design on the kit's useCart: lines (photo tile, colorway, size, the Design code from modifierGroups, stepper, remove), summary from the estimate (shipping 'calculated at checkout'; store coupons are item-scope, so show 'You saved' instead of a discount row), promo code with plain copy for INVALID_COUPON_CODE, Secure Checkout only, recommendations from the first line's sport. Checkout through our own redirect session returning to /thank-you (order number, lines, totals; <24h or the member's own; no personal data; no-store). Account Orders via elevated searchOrders filtered to the verified member. A backend event on payment status → PAID posting order_paid (revenue, currency, member id or anonymous order id) to PostHog's /i/v0/e/ with the token from process.env. Header bag count. Turn on manual payments first so a test order can be placed."
