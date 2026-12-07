# 08 · Product page: gallery, color and size pickers, add to cart, details and recommendations

Status: done

<!-- review → approved → done, or dropped. Only the user approves. -->

**Request:** "Build the product page from the attached design using real Wix data from the storefront part of the wix headless kit skill. Include the photo gallery, color and size pickers, add to cart, the detail sections and recommendations. Show the 3D button and the 3D View thumbnail but keep them disabled for now. Track product views and adds to cart with the PostHog instrument product analytics skill." (image: the product design, `prompts/prompt-assets/wix-details.png`, 866 × 1815)

## Goal

A shopper opens `/products/<slug>` from any product card, home row or explore grid, and sees the design's product page on live Wix Stores data:
- a gallery with the main photo, a thumbnail column, prev/next arrows, a full-screen view, and a disabled "3D" button and "3D View" thumbnail;
- the gender label ("Men's Shoe"), the name, the price with the struck price and "N% OFF" badge when on sale, and a short description;
- color swatches that swap the photo, and a size grid;
- Add to Cart, which puts the chosen variant into the real Wix cart and confirms inline;
- About This Product (description and feature bullets) and Product Details (colorway, material, care);
- You Might Also Like: four products from the same sport, then the same gender.

PostHog receives `product_viewed` once per load, `product_added_to_cart` after Wix accepts the add, and `product_clicked` from the recommendations, with no personal data.

## Out of scope

- The 3D viewer itself: the button and thumbnail render disabled. *(You asked.)*
- The cart page, cart drawer, header bag count and checkout. *(You chose inline confirmation; they come with the cart plan.)*
- Everything with no data source. *(You chose to leave them all out.)* That means:
  - stars, review count and Customer Reviews;
  - the wishlist heart;
  - the Free Shipping / Easy Returns / Secure Checkout strip;
  - Fit & Sizing and both Size Guide links;
  - the Shipping & Returns block;
  - the Style, Origin and SKU rows (the catalog has none; SKU shows only if a variant ever has one).
- The "Design code" text field: it is optional, and the customizer plan fills it.
- Quantity stepper (the design has none; quantity is 1), notify-me (stock is untracked).
- Breadcrumbs: the design shows none.
- PostHog insights or dashboards (the PostHog MCP isn't authorized; see Risks). Releasing.

## Decisions

- **Scale: design-system sizes, layout stretches.** *(You chose, as on home and explore.)* The image's Add to Cart is 48px tall, like our button, so 1 image px = 1 CSS px for type and controls. The gallery column stretches to fill the 1440 container.
- **Route `/products/[slug]`, the kit's skeleton exactly:** `wixMetadata` with `productPageMetadata` (checked in `@wix/essentials`: `wix.stores.sub_pages.product`, `STORES.PRODUCT.SLUG`), `loadSEOTagsServiceConfig` with `STORES_PRODUCT`, `<SEO.Tags slot="seo-tags">`. An unknown slug returns a real 404. Page surface white (`surface="card"`, as explore).
- **One island, `ProductView.tsx`, on the kit's `useProductDetail`.** It holds the gallery, the buy column, About This Product and Product Details, because the Colorway row and the photo follow the color pick. Recommendations are server-rendered Astro below it. Selection, variant resolution, `canAdd` and the add itself all go through the hook; no variant logic of our own.
- **Our selectors, not the kit's `OptionPicker`.** Our `ColorSelector` and `SizeSelector` React twins already match the design; `OptionPicker` brings a quantity stepper, modifier fields and styles the design doesn't have. Same override as plan 07's `FilterPanel` (AGENTS.md: designs win). The island still renders the hook's states: `blockedReason`, `error`, `isPreorder` ("Pre-order" label), and disabled choices (`inStock: false` or `exists: false`).
- **The color in the main photo starts picked; the size starts empty.** The design shows "Color: Sail / University Red" picked, and the main photo is one colorway, so the label, swatch and photo agree from the first paint. The kit starts with nothing picked, so that a buyer can't miss a default. Here the default is visible three times over, and size, the choice that matters for fit, stays empty. The server HTML renders that swatch checked. On hydration the island calls `selectOption(color, mainColorway)` once, so nothing visibly changes. The main colorway is the color choice whose `imageUrl` equals `gallery[0]` (else the first choice).
- **Add to Cart looks enabled, as drawn, but only adds when `canAdd`.** Pressing it with no size shows the hook's `blockedReason` ("Choose Size") under the Size heading and moves focus to the first size. While `adding`, the button shows "Adding…" and is disabled. On success a `role="status"` line reads "Added to your bag." and clears on the next pick. A refused add shows the kit's message in an error `Alert`. The cart store also sets its `open` flag; nothing renders it yet.
- **Price block.** It shows `d.price` with ".00" dropped, as the cards do. Once a variant resolves it is that variant's price; before that it is the product's single price, since every Kix variant costs the same. The struck `d.compareAtPrice` and an "N% OFF" `Badge tone="sale"` (computed from the two real prices) show when present. The kit discourages computed percents, but the cards already show them (plan 06's flag, kept). If you turn the badge off later, it goes off in both places.
- **Gender label** from the product's categories: Men → "Men's Shoe", Women → "Women's Shoe", Kids → "Kids' Shoe". It is omitted when the product is in none. Every Kix product is in exactly one. The header marks that gender's nav item current, as the design's black MEN does.
- **Descriptions.** Every product's description has two paragraphs. The buy column shows the first, as the design's short text. About This Product shows the rest, or nothing when there is only one, so no sentence appears twice. The server splits `descriptionHtml` on `</p>` and renders it as HTML (the owner's content, as the kit says).
- **About This Product bullets** are the "Features" info section's paragraphs (4 per product), shown as text. The design gives each bullet its own icon (layers, shield, waves, grid). Nothing says which icon fits which feature, so every bullet gets the same Lucide `check`.
- **Product Details** shows only rows with data:
  - Colorway: the picked color's name, live;
  - Material: the "Materials" section, as text;
  - Product Care: the "Care" section, as text;
  - SKU: only when the resolved variant has one.

  With Fit & Sizing and Shipping gone, the table sits in the left half on desktop, under the About text column.
- **Gallery.**
  - The catalog has one photo per colorway, so a product has 2 thumbnails plus "3D View", where the design shows six views.
  - The main photo is `d.imageUrl` (the picked color's photo) until the shopper clicks a thumbnail or an arrow. Picking a color again re-syncs it.
  - Thumbnail labels are hidden visually and read as the colorway's name, found by matching `gallery[i]` to a color choice's `imageUrl`, else "Photo i of n".
  - The arrows step through the photos and wrap around. They're hidden when there is one photo.
  - The full-screen button opens the current photo in a native `<dialog>` (`showModal`: Escape closes it and focus returns to the button). The dialog gets `margin: auto` back, because of the preflight gotcha.
  - The "3D" button is a real `<button disabled>` with Lucide `box`. The "3D View" thumbnail is a disabled radio with the same icon inside its tile. Both carry "3D view isn't available yet" for screen readers and as a tooltip.
- **ThumbnailStrip grows a vertical variant.** It gets `orientation="vertical"` (labels hidden visually), item fields `disabled` and `icon` (an icon tile instead of a photo), and a new React twin. Both go on the design-system sheet and the twins page. The sheet's existing horizontal strip is unchanged.
- **You Might Also Like.** Up to 4 products, current one excluded: first the product's sport category (Lifestyle, Running…), then its gender category, then the whole shop, de-duplicated. The server runs both category searches in parallel and runs the shop search only if still under 4 (each search is 2 sub-requests). It reuses home's `ProductRow` (`size="md"`, 4-up, 2 columns on phones) with tiles mint, peach, lavender and lilac, as drawn. "View All" goes to `/category/<sport-slug>`. If no products are found, the section isn't rendered. `ProductRow`'s `list` prop widens to `ProductList`.
- **Phones (390px).** Header as elsewhere, then:
  1. the main photo as a bounded band (`max-height: 45vh`, photo contained), with arrows, full-screen and 3D on it;
  2. the thumbnails as a horizontal row under it;
  3. label, name, price, color, sizes (5 columns, fits 390), Add to Cart;
  4. the short description after the button (kit: name, price, first choice and button in the first screen);
  5. About, then Details, stacked;
  6. recommendations in 2 columns.

  From 768px the gallery and buy column sit side by side, with the thumbnails in a row. From 1024px it's the design's three columns: thumbnails, photo, buy column.
- **States.** Unknown slug → 404 (no shell). The server render is complete, with no loading state, since `initial` is always passed. Add errors → `Alert`. A recommendations read that fails is caught and logged without shopper data, and the section is omitted. The page never shows a fake product.
- **Events** (added to `EventMap` first; all values are catalog data, nothing typed, no personal data):

  | Event | When | Properties |
  |---|---|---|
  | `product_viewed` | Once per page load, on hydration | `product_id`, `product_slug`, `product_name`, `category_slug` (sport, or null), `price` (number, the cheapest variant's `priceAmount`), `on_sale` |
  | `product_added_to_cart` | After `add()` resolves (Wix accepted the line); never on a blocked press or a refusal | the same plus `variant_id`, `color`, `size` (choice names), `quantity` |
  | `product_clicked` | A recommendation card or its bag link (existing event) | unchanged shape; `list` gains `recommended` |

  The PostHog skill (`posthog:instrument-product-analytics`) isn't installed in this session and the PostHog MCP isn't authorized. As in plans 06–07, I follow PostHog's JS docs (`capture` through our `track()` wrapper) and verify by decoding captured payloads in headless Chrome. No `currency` property: `ProductDetail` carries no currency code, and the store is USD only.
- **Commits stage named paths only;** `prompts/prompt-assets/` stays out unless you say otherwise.

## Context

- Skills: `wix:wix-headless-kit` 1.42.1 `SKILL.md` and `storefront/INSTRUCTIONS.md`. I read the PDP skeleton, the `useProductDetail` and `useCart` contracts, the "What a complete storefront shows" product-page defaults and the hard rules. The PostHog plugin skill isn't available here.
- Kit code read: `src/wix/storefront/product-detail-store.ts` (empty start selections, `imageUrl` from the last pick, `blockedReason` order, `add()` → `cart-store.addLine`, which sets `open`), `src/hooks/storefront/useProductDetail.ts`, `types.ts` (`ProductDetail`, `OptionChoice.imageUrl`, `ProductVariant.priceAmount/sku`), `catalog.ts` (`fetchProductBySlug` returns null on any error; `searchCatalog` runs search plus count), `cart-store.ts`.
- Our code read: `Header.astro` (`current`), `Layout.astro` (`seo-tags` slot), `ColorSelector`/`SizeSelector`/`ThumbnailStrip` (Astro and React), `react/ProductCard.tsx` (percent badge), `react/Button.tsx`, `react/IconButton.tsx` (`round` variant), `Badge` (`sale` tone uses `--color-brand-strong` on `--color-sale-tint`, made for this badge), `home/ProductRow.astro`, `scripts/analytics.ts`, `scripts/product-tracking.ts`, `components/posthog.astro` (`defaults: '2026-08-30'`), `global.css` tokens.
- Data: `.seed/kix-catalog/products/*/product.json`. Every product has 2 colorways with one photo each, 10 sizes (Mini Court has 7, "1Y"…), a 2-paragraph description, Features (4 paragraphs), Materials and Care sections, an optional "Design code" field (max 20) and one gender category. Plan 05's smoke test showed Meridian Premium at $159, was $185, with linked color photos.
- Versions: `astro` 5.18.2, `@wix/astro` 2.75.5, React 18.3.1, `@wix/essentials` 1.0.15, `@wix/seo` 1.0.119. Lucide names checked: `box`, `maximize`, `chevron-left`, `chevron-right`, `check`, `shopping-bag`, `x`.
- Builds on plans 01 (primitives), 05 (data map "Product page" rows), 06 (cards, events, PostHog privacy), 07 (island patterns, `product-tracking.ts`).

## Approach

1. **Server** (`src/server/product-data.ts`, one function):
   - Wave 1, in parallel: `fetchProductBySlug` (1 sub-request), `loadSEOTagsServiceConfig` (1), `fetchCategories` (2).
   - Wave 2: the sport and gender searches (2 each), then the shop search only if needed (2).

   That's at most 10 sub-requests. It returns the product, SEO config, gender label and nav href, sport category, the split description, features, material and care text, and recommendations. If the product is null, the page answers 404. A failed wave 2 is logged without shopper data, and the page renders without recommendations.
2. **Page** (`src/pages/products/[slug].astro`): the kit's SEO frontmatter, `Layout surface="card"`, `Header current={genderHref}`, `<ProductView client:load …/>`, the recommendations `ProductRow`, the footer, and a small script that hands recommendation clicks to `trackProductClick`.
3. **Island** (`src/components/product/ProductView.tsx`): calls `useProductDetail({ initial })` first, then renders. It holds the gallery state (shown photo index, dialog), the "added" flag and the guidance flag. `useProductTracking` sends the two events.
4. **Primitives:** `ThumbnailStrip` vertical, disabled and icon items, in Astro and React. Styles in `global.css`; page layout in `site.css`.

New tokens (proposed, estimated from the image):
- `--size-thumb-rail: 4.625rem` (thumb column width, ≈74px);
- `--size-gallery-max: 40rem` (main photo height cap at desktop, so Add to Cart stays in the first screen at 1440×900).

Colors come from existing tokens: the photo tile is `--color-tile-cream`, the arrow buttons use `icon-btn-round`, and the badge uses `badge-sale`.

## Steps

- [x] 1. Add this plan to `prompts/README.md`. (check: index lists 08 as `review`, then `approved`)
- [x] 2. `ThumbnailStrip` vertical variant, `disabled` and `icon` items, React twin; sheet and twins entries; tokens. (check: `npm run check`; CDP measures the Astro and React vertical strips at the same box sizes; the 3D thumb's input is disabled and can't be checked by click or arrow keys)
  - *(result)* `npm run check` 0 errors (132 files). CDP on `/design-system/twins`: both rails 74×251, each thumb 68×76; the 3D input is disabled in both. In the React twin a click on "front" commits it, a click on 3D changes nothing, and ArrowDown twice from "side" goes to front and wraps back to side, skipping 3D. Icons `box` and `maximize` were added to the three registries. The sheet shows the rail under the horizontal strip.
- [x] 3. `src/server/product-data.ts`, `src/pages/products/[slug].astro` (kit SEO pieces, header current, recommendations row), with a stub island that renders the name. (check: `npm run check`; `curl` on dev: `/products/kix-meridian-premium` 200, name and "$159" in the HTML, the Women nav item has `aria-current`, 4 recommendation names in the HTML without Meridian; `/products/nope` 404)
  - *(result)* `npm run check` 0 errors (135 files). `curl` on dev: `/products/kix-meridian-premium` 200, `<h1>Kix Meridian Premium</h1>`, $159.00 and $185.00 in the HTML, "Women's Shoe", the Women nav item `aria-current="page"`; recommendations Orbit High, Mini Court, Court 1 Retro (Lifestyle) then Tempo Run (women's), without Meridian. `/products/nope` 404. Two `<title>`s as on every page (ours plus Wix's injected one). The live product's breadcrumbs are just "All Products" (the seeded main category), which supports leaving them out.
- [x] 4. `ProductView`: gallery (thumbs, arrows, full-screen dialog, disabled 3D button and thumb, photo follows color), buy column (label, name, price, struck price, badge, short description, color, sizes, Add to Cart with guidance, confirmation, error), About This Product and Product Details. (check, on CDP:
  - the first paint has the main colorway checked and the photo matching;
  - picking the other color swaps the photo, the checked thumbnail and the Colorway row;
  - Add to Cart with no size shows "Choose Size", focuses size 1 and sends no cart request;
  - after picking a size, Add to Cart sends Wix's add-to-cart request, whose response holds a line for that product with the color and size, and "Added to your bag." appears;
  - the full-screen dialog opens, closes on Escape and returns focus;
  - the 3D button and thumbnail stay disabled;
  - a blocked cart request shows the error Alert)
  - *(result)* CDP on `/products/kix-meridian-premium`:
    - the server HTML has Sail / Black checked and the photo alt "in Sail / Black";
    - after hydration the color, photo, thumb 0 and the Colorway row agree;
    - White / Sage swaps the photo, the thumb (1), the label and the Colorway row;
    - the next arrow shows photo 0 again while the color stays White / Sage;
    - Add to Cart with no size shows "Choose Size", focuses size 5 and sends 0 cart requests;
    - with size 8, Wix's `POST /ecom/v2/carts/current/add-line-items` answers with one IN_STOCK line: Kix Meridian Premium, variant `aef87798…` (White / Sage, 8), quantity 1, and "Added to your bag." shows;
    - the full-screen dialog opens, closes on Escape and returns focus to its button;
    - the 3D button and thumb are disabled, and clicking the thumb changes nothing;
    - with add-line-items blocked, the kit's error was the SDK's "System error occurred: {}", so the island now shows "We couldn't add this to your bag. Check your connection and try again." for transport failures and keeps the kit's refusal copy as is.

    Design-led changes found on the way: the photo fills its tile (`object-fit: cover`; catalog photos are squares on flat backdrops), the height cap went from 40rem to 44rem so the shoe's shadow isn't cropped, the full-screen button is hidden when there's no photo, and a `--color-scrim` token backs the dialog. Court 1 Retro (no photos) shows the placeholder with no arrows.
- [x] 5. Events: `EventMap` (`product_viewed`, `product_added_to_cart`, `recommended` list), `useProductTracking`, recommendation click script. (check: `npm run check`; CDP with the UA override and the `sendBeacon` wrapper. Load → one `product_viewed`. A blocked press → nothing. An add → one `product_added_to_cart` with color, size and variant id. A recommendation click → `product_clicked` with `list: recommended`. No payload carries a URL query or personal data. Home and explore click events are still sent)
  - *(result)* Decoded PostHog `sendBeacon` batches (UA overridden), in order:
    - load: `product_viewed` {kix-meridian-premium, category lifestyle, price 159, on_sale true};
    - blocked press: none;
    - add with size 9: `product_added_to_cart` {variant `1c6ee8c0…`, color "Sail / Black", size "9", quantity 1, price 159};
    - recommendation click: `product_clicked` {kix-orbit-high, list recommended, position 1};
    - home and explore regression: `product_clicked` with lists new_arrivals and category.

    One view and one add in all. No URL with a query and no email-like string in any payload. `npm run check` 0 errors (137 files).
- [x] 6. Design check at 1440 and 390 (screenshots of `/products/kix-court-1-retro`, a men's high-top like the design's, and `/products/kix-meridian-premium` for the sale price), compare with the design, list every difference, fix, repeat. (check: the remaining differences are only the listed ones)
  - *(result)* Pass 1 at 390: Add to Cart ended at y≈920, below the first screen. Fixed: the phone photo band is 38vh (not 45vh), the thumbnail row 3rem, and the buy column's gaps are tighter below 48rem. Pass 2: Add to Cart ends at y=813 of 844 on Summit High, Meridian Premium, Mini Court (kids sizes) and Strap High LX, with no sideways scroll. 1440 is unchanged: Add to Cart at y=532 and the photo ends at 788, inside 900. (Court 1 Retro shows the placeholder because its photos were withheld, so Summit High stood in for the design's men's high-top.) Remaining differences, estimated from the image unless noted:
    - Brand marks, product names, prices and photos are Kix catalog data.
    - The photo tile is wider than tall (the layout stretches to 1440, your scale choice); the design's is portrait.
    - 2 photo thumbnails plus 3D View, not six views (one photo per colorway).
    - Left out (your choice): stars and review count, wishlist heart, the policy strip, Fit & Sizing, Size Guide, Shipping & Returns and Customer Reviews; Product Details has no Style, Origin or SKU rows.
    - Every feature bullet uses the same check icon instead of four different icons.
    - The disabled 3D button uses the primitive's disabled style (gray fill, white text) rather than the drawn white pill.
    - Size boxes are the sheet's 32px, not the drawn ≈36px.
    - The title fits one line, because the buy column is wider (24rem) than the image's 283px.
    - The recommendation cards have no stars, and sale cards show the struck price and percent badge (plan 06).
- [x] 7. `npm run build`. (check: passes; output shown)
  - *(result)* Exit 0; `astro check` 137 files, 0 errors, 0 warnings. `ProductView` is 53.8 kB (12 kB gzip), plus the Wix SDK chunk it shares with explore.
- [x] 8. Close-out: Result, status, index, proposed AGENTS.md edits.

## Files

- Create: `prompts/08-product-page.md`; `src/pages/products/[slug].astro`; `src/server/product-data.ts`; `src/components/product/ProductView.tsx`, `src/components/product/useProductTracking.ts`; `src/components/ui/react/ThumbnailStrip.tsx`
- Change: `src/components/ui/ThumbnailStrip.astro` (vertical, disabled, icon), `src/components/home/ProductRow.astro` (`list` type), `src/scripts/analytics.ts` (events, `recommended`), `src/scripts/product-tracking.ts` (list), `src/styles/global.css` (tokens, thumb variants, dialog), `src/styles/site.css` (product layout), `src/pages/design-system/{index,twins}.astro`, `src/components/ui/react/TwinsDemo.tsx`, `src/data/mock.ts` (sheet sample for the vertical strip, if needed), `prompts/README.md`
- Wix: nothing written. Adding to the cart during tests creates visitor carts, which Wix keeps as abandoned carts.

## Acceptance criteria

- WHEN a shopper opens `/products/<slug>` for any of the 12 products, THE SITE SHALL show its live name, price (with struck price and percent badge when on sale), gender label, colors, sizes, description, features, material and care from Wix, with the name and price in the server HTML.
- WHEN the slug matches no product, THE SITE SHALL answer 404.
- WHEN a shopper picks a color, THE SITE SHALL show that colorway's photo and name.
- WHEN a shopper presses Add to Cart without a size, THE SITE SHALL say "Choose Size" and add nothing; WITH a size, THE SITE SHALL add that exact variant to the Wix cart and confirm inline, or show Wix's refusal.
- The 3D button and 3D View thumbnail SHALL render disabled.
- THE SITE SHALL show up to four other products from the same sport, then gender, linking to their pages.
- WHEN a product page loads, or an add succeeds, THE SITE SHALL send `product_viewed` or `product_added_to_cart` once, with no personal data or URL query.
- The page at 1440 and 390 matches the design apart from the listed differences.

## Verification

- `npm run check` and `npm run build` output.
- The `curl` checks from step 3 (status codes, names and prices in HTML, `aria-current`).
- The CDP log from step 4 (the selection, the guidance, the add-to-cart response's line with color and size, the dialog focus) and from step 5 (decoded event names and properties, trimmed).
- Screenshots at 1440 and 390 with the difference list; the twins page measurement.

## Risks and open questions

- **A Wix outage reads as 404.** The kit's `fetchProductBySlug` returns null on any error, so a failed read is indistinguishable from an unknown slug. I keep the kit's behavior and note it rather than change the data layer.
- **Pre-picking the color** departs from the kit's empty-selection default (reasoned above). Size, the choice that decides fit, still starts empty.
- **The percent badge** stays computed (plan 06's flag); the kit discourages it.
- **No cart UI yet:** a shopper can add but can't see the bag or check out until the cart plan.
- **Phones:** the kit wants the button in the first screen at 390px. The 45vh photo band, name, price, color and two rows of sizes may push it just below an 844px-tall screen. Step 6 measures it and tightens the band if needed.
- **PostHog:** the MCP isn't authorized, so no insights get built and capture is verified from payloads only. Authorize it (`/mcp` in an interactive session) if you want a view-to-add funnel next.
- No Wix AI credits, no new dependency, no new service.

## Result

**Shipped.** `/products/<slug>` renders the product design on live Wix Stores data, using the kit's SEO pieces (`productPageMetadata`, owner-editable tags) and a real 404 for unknown slugs. One island on `useProductDetail` holds:
- the gallery: a vertical thumbnail rail (a row on phones), arrows, a full-screen `<dialog>`, and a disabled 3D button and "3D View" thumbnail;
- the buy column: gender label, name, price with struck price and % OFF badge, short description, color swatches that swap the photo, sizes, Add to Cart that guides ("Choose Size") or adds the exact variant to the Wix cart and confirms inline;
- About This Product, and Product Details with only the rows that have data.

"You Might Also Like" is server-rendered: up to 4 products, same sport first, then same gender, then the shop. The header marks the product's gender. PostHog receives `product_viewed` once per load, `product_added_to_cart` after Wix accepts the line, and `product_clicked` with `list: recommended`. `ThumbnailStrip` gained a vertical variant with icon and disabled items (Astro and React, on the sheet and twins page). Nothing released.

**Differed from the plan:**
- The photo fills its tile (`object-fit: cover`) and the desktop height cap is 44rem, not 40rem. Catalog photos are squares on flat backdrops, and the contained photo left cream bands at the sides.
- Phones needed a tighter first screen: a 38vh photo band (not 45vh), a 3rem thumbnail row and smaller gaps. Add to Cart now ends at y=813 of 844.
- Transport failures show "We couldn't add this to your bag. Check your connection and try again." The kit passes the SDK's raw "System error occurred: {}" through; its refusal copy is kept as is.
- New token `--color-scrim` (the full-screen backdrop), beside the two proposed ones.
- The full-screen button is hidden when a product has no photo (Court 1 Retro).
- Steps 4 and 5 were committed together, because the island needs the event types to compile. They were checked separately.

**Lessons:**
- The kit's `cartErrorMessage` maps Wix refusal codes to buyer copy but passes transport errors through raw. A surface that shows `error` needs its own fallback for those.
- Wix Cart V2's add-line-items response is the whole cart. The added line is at `lineItems[].source.catalogReference` (`catalogItemId`, `options.variantId`, `options.options`), with `quantityInfo.confirmedQuantity` and `status`. That's the evidence that the right variant landed.
- Our React `IconButton` twin doesn't forward refs. To return focus after a dialog, remember `document.activeElement` when opening it.
- Islands don't hydrate for a few seconds after a dev server (re)start while Vite re-optimizes deps. Wait for `astro-island` to lose `ssr` before driving a test.
- Seeded products' `breadcrumbs` read just "All Products" (their main category).

**One-pass prompt:** "Build /products/[slug] from the product design on the kit's useProductDetail, with the kit's SEO pieces and a 404. Use our ColorSelector/SizeSelector and a vertical ThumbnailStrip (add icon and disabled items) with a disabled 3D View thumb and 3D button. Pre-pick the colorway in the main photo, never the size. Add to Cart shows blockedReason until canAdd, then adds and confirms inline; show plain copy for transport errors. The photo covers its tile, capped at 44rem; on phones a 38vh band so Add to Cart fits 390×844. About = second description paragraph + Features bullets; Details = colorway, materials, care. Recommendations: sport, then gender, then shop, 4 max. Events: product_viewed on hydration, product_added_to_cart after add resolves, product_clicked list recommended. Leave out reviews, wishlist, policies and size guide."
