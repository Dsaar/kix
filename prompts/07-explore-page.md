# 07 · Explore page: category pages with filters, search and tracking

Status: done

<!-- review → approved → done, or dropped. Only the user approves. -->

**Request:** "Build the explore page from the attached design using real Wix data from the storefront part of the wix headless kit skill. Include the category list with counts, price and color filters, search and product grid, and keep the chosen filters in the page address so a filtered view can be shared. Track browsing and filtering with the PostHog instrument product analytics skill." (image: the explore design, `prompts/prompt-assets/wix-explore.png`, 1055 × 1491)

## Goal

A shopper opens `/category/<slug>` (from the header's Men / Women / Kids, home's category tiles and "View All" links, or the sidebar) or `/shop` (all sneakers) and sees the design's explore page on live Wix Stores data. The page has a heading with the live count ("4 Lifestyle sneakers"), a sidebar listing the five sports with their product counts, and a price range slider and color-family swatches under "Filter". A search box sits beside the heading, and the 3-column grid uses our product card. Every filter runs on Wix across the whole category, and the URL keeps it (`?min=&max=&q=&choice=…`), so a copied link opens the same filtered view, already filtered in the server-rendered HTML. PostHog receives list views, filter changes (after results arrive, with the result count), load-more and product clicks, with no typed text.

## Out of scope

- Product pages (`/products/<slug>`), cart, `/customize`, `/membership`: still 404 until their plans. The card's bag link opens the product page (plan 06 decision).
- Combining gender and sport on one page (`?gender=`). *(You chose one category per page.)*
- Sort control, size filter, in-stock filter: the design shows none. The kit's store supports them, so each is a small later change.
- Stars and review counts (no reviews source; plan 01).
- PostHog insights or dashboards: the PostHog MCP isn't authorized in this session (see Risks).
- Releasing.

## Decisions

- **Routes: `/category/[slug]` and `/shop`, one island.** *(You chose one category per page.)* Following the kit's skeletons, `/category/[slug]` carries the kit's owner-editable SEO pieces exactly (`wixMetadata`, `loadSEOTagsServiceConfig`, `<SEO.Tags>`, with `STORES_SUB_CATEGORY` for a child category). An unknown or hidden slug returns a real 404, never all products. `/shop` is the same island with no category ("12 sneakers"); the sidebar's "Sneakers" heading links to it. All 11 categories get pages, including Men/Women/Kids/New Arrivals/Popular/Sports.
- **Header nav:** Men / Women / Kids change from `/men` etc. to `/category/men|women|kids`, and the current one gets `aria-current` (the design's black MEN). On sport pages no nav item is active. Customize and Membership are unchanged (the design's "MEMBERS" is our existing "Membership" label).
- **Sidebar categories = the five children of Sports, by `index`, with `productCount`** (Wix's `itemCounter`), linking to `/category/<slug>`. The current one gets the design's ink bar and ink text. Counts are the whole category's, not narrowed by the active filters (as in the design). Heading "Sneakers": the design's "SNEAKER'S" apostrophe is a typo. The design's "Football" has no category and isn't added.
- **Page heading:** `{count} {label} sneakers`, uppercase condensed (`--text-h1`). `label` is the category name, with "Men's", "Women's" and "Kids'" for the three gender slugs. It reads "sneaker" when the count is 1. `/shop` reads `{count} sneakers`. The `<h1>` holds the whole line. The count is the live result count for the current filters. While searching, the count comes from the loaded page, because the kit's count drops search text (known gotcha) and Count Products documents filters only (docs below). All 12 products fit one page of 24, so it's exact. When more pages exist, the heading drops the number ("Lifestyle sneakers").
- **Color filter = color families through Wix's linked choices.** *(You chose families.)* The store has one shared `Color` option (customization `1d926bdc-…`) with the 24 Kix colorways, plus 4 unused leftovers from the deleted Wix samples ("Dark Green", "Dark Blue", "White", "Purple"). A git-ignored script (`.seed/scripts/color-families.mjs`) does three things:
  1. It adds 9 family choices with Bulk Add Customization Choices.
  2. It reuses the leftover "White" and "Purple" as the other two families, updating their `colorCode`.
  3. It sets `primaryChoiceIds` on each of the 24 colorways with Update Customization Choices.

  The kit's `toFacet` already folds linked choices under their family (with summed counts) and `expandFacetChoiceIds` sends the children in the filter, so no kit code changes. Product pages, variants and the dashboard keep each colorway as it is; the owner can relink in the dashboard. One family per colorway, by the colorway's own swatch color:

  | Family (hex) | Colorways |
  |---|---|
  | White `#F4F4F2` (reuse "White") | Cloud White |
  | Beige `#E6DAC3` | Stone, Sail / Black |
  | Gray `#9A9EA4` | Graphite / Volt, Silver / Sky |
  | Black `#151515` | Black / Sail, Black / Blaze, Black / White |
  | Red `#C62828` | Team Red / White, Black / Crimson, Burgundy / Sail |
  | Orange `#F08A3E` | Coral Glow |
  | Pink `#F2A7BC` | Petal Pink, Berry / Pink Foam |
  | Purple `#7E57C2` (reuse "Purple") | Royal Purple, Grape / Teal, Lavender Mist |
  | Blue `#2F6FC0` | Sky Blue, Ocean Blue, Navy / Gum |
  | Green `#4F8A5B` | White / Sage, Forest / Gum |
  | Brown `#7A5236` | Wheat, Mocha |

  Only families with products in the current category show (Lifestyle: Red, Black, Beige, Green, Purple, Blue, Pink). Picks within the facet OR together. The island orders swatches light to dark (neutrals by lightness, then colors by hue) from their `colorCode`, as the design's rows go. These hex values are shoe color data in Wix, not UI tokens.
- **Our own sidebar, not the kit's `FilterPanel` / `QuickAdd`.** AGENTS.md uses kit UI only where it matches the designs, and the design's sidebar, slider and swatch grid differ from `FilterPanel`, which also brings a sort control and size/stock groups the design doesn't have. The island drives the shipped `useShop` hook (`setFilters`, `toggleChoice`, `clearFilters`, `loadMore`, `retry`), so the kit still runs every query, the paging and the URL sync. The kit's hard rule "Filters are the shipped FilterPanel" is overridden by the design rule. Only the Color facet shows (`isColor`); the kit's Size facet is skipped, per the design.
- **The URL is the kit's.** `shop-store.ts` already reads `?min&max&q&choice=option:<facetId>:<choiceId>` on start and writes it back with `replaceState` after each change. Color tokens are long ids. Shorter `?color=red` links would mean editing the kit's store, so I leave it. `before_send` already strips every query from PostHog URLs, so `q` never reaches PostHog.
- **Shared links are filtered on the server too.** The page parses the same URL keys (`src/server/explore-data.ts`) and passes the filtered first page as `initialProducts`, so the HTML already shows the filtered grid with no flash of the unfiltered one. The store then adopts the URL on hydration and re-queries the same selection. If a family is in the URL, the server reads the facets (2 sub-requests) to expand it to its colorways. The filter controls light up on hydration, since the kit store takes no initial selection. If the server and the store ever disagree, the store's result wins.
- **Price slider:** two handles over the category's real `priceRange` (Lifestyle: $69–$229). The labels show the chosen min and max ("$69", "$229") where the design shows "$40" / "$450". A pick commits on the native `change` event (AGENTS.md gotcha), never on every step. Returning both handles to the bounds clears the price filter.
- **Search box:** design-system text field plus a solid ink square button (search icon). It submits on Enter or the button, never per keystroke. It searches product names within the current category (the kit searches `name` only). An × clear button shows while the box has text. Max 100 characters (kit limit).
- **Grid: our `ProductCard` `lg` (name and price on one line).** Sizes follow home's scale *(you chose)*. Type and controls use design-system sizes; the 3-column grid stretches, and `site.css` sets the explore card's photo to 1:1 (the design's tiles are about square). Tiles cycle through the pastel `tile-*` colors by position, as on home (the catalog photos fill them). There are no stars. Sale cards show the struck price and percent badge as on home (the same flag as in plan 06 stands).
- **React twins:** the island needs React versions of `ProductCard`, `Photo` and `Alert`, plus four new primitives as Astro + React pairs on the design-system sheet and twins page: `SideNav` (category list with counts and an active bar), `RangeSlider` (two handles), `SwatchFilter` (multi-select swatches, using the existing `.swatch` styles with checkboxes) and `SearchField` (field plus solid button).
- **States:**
  - First paint is server-rendered.
  - When the store's first query is in flight with nothing to show (server read failed), the grid shows 6 skeleton tiles.
  - A shopper's own change dims the grid (`aria-busy`), but not the store's first revalidation (AGENTS.md: the kit's `loading` is true during SSR).
  - An empty category reads "No sneakers here yet."
  - When no products match the filters: "No sneakers match these filters." with a "Clear filters" button.
  - A query error shows an error `Alert` with "Try again" (`retry()`).
  - When more pages exist, a "Load more" secondary button shows (disabled while loading).
  - If the server's category read fails, the page returns a 404 only when the slug really doesn't resolve. A thrown read is caught, logged without shopper data, and renders the error state.
- **Phones (390px):** the header as on home. The heading and then a full-width search stack above everything. The sidebar's sports become one horizontally scrolling row of links. "Filter" is a `<details>` disclosure, closed by default and open when filters are active, holding price and colors. The grid has 2 columns. At 768–1023px the sidebar stays and the grid has 2 columns; from 1024px it has 3.
- **Desktop layout:** a sidebar column (about 220px) with a 1px `--color-border` divider, beside the content. The design runs the divider to the top with the logo inside the sidebar. We keep the shared full-width site header, so the divider starts below it (listed difference). The page surface is white (`surface="card"`, as home).
- **Events** (added to `EventMap` first; no typed text, no personal data; category slugs and family names are catalog data):

  | Event | When | Properties |
  |---|---|---|
  | `product_list_viewed` | Once per page load, when the store's first query settles | `list` (`category` \| `shop`), `category_slug` (string \| null), `results_count`, `filters_active` (boolean, true for a shared filtered link) |
  | `product_list_filtered` | After results for a shopper's change arrive; a change superseded before its results arrive doesn't report | `list`, `category_slug`, `filter` (`price` \| `color` \| `search` \| `clear`), `results_count`, `price_min`, `price_max` (numbers or null), `colors` (family names), `has_search` (boolean) |
  | `product_list_paged` | "Load more" results arrive | `list`, `category_slug`, `page` (2, 3…), `results_shown` |
  | `product_clicked` | Card or bag link click (existing event) | unchanged shape; `list` gains `category` and `shop`; `position` is 1-based in the grid |

  The product-click logic moves from `home-tracking.ts` to a shared `product-tracking.ts` used by both. Category links are plain navigations, so `$pageview` plus `product_list_viewed` cover them.
- **The PostHog skill (`posthog:instrument-product-analytics`) isn't installed in this session, and the PostHog MCP isn't authorized.** As in plan 06, I follow PostHog's JS docs and verify by reading captured payloads in headless Chrome (UA override, `sendBeacon` wrapper: AGENTS.md gotchas).
- **Commits stage named paths only.** `prompts/prompt-assets/` stays out unless you say otherwise.

## Context

- Skills: `wix:wix-headless-kit` 1.42.1 (`SKILL.md`; `storefront/INSTRUCTIONS.md`: the shop and category skeletons, the `useShop` / `Facet` / `Category` contracts, the states, the hard rules). The PostHog plugin skill isn't available here.
- Kit code read: `src/wix/storefront/shop-store.ts` (URL keys, `start()` adopts the URL, `loading` semantics, facets per category scope), `src/hooks/storefront/useShop.ts`, `catalog.ts` (`searchCatalog`, `fetchFacetData`, `fetchCategories`, `fetchCategoryBySlug`), `catalog-core.ts` (`catalogFilter`, `searchQuery`: search on `name` only, `toFacet` linked-choice folding, `expandFacetChoiceIds`, `toCategory.productCount = itemCounter`), the kit's `SiteLayout.astro` (prints `<title>` only when the `seo-tags` slot is empty).
- Our code read: `Header.astro`, `ProductCard.astro`, `Layout.astro`, `index.astro`, `server/home-data.ts`, `scripts/analytics.ts`, `home-tracking.ts`, `ui/react/ColorSelector.tsx`, `global.css` tokens, `astro.config.mjs`.
- Live data (Wix MCP, read-only): Query Customizations (`SWATCH_CHOICES`) returned one shared `Color` customization holding 28 choices, each with `primaryChoiceIds: []`. Catalog: 12 products, $69–$229. Lifestyle has 4 (Court 1 Retro, Meridian Premium, Mini Court, Orbit High).
- Versions: `astro` 5.18.2, `@wix/astro` 2.75.5, React 18.3.1, `@wix/essentials` 1.0.15 (has `WIX_APPS.checkoutAndOrders.categoryPageMetadata`), `@wix/seo` 1.0.119.
- Docs: Query Customizations https://dev.wix.com/docs/api-reference/business-solutions/stores/catalog-v3/customizations-v3/query-customizations · Bulk Add Customization Choices (`POST /stores/v3/bulk/customizations/add-choices`) https://dev.wix.com/docs/api-reference/business-solutions/stores/catalog-v3/customizations-v3/bulk-add-customization-choices · Update Customization Choices (`POST /stores/v3/customizations/{id}/update-choices`, `revision`, `choices[].choice.{id, primaryChoiceIds, colorCode}`) https://dev.wix.com/docs/api-reference/business-solutions/stores/catalog-v3/customizations-v3/update-customization-choices · Count Products (filter only) https://dev.wix.com/docs/api-reference/business-solutions/stores/catalog-v3/products-v3/count-products · PostHog JS https://posthog.com/docs/libraries/js/usage. Step 2 re-reads both write articles in full before the first call.
- Design: measured at design-system scale (the search button is about 48px tall in the image, the same as our button). Estimates: heading about 40px condensed bold (`--text-h1`); sidebar headings about 24px (`--text-h3`); category items and price labels 14px condensed uppercase (`--text-small`, `--color-muted-foreground`; active `--color-ink` with a 2px bar); PRICE and COLOR labels 16px bold (`--text-body`); swatches 20px, 5 per row, about 11px gap; slider track 2px, handles 12px, ink; grid gap about 24px; sidebar about 212px wide in the image.
- Builds on plans 01 (primitives), 02 and 06 (header, card, home links), 05 (catalog and data map: "explore" rows).

## Approach

1. **Data (Wix):** the color-family script runs once on Node 24 with the logged-in Wix CLI, as plan 05's wrapper does. It checks for an existing family by name before adding, so a re-run adds nothing. It updates links with the customization's current `revision`, then reads back.
2. **Server:** `src/server/explore-data.ts` loads the page in one function:
   - wave 1: `fetchCategoryBySlug` (1 sub-request);
   - wave 2, in parallel: `fetchCategories` (2), `loadSEOTagsServiceConfig` (1), the URL-filtered `searchCatalog` (2), and `fetchFacetData` only when the URL has a color (2).

   That's at most 8 sub-requests. It returns `{ category, sports, products, total, failed }`. The pages are thin: the kit's SEO frontmatter, then `<ExploreView client:load …/>` inside our `Layout` (which gains a `seo-tags` head slot and drops its own `<title>` when that slot is filled, like the kit's `SiteLayout`).
3. **Island:** `src/components/explore/ExploreView.tsx` calls `useShop({ initialProducts, initialCategories, initialCategoryId })` first (hooks before branches). It renders the sidebar (`SideNav` and the Filter section with `RangeSlider` and `SwatchFilter`), the heading with `SearchField`, the grid of React `ProductCard`s and the states. It has no fetch logic of its own.
4. **Tracking:** a `useExploreTracking(shop, context)` hook (`src/components/explore/useExploreTracking.ts`) remembers the last shopper action and its revision. When the state for that action settles (`loading` false, `total` or `products` current), it sends the event once. A click listener on the island root calls the shared `trackProductClick`.
5. **Primitives:** Astro and React twins with the same class names; styles in `global.css` (state styles there per the scoped-styles gotcha); explore layout in `site.css`.

New tokens (proposed): `--size-range-thumb: 12px`, `--size-range-track: 2px`, `--size-swatch-filter: 20px` (est. from the image). No new colors. Sidebar width and grid gaps are layout values in `site.css`.

## Steps

- [x] 1. Add this plan to `prompts/README.md`. (check: index lists 07 as `review`, then `approved`)
- [x] 2. Re-read the Bulk Add and Update Customization Choices articles; write and run `.seed/scripts/color-families.mjs`. (check: read-back shows 11 families, each of the 24 colorways with exactly one `primaryChoiceIds` entry per the table; `fetchFacetData({ categoryId: lifestyle })` on a temporary dev page returns one Color facet with 7 families and summed counts. The page is deleted afterwards)
  - *(result)* Run through the Wix MCP's `ExecuteWixAPI` as one idempotent function (source kept in git-ignored `.seed/scripts/color-families.js`) instead of a CLI-token script: same documented calls. Added 9 families, recolored the leftover White and Purple, linked 24 colorways (customization revision 5, 37 choices); read-back `problems: []`, no colorway name or color changed. Update Customization Choices takes `{ id, primaryChoiceIds }` or `{ id, colorCode }` per choice with no field mask (as its example). Kit facets: Lifestyle → Color with Red 1, Black 1, Beige 1, Green 1, Purple 2, Blue 1, Pink 1 and price $69–$229; whole catalog → all 11 families. Meridian Premium's colorways read back unchanged.
- [x] 3. New primitives (`SideNav`, `RangeSlider`, `SwatchFilter`, `SearchField`) as Astro + React, plus React `ProductCard`, `Photo`, `Alert`; tokens; sheet and twins page entries. (check: `npm run check`; `/design-system` and `/design-system/twins` screenshots show each pair identical; the slider commits only on release, tested by key events through CDP)
  - *(result)* Sheet section "Explore" and six twin pairs render identically (CDP: every pair's box measures the same, 644×200 nav … 644×609 card). React `RangeSlider`: four `input` events moved the draft to $120 with nothing committed; one `change` committed $120–$199; a real ArrowLeft key committed once ($198). Swatch toggle and Enter-to-search commit. Also: the low handle stacks on top past the middle (so meeting handles stay grabbable), and the search box's focus ring is drawn inside (the button is attached). `astro check` while `astro dev` runs re-optimizes Vite deps and breaks hydration (504 Outdated Optimize Dep) until the dev server restarts.
- [x] 4. `Layout` `seo-tags` slot; `src/server/explore-data.ts`; `src/pages/category/[slug].astro` and `src/pages/shop.astro` with the kit's SEO pieces; Header links. (check: `npm run check`; `curl` on dev: `/category/lifestyle` 200 with 4 product names in the HTML and one `<title>`; `/category/nope` 404; `/category/lifestyle?min=100&max=200` HTML holds only Court 1 Retro's and Meridian Premium's names; `/category/men` nav item has `aria-current`)
  - *(result)* `/category/lifestyle` 200, h1 "4 Lifestyle sneakers", 4 product names in the HTML, sidebar counts 4/2/2/2/2, 7 family swatches; `?min=100&max=200` → only Orbit High and Meridian Premium in the HTML; `?q=court` → Mini Court and Court 1 Retro ("2 Lifestyle sneakers"); `/category/men` → "6 Men's sneakers" with the Men nav item current; `/shop` → "12 sneakers"; `/category/nope` 404. Two `<title>`s: ours (or the owner's SEO title) and a `wix-seo-tag` title the Wix integration injects into every page; home and sign-in already had the same pair, so it's not new here. The server now reads facets on every load (not only when a color is in the URL) to paint the slider and swatches before hydration. The footer's Men/Women/Kids links moved to `/category/*` too.
- [x] 5. `ExploreView` with the sidebar, filters, search, grid, load more and every state. (check: in headless Chrome, a price change, a color pick, a search and Clear each update the grid and the URL; reloading the URL reproduces the view; the forced error and empty states render (temporarily pointing at a bad category id, then undone))
  - *(result)* CDP run on `/category/lifestyle`: drag (input events) left the URL unchanged; release → `?max=165`, 3 cards; Purple → `&choice=option:…`, 2 cards; search "orbit" → `&q=orbit`, "1 Lifestyle sneaker"; the shared URL's server HTML holds only Orbit High and the reloaded page shows Purple checked, $165 and "orbit"; Clear → 4; "zzqx" → "No sneakers match these filters." + Clear. Error state: catalog search requests blocked in CDP → "We couldn't load the sneakers right now." + Try again, which recovers once unblocked. Server failure (forced) → the same alert in the HTML. A bad category id doesn't error at Wix (it returns 0 products → "No sneakers here yet."), so the error test blocks requests instead.
  - *(found while testing)* The kit's store marks a selection current before its response arrives, so `loading` is false during every query (true only before `start()`). The island detects a pending change by the products array: each response assigns a new one. A shared link with a color family: the store's first query runs before its facets load, can't expand the family, and returns 0; the island keeps the server's (expanded) results until the store re-queries with its facets (sampled every 50 ms from load: 2 cards throughout). A hand-edited `?min=200&max=100` made the store throw on every Try again; the island now cleans invalid bounds and over-long search out of the address before the store reads it (`explore-url.ts`, shared with the server).
- [x] 6. Events: `EventMap` additions, `product-tracking.ts` (home switches to it), `useExploreTracking`. (check: `npm run check`; CDP capture on `npx astro dev --port 4321` with the UA override and the `sendBeacon` wrapper: load `/category/lifestyle` → `product_list_viewed`; slider, color, search, clear → four `product_list_filtered` with the right `filter` and `results_count`; card click → `product_clicked` with `list: category`; a search for a typed word appears in no payload; no URL in any payload carries a query; home's two click events still fire)
  - *(result)* Decoded PostHog batches (gzip `sendBeacon` bodies, UA overridden), in order: `product_list_viewed` (4, filters off) → `product_list_filtered` price (3, max 165) → color (2, [Purple]) → search (1, has_search) → reload: `product_list_viewed` (1, filters on) → `product_clicked` (list category, position 1) → clear (4) → search (0) → clear (4). Neither typed word ("orbit" outside the product slug/name, "zzqx") nor any URL with a query appears in any payload. Home: `product_clicked` (new_arrivals) and `promotion_clicked` (hero) still sent. Two runs identical.
- [x] 7. Design check at 1440 and 390 (screenshots of `/category/lifestyle`), compare with the design, list every difference, fix, repeat. (check: the remaining differences are only the listed ones: brand marks, product data and photos, no stars, the price labels, the header divider, family swatches)
  - *(result)* Pass 1 at 390: the 2-column cards put name and price on one line, wrapping "KIX MERIDIAN PREMIUM" to three lines and squeezing the sale price, and the 40px heading took two lines. Fixed: explore cards stack name over price below the 3-column grid (64rem), and `.listing-title` is `--text-h2` on phones, `--text-h1` from 48rem. Pass 2 matches. The phone's Filter disclosure opens on a filtered link and toggles closed. Remaining differences at 1440 (estimated from the image unless noted): the Kix wordmark sits in the shared full-width header, so the sidebar divider starts below it, not at the top; the nav says MEMBERSHIP (existing) and no nav item is active on sport pages (one category per page); product names, prices, photos and the placeholder are catalog data; no stars or review counts; the price labels show the category's real bounds ($69/$229) where the design shows $40/$450; 7 family swatches for Lifestyle instead of 15 generic ones; Meridian Premium shows its sale price and "14% off" badge (plan 06's flag); tiles are larger because the grid stretches (your scale choice); a Clear filters button appears under the filters when any are active (not in the design).
- [x] 8. `npm run build`. (check: passes; output shown)
  - *(result)* Exit 0; `astro check` 131 files, 0 errors, 0 warnings. Vite warns that `ExploreView` is 568 kB raw (47.6 kB gzip): the browser-side Wix Stores SDK the kit's store queries with.
- [x] 9. Close-out: Result, status, index, proposed AGENTS.md edits (explore routes, color families, the explore event catalog, the server URL-filter rule).

## Files

- Create: `prompts/07-explore-page.md`; `src/pages/category/[slug].astro`, `src/pages/shop.astro`; `src/server/explore-data.ts`; `src/components/explore/ExploreView.tsx`, `src/components/explore/useExploreTracking.ts`; `src/scripts/product-tracking.ts`; `src/components/ui/{SideNav,RangeSlider,SwatchFilter,SearchField}.astro`; `src/components/ui/react/{SideNav,RangeSlider,SwatchFilter,SearchField,ProductCard,Photo,Alert}.tsx`; git-ignored `.seed/scripts/color-families.mjs`
- Change: `src/layouts/Layout.astro` (`seo-tags` slot), `src/components/site/Header.astro` (links), `src/scripts/analytics.ts` (events, `ProductList`), `src/scripts/home-tracking.ts` (shared click helper), `src/styles/global.css` (tokens, primitive styles), `src/styles/site.css` (explore layout), `src/pages/design-system/{index,twins}.astro`, `src/components/ui/react/TwinsDemo.tsx`, `prompts/README.md`
- Wix: the store's `Color` option gets 9 new family choices, 2 recolored leftovers, and 24 colorway links. No products, prices or categories change.

## Acceptance criteria

- WHEN a shopper opens `/category/<slug>` for any of the 11 categories, THE SITE SHALL show that category's products from Wix with the live count in the heading, and the five sports with their counts in the sidebar.
- WHEN the slug matches no visible category, THE SITE SHALL answer 404.
- WHEN a shopper moves the price slider, picks colors or searches, THE SITE SHALL re-query Wix across the whole category, update the grid and heading count, and write the selection into the URL.
- WHEN a shopper opens a copied filtered URL, THE SITE SHALL render the same filtered grid in the server HTML and show the same controls selected after load.
- WHEN no products match, THE SITE SHALL say so and offer Clear filters; WHEN a query fails, THE SITE SHALL show an error with Try again.
- WHEN the owner relinks a colorway to another family in the Wix dashboard, THE SITE SHALL filter by the new family on the next load, with no release.
- WHEN a shopper views, filters, pages or clicks a product, THE SITE SHALL send the matching event; no event SHALL carry search text, an email, a name or a URL query.
- The page at 1440 and 390 matches the design apart from the listed differences.

## Verification

- The color-family script's result JSON and the read-back (families and links).
- `npm run check` and `npm run build` output.
- The `curl` checks from step 4 (status codes, product names in HTML, one `<title>`).
- The CDP capture log: decoded event names and properties, trimmed.
- Screenshots at 1440 and 390 with the difference list; sheet and twins screenshots.

## Risks and open questions

- **Live store data change** (approved option): 9 choices added, 2 leftovers recolored, 24 links set on the shared Color option. It's reversible by clearing `primaryChoiceIds` and deleting the 9 choices. Does linking change how Wix's own dashboard or checkout shows a colorway? Docs say linking only groups choices for filtering; step 2 checks a product page's options read back unchanged.
- **Overriding a kit hard rule** (FilterPanel), per AGENTS.md's design rule. The kit's query, URL and paging logic still run.
- **Server-side filter parsing duplicates the kit's URL format** (`choice=option:<facetId>:<choiceId>`), which the kit doesn't export. If a kit update changes the format, the store still corrects the view after load. A comment in `explore-data.ts` points at `shop-store.ts`.
- **`total` while searching** comes from the loaded page; exact while the catalog fits one page of 24.
- **PostHog:** the MCP isn't authorized, so no insights are built and capture is verified from payloads only. Authorize it (`/mcp` in an interactive session) if you want a browsing funnel or a filter-usage insight next.
- No Wix AI credits, no new dependency, no new service.

## Result

**Shipped.** `/category/<slug>` (all 11 categories, the kit's owner-editable SEO pieces, a real 404 for unknown slugs) and `/shop` render the explore design on live Wix data:
- the five sports with their counts in the sidebar;
- a price range over the category's real bounds;
- 11 color families as swatches;
- name search, and a 3-column grid (2 on phones) of our product card;
- loading, dimmed, empty, no-match and error states, and load more.

The kit's shop store runs every query and writes the selection into the address (`?min&max&q&choice`). The server reads the same address, so a shared link arrives filtered. Men/Women/Kids in the header and footer now link to their category pages. The store's Color option has 11 family choices, with each of the 24 colorways linked to one. PostHog receives `product_list_viewed`, `product_list_filtered` (after results arrive, with the true count), `product_list_paged` and `product_clicked` (now also from the grid), with no typed text and no URL queries. `npm run check` and `npm run build` pass. Nothing released.

**Differed from the plan:**
- The color families were set through the Wix MCP's `ExecuteWixAPI` (one idempotent function; source in `.seed/scripts/color-families.js`) rather than a CLI-token script. The calls are the same documented ones.
- The server reads the category's facets on every load, not only for a color in the URL. The slider and swatches are in the first paint, disabled until the store's own facets load.
- **The kit's `loading` flag can't detect a query in flight.** The store marks a selection current before its response arrives, so `loading` is false during every query. The island instead watches the products array, which every response replaces.
- **A shared link with a color family** made the store's first query run before its facets loaded. It couldn't expand the family and briefly showed "No sneakers match". The island keeps the server's results until the store re-queries.
- **Malformed bounds** (`?min=200&max=100`) made the store throw on every Try again. `explore-url.ts` (shared with the server) now cleans them out of the address before the store reads it.
- Phones: the cards stack name over price and the heading uses `--text-h2` (from the 390 comparison).
- The footer's gender links also moved to `/category/*`. A "Clear filters" button sits under the filters when any are active.

**After close-out:** you asked for an "All" option. The sidebar list now opens with "All (n)" → `/shop`, highlighted there. n is every visible product, unaffected by filters: one extra unfiltered search + count on category pages and filtered `/shop` (at most 10 sub-requests), or the page's own total on an unfiltered `/shop`.

**Court 1 Retro photos (after close-out):** at your request, the two catalog photos withheld in plan 05 were uploaded and linked to their colorways with the kit's seed functions (`.seed/scripts/court1-photos.mjs`), as a deliberate exception to the no-real-brand-designs rule. Read-back: gallery of 2 (Team Red / White main), each colorway linked, all 20 variants carry their colorway's photo. Home, Lifestyle, Men and New Arrivals now show the photo instead of the placeholder.

**Lessons:**
- With the kit's shop store, judge a pending query by `products` identity, not `loading`. `loading` is only true before `start()`.
- The store expands linked choices (Wix color groups) only after its facets load, so a URL picking a primary choice needs the server's expanded first page, and the island has to hold it.
- Wix ignores a malformed category id in Search Products (0 results, no error). To test an error state, block the request in CDP (`Network.setBlockedURLs`).
- PostHog `sendBeacon` bodies are gzip `{ batch: [...] }`. Wix's own `frog.wix.com` beacons go through the same wrapper and should be skipped.
- Every page carries a second, Wix-injected `<title wix-seo-tag>` (already true on home and sign-in).
- Running `astro check` while `astro dev` runs re-optimizes Vite deps, and islands fail to hydrate ("504 Outdated Optimize Dep") until the dev server restarts.

**One-pass prompt:** "Build /category/[slug] and /shop from the explore design on the kit's useShop. Our own sidebar: sports with counts, a two-handle price slider committing on change, and color families made by linking the Color option's colorways to family choices in Wix. Search on submit. Server-render the URL's filters with facets. Detect in-flight queries by products identity, not `loading`. Hold the server results until the store's facets load when a linked color is in the URL. Clean bad bounds from the URL before start. Track list viewed, filtered (after results, with the count), paged and product clicks, without search text."
