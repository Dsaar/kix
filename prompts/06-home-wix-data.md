# 06 · Home page on Wix data, with product and promotion click tracking

Status: done

<!-- review → approved → done, or dropped. Only the user approves. -->

**Request:** "Switch the home page from placeholder data to real Wix data, following our data plan and the storefront part of the wix headless kit skill. The page should still match the attached design exactly. Track the product and promotion clicks with PostHog instrument product analytics skill." (image: the home design)

## Goal

The home page (`/`) reads everything it shows from Wix: the five Shop by Category tiles, New Arrivals and Popular Right Now from Wix Stores, and both carousels (hero and "Limited collection" banner) from a new Wix CMS `Slides` collection the owner edits in the dashboard. Layout, spacing and type stay as built in plan 02. Every click on a product card or its bag button sends `product_clicked`, and every click on a slide's button sends `promotion_clicked`, to PostHog through one typed `track()`. The uncommitted PostHog setup is brought in line with AGENTS.md and committed.

## Out of scope

- The pages the home links to: `/products/<slug>`, `/category/<slug>`, `/customize`. They stay 404 until their plans.
- Cart, quick-add picker, cart drawer, header cart badge (cart plan).
- Stars (no reviews), Members Get More (still hidden: unconfirmed policies), newsletter.
- Cut-out hero photos. Slides use each shoe's catalog photo for now; the owner can swap images in the CMS.
- PostHog insights or dashboards: the PostHog MCP isn't authorized in this session (see **You need to**).
- Releasing.

## Decisions

- **Slides come from a CMS `Slides` collection, 8 items about real catalog shoes.** *(you chose)* Created and filled by the kit's CMS seed (`seed-cms.mjs`), public-read (read `ANYONE`, writes `ADMIN`). Fields from the data plan: `placement` (`hero`/`feature`), `order`, `eyebrow`, `title`, `subtitle`, `ctaLabel`, `href`, `image` (IMAGE), `imageAlt`. Images are uploaded from the catalog's local photos (`{ "path": … }`): 8 uploads to Wix Media, no Wix AI credits.
- **Court 1 Retro isn't on a slide.** Its photos were withheld (plan 05), and a hero showing a placeholder would undo the design. The design's hero copy ("New release" / "Timeless style. Reimagined for today.") moves to Summit High.
- **Slide content** (copy is yours to change in the CMS later; photo = `.seed/kix-catalog/products/<slug>/photos/<file>.png`):

  | placement · order | eyebrow | title | subtitle | CTA → href | photo |
  |---|---|---|---|---|---|
  | hero 1 | New release | Kix Summit High | Timeless style. Reimagined for today. | Shop Now → `/products/kix-summit-high` | summit-high `forest-gum` |
  | hero 2 | New release | Kix Strap High LX | Strap in. Stand out. | Shop Now → `/products/kix-strap-high-lx` | strap-high-lx `berry-pink-foam` |
  | hero 3 | Make it yours | Design your pair | Spin it. Recolor every part. Wear what you made. | Customize → `/customize` | orbit-high `grape-teal` |
  | hero 4 | Popular right now | Kix Meridian Premium | Clean lines. Every day. | Shop Now → `/products/kix-meridian-premium` | meridian-premium `sail-black` |
  | feature 1 | Limited collection | Built for what's next | Icons, reimagined. | Explore → `/category/new-arrivals` | nightshift-high `black-white` |
  | feature 2 | Court classics | High tops, higher game | Made for the hardwood. Worn everywhere. | Explore → `/category/basketball` | summit-high `navy-gum` |
  | feature 3 | Skate | Grip. Flip. Repeat. | Built to take the hits. | Explore → `/category/skate` | sandlot-suede `wheat` |
  | feature 4 | Run club | Miles start here | Light, quick, ready to go. | Explore → `/category/running` | pacer-2 `ocean-blue` |

  `imageAlt` = "<Product> in <Color>" (e.g. "Kix Summit High in Forest / Gum"). "Limited collection" is the design's copy and was approved in plan 02; it makes no stock claim, but you may prefer "New collection".
- **The kit's CMS data layer, not hand-written reads.** `deploy.mjs cms --stack astro` adds `src/wix/cms/`, `src/hooks/cms/` and the `@wix/data` dependency *(you approved the dependency with the CMS option)*. It writes no existing file (force: false); I delete the `SiteLayout.astro` it restores, as in plan 05.
- **Bag button opens the product page.** *(you chose)* Every Kix shoe needs a color and a size, so `quickAddable` is false for all 12. In `ProductCard` the bag `<button>` becomes an `<a href="/products/<slug>">` with the same look and the label "Choose a size for <name>". The design-system sheet shows the same change.
- **Shop by Category = the five children of Sports, by `index`**, each with its own Wix category image, linking to `/category/<slug>` (data plan). Its "View All" changes from `/shop` to `/category/sports`, because the five are Sports' children and `/shop` isn't planned yet.
- **New Arrivals = category `new-arrivals` (limit 3); Popular = category `popular` (limit 4).** Per the data plan, they're owner-curated categories, not a sort. New Arrivals' "View All" changes from `/shop?sort=newest` to `/category/new-arrivals`. Order is whatever `searchCatalog` returns for the category; no client sort.
- **Court 1 Retro's card shows the marked photo placeholder** (it is in New Arrivals and has no photo; AGENTS.md).
- **Sale prices show as plan 01's card draws them.** Meridian Premium ($159, was $185) and Nightshift High ($189, was $220) are in Popular. The card shows the struck price and its "N% off" badge, computed from real prices. The design shows no sale items, so this is new on the page. The kit discourages computed percent-off; the data plan left that call to the product plan, and the card primitive is shared, so I keep it as is and flag it here. Say if you want the badge off on home cards.
- **Tiles:** the catalog photos have their own pastel backgrounds and fill the card, so the `tile-*` colors only show around a placeholder. Tile order stays as built.
- **Empty and error states:** the page is server-rendered, so there's no loading state. Each section hides when its data is empty (as built). A failed Wix read logs on the server (`console.error`, no personal data) and hides that section. When both product rows and the categories fail, the page shows one `Alert` in their place: "We couldn't load the shoes right now. Refresh to try again." The carousels hide on failure or when the collection is empty.
- **Two waves of reads, 7 sub-requests:** wave 1 in parallel: `fetchCategories()` (2) + `queryItems('Slides', sort order)` (1); wave 2 in parallel: `fetchProductsByCategory` for New Arrivals and Popular (2 each: search + count). Well under 20. Category ids come from wave 1, so the waves can't merge without a hardcoded id.
- **PostHog: fix and commit the uncommitted setup.** *(you chose)*
  - `analytics.ts` gets a typed event catalog (`EventMap`) and `track<E extends keyof EventMap>(event, properties)`. The existing calls (`user_signed_up`, `user_signed_in`, `user_signed_out`, `auth_failed`, `google_auth_clicked`, `password_reset_requested`, `profile_update_submitted`) join the catalog with their current properties.
  - `identify(member.id)` with no email and no name (AGENTS.md: analytics never sends personal data). Reset on logout stays.
  - `before_send` strips the query string and hash from `$referrer` and `$initial_referrer` (in `properties` and `$set_once`), and from `$current_url` (sign-in links carry return URLs; search terms will). Docs: before_send can rewrite `event.properties`, `event.$set`, `event.$set_once`, and returning `null` drops the event (https://posthog.com/docs/libraries/js/usage).
  - `defaults: '2026-08-30'` stays: it's the newest dated value (https://posthog.com/docs/libraries/js/config).
  - The token and host move to `envField` (`context: 'client'`, `access: 'public'`) in `astro.config.mjs`, read from `astro:env/client`, and are set in Wix with `wix env set`, so builds outside this machine get them. They are public project values, not secrets.
  - Error capture and `posthog.logger` stay as they are.
- **Events** (no personal data; product and slide names are catalog copy, not shopper input):

  | Event | When | Properties |
  |---|---|---|
  | `product_clicked` | Click on a product card (stretched link: photo or name) or its bag link | `product_id`, `product_slug`, `product_name`, `list` (`new_arrivals` \| `popular`), `position` (1-based), `target` (`card` \| `bag_button`), `on_sale` (boolean) |
  | `promotion_clicked` | Click on a slide's CTA | `promotion_id` (CMS item id), `promotion_name` (title), `placement` (`hero` \| `feature`), `position` (1-based), `href` |

  Captured with `transport: 'sendBeacon'`, since each click navigates away. Autocapture stays on; these named events carry the properties autocapture can't. Category tile clicks aren't tracked (not asked); easy to add later.
- **The PostHog plugin skill (`posthog:instrument-product-analytics`) isn't installed in this session and the PostHog MCP isn't authorized.** I follow PostHog's JS docs (links above) and verify capture by watching requests to the PostHog host in headless Chrome.
- **Commits stage named paths only.** `prompts/prompt-assets/` stays out.

## Context

- Skills: `wix:wix-headless-kit` 1.42.1 (`SKILL.md`, `storefront/INSTRUCTIONS.md` home rules: real products under truthful headings, category tiles → `/category/<slug>` with the category's own image), `cms/INSTRUCTIONS.md`, `cms/seed/SEED.md` (plan shape, IMAGE `{path}`, public-read default, `seed-cms.mjs` endpoints), `cms/app/wix/cms/items.ts` (`queryItems(collectionId, { sort, limit })`, items flat with IMAGE as https URL). `wix:wix-readme` via the Wix MCP.
- Code read: `src/pages/index.astro`, `src/components/home/*`, `ui/ProductCard.astro`, `ui/CategoryCard.astro`, `ui/Photo.astro`, `ui/Carousel.astro`, `src/data/mock.ts`, `content-types.ts`, `image-credits.ts`, `src/wix/storefront/catalog.ts` (`fetchCategories` never throws; `fetchProductsByCategory` = `searchCatalog` + count), `src/wix/media.ts` (`imgRatio` present), `analytics.ts`, `posthog.astro`, the uncommitted diffs in `Layout.astro`, `account-menu.ts`, `auth-form.ts`.
- Catalog: New Arrivals = Court 1 Retro, Strap High LX, Summit High; Popular = Meridian Premium, Nightshift High, Orbit High, Sandlot Suede. Photos are 1024² PNG with pastel backgrounds.
- Versions: `astro` 5.18.2, `@wix/astro` 2.75.5, React 18.3.1; `@wix/data` from the kit's pin (`^1.0.512`), resolved version recorded at install. posthog-js loads from PostHog's snippet (`array.js`), not npm.
- Docs: PostHog JS config (defaults list) https://posthog.com/docs/libraries/js/config · usage (`before_send`, `capture` transport) https://posthog.com/docs/libraries/js/usage · Astro https://posthog.com/docs/libraries/astro · Astro 5 `astro:env` https://docs.astro.build/en/guides/environment-variables/ (read again before step 7) · Wix Data: the kit seed's `docs:` lines (Create Data Collection, Bulk Insert Data Items, Import File).
- Builds on plans 01 (card primitive), 02 (home layout), 05 (catalog, data map).

## Approach

1. **CMS:** deploy the kit's CMS vertical, install, write `.seed/slides-plan.json` (one `Slides` collection, 8 items, the table above), run `node <templates>/cms/seed/seed-cms.mjs .seed/slides-plan.json` from the project root on Node 24 (logged-in Wix CLI). The seed is additive: a second run would add 8 more items, so it runs once; if it fails midway I read what exists before re-running.
2. **Data for the page:** `src/server/home-data.ts` (server only) runs the two waves above and returns `{ heroSlides, featureSlides, categories, newArrivals, popular, failed }`. It maps each CMS item to the existing `Slide` type (adds nothing to `content-types.ts` except a `placement` field) and drops items missing a title, CTA or href. `index.astro` calls it and passes the same props the components take today, so `PromoCarousel`, `CategoryRow` and `ProductRow` keep their markup.
3. **Mock cleanup:** remove `heroSlides`, `featureSlides`, `newArrivals`, `popularProducts` from `mock.ts` if nothing else imports them (the design-system pages import `mock.ts`; whatever they use stays). Unused `image-credits.ts` entries (hero-*, banner-*) go too; the local photos in `public/images/stock/` stay while the auth pages and design sheet use them.
4. **Click data:** `ProductCard` takes optional `track` props (`list`, `position`) and renders `data-product-*` attributes on the `<article>`; `PromoCarousel` puts `data-promotion-*` on each CTA. One script, `src/scripts/home-tracking.ts`, listens for clicks on `main` (delegation), reads those attributes and calls `track()`. No inline handlers, nothing per card.
5. **PostHog fixes** as listed in Decisions.

## Steps

- [x] 1. Add this plan to `prompts/README.md`. (check: the index lists 06 as `review`, then `approved`)
- [x] 2. `deploy.mjs cms --stack astro`, one `install.mjs`, delete the restored `src/layouts/SiteLayout.astro` (and any storefront UI it restores). (check: deploy JSON `depsAdded` = `@wix/data`; `npm ls @wix/data` resolves; `git diff --stat` shows only `package.json`, `package-lock.json`; `npm run check` passes)
- [x] 3. Write `.seed/slides-plan.json`, confirm the 8 photo paths exist, run `seed-cms.mjs` once. (check: result reports collection `Slides` created, 8 items inserted, 8 images resolved, verify step passes)
- [x] 4. Read back: `queryItems('Slides', { sort: order asc })` on a temporary dev page, then delete the page. (check: 8 items, 4 per placement, each `image` an https `static.wixstatic.com` URL)
- [x] 5. `src/server/home-data.ts` and the `index.astro` swap; `Slide.placement`; `CategoryRow` "View All" and New Arrivals `href`. (check: `npm run check`; dev server `/` renders 5 tiles Lifestyle→Training with Wix images, 3 New Arrivals, 4 Popular at Wix prices, 4 + 4 slides with Wix photos)
- [x] 6. Error states: temporarily point the reads at a missing collection and slug in dev, then undo. (check: missing Slides → no carousels, rest renders; all product reads failing → the Alert; server log shows the failure without personal data)
- [x] 7. PostHog fixes: `EventMap` + typed `track`, identify by id only, `before_send`, `envField` and `astro:env/client`, `wix env set` for both keys, then `wix env pull`. The PostHog files (`posthog.astro`, `analytics.ts`, `.env.example`, `Layout.astro`, `account-menu.ts`, `auth-form.ts`) are committed only after these fixes, so no commit holds the email-sending `identify`. (check: `npm run check` (every existing `track` call type-checks); `grep -n "loginEmail\|displayName" src/scripts/account-menu.ts` finds nothing in the identify call)
- [x] 8. `ProductCard` bag link and `data-product-*`; `PromoCarousel` `data-promotion-*`; `home-tracking.ts`. (check: `npm run check`; the design-system sheet's cards still render the bag icon at 24/36/40 px)
- [x] 9. Capture test in headless Chrome via the DevTools protocol on `npx astro dev --port 4321`: click a New Arrivals card, a Popular bag button, a hero CTA, a banner CTA (navigation blocked so the page stays), and record requests to the PostHog host. (check: 4 requests whose decoded bodies hold `product_clicked` ×2 with the right `list`/`position`/`target` and `promotion_clicked` ×2 with `placement`/`position`; no `$referrer` with a query string; no email anywhere in the bodies)
- [x] 10. Design check at 1440 and 390 (screenshots), compare with the design, list every difference, fix, repeat. (check: differences listed are only photos, product names/prices, the sale badge, missing stars and perks)
- [x] 11. `npm run build`. (check: passes; output shown)
- [x] 12. Close-out: Result, status, index, proposed AGENTS.md edits (CMS vertical in "Who owns what", the `Slides` collection, the event catalog).

## Files

- Create: `prompts/06-home-wix-data.md`, `src/server/home-data.ts`, `src/scripts/home-tracking.ts`; by the kit deploy: `src/wix/cms/{types,items,items-core,collections,collections-core,collection-store,item-store}.ts`, `src/hooks/cms/{useCollection,useItem}.ts`; git-ignored `.seed/slides-plan.json`
- Change: `src/pages/index.astro`, `src/components/home/{CategoryRow,ProductRow,PromoCarousel}.astro`, `src/components/ui/ProductCard.astro`, `src/styles/global.css` (only if the bag link needs `text-decoration`/`display` for an `<a>`), `src/data/{content-types,mock,image-credits}.ts`, `src/scripts/{analytics,account-menu,auth-form}.ts`, `src/components/posthog.astro`, `astro.config.mjs`, `.env.example`, `package.json`, `package-lock.json`, `prompts/README.md`
- Wix: new CMS collection `Slides` (8 items), 8 images in Media, 2 env vars (`PUBLIC_POSTHOG_PROJECT_TOKEN`, `PUBLIC_POSTHOG_HOST`)

## Acceptance criteria

- WHEN `/` loads, THE SITE SHALL show the hero and banner slides from the CMS `Slides` collection in `order`, the five Sports categories with their Wix images, the `new-arrivals` category's first 3 products and the `popular` category's first 4, with Wix prices.
- WHEN the owner edits a slide or a category's products in the Wix dashboard, THE SITE SHALL show the change on the next page load, with no release.
- WHEN one Wix read fails, THE SITE SHALL hide only that section; WHEN every product read fails, THE SITE SHALL show the error alert instead.
- WHEN a shopper clicks a product card or its bag button, THE SITE SHALL open `/products/<slug>` and send `product_clicked` with the list, position and target.
- WHEN a shopper clicks a slide's button, THE SITE SHALL open its `href` and send `promotion_clicked` with the placement and position.
- No PostHog event or person carries an email, a name, or a URL query string.
- `/` at 1440 and 390 matches the design apart from the listed differences.

## Verification

- Seed result JSON (counts, verify step) and the read-back counts.
- `npm run check` and `npm run build` output.
- The CDP capture log: the 4 decoded event payloads (trimmed to event name and properties).
- Screenshots at 1440 and 390 with the difference list.

## Risks and open questions

- **No Wix AI credits.** 8 local image uploads to Wix Media.
- **The CMS seed is additive**, so a partial failure needs a read before any re-run, never a blind second run.
- **`deploy.mjs` is behind its repository** (plan 05's `check.mjs`). It ran fine for storefront; if the CMS deploy errors I stop and report.
- **Hero photos are squares on the cream band**, not cut-outs (accepted with the CMS option). The 1440 comparison will show it.
- **`@wix/data` on `@wix/astro` 2.75:** the kit pins it for `@wix/astro` 3, but it goes through the same `src/wix/sdk.ts` that Stores and Members already use on 2.75. Step 4 proves it before the page depends on it.
- **sendBeacon** may be dropped by some ad blockers; analytics failures never block navigation.

## Result

**Shipped.** `/` reads everything from Wix: the hero and banner carousels from the new CMS `Slides` collection (8 items, public read, seeded by the kit's `seed-cms.mjs` with 8 catalog photos uploaded), the five Sports tiles with their Wix images, New Arrivals (3) and Popular (4) from their curated categories, at Wix prices. It makes 7 sub-requests in two parallel waves (`src/server/home-data.ts`). A failed read hides its section; if every store read fails, an alert shows instead. Product cards and their bag links send `product_clicked`, and slide CTAs send `promotion_clicked`, through one typed `track()` with an `EventMap` catalog. The PostHog setup is committed: identify by member id only, `ph-no-capture` on member name and email, `mask_personal_data_properties`, URL stripping in `before_send`, and values from `astro:env` set in Wix env. `npm run check` and `npm run build` pass. Nothing released.

**Differed from the plan:**
- `before_send` strips the query and hash from **every absolute URL at any depth**, not only the four named keys. The capture test found the entry URL's query (an email in the test) in `$session_entry_url` and in nested web-vitals properties (`navigationURL`, `$current_url`).
- Added `ph-no-capture` to the account menu's name and email and to `/account`'s `<main>`. Autocapture records element text, and replay records the page; the plan had covered only event properties.
- Prices drop Wix's `.00` (`$139.00` → `$139`) in `ProductCard`, to match the design. Other amounts show as Wix formats them.
- The desktop banner photo uses `object-fit: contain`. A square photo cover-fitted into the wide, short banner cut through the shoe. The hero keeps `cover` (its frame is taller).

- **After the release:** the live capture test once found the test email inside a `$$heatmap` event, whose `$heatmap_data` is keyed by page URL (with its query). `before_send` now strips URL keys too. Verified by calling `before_send` on a heatmap-shaped event and by a real `$$heatmap` flush on dev, then released again.

**Lessons:**
- PostHog drops every event from a `HeadlessChrome` user agent as a bot (console warning). Capture tests override the UA with `Network.setUserAgentOverride`.
- CDP's Network domain shows `sendBeacon` requests with empty bodies. Wrap `navigator.sendBeacon` with `Page.addScriptToEvaluateOnNewDocument` to read payloads.
- PostHog copies the landing URL into session properties (`$session_entry_url`), web-vitals payloads and heatmap keys, so masking must walk nested values *and keys*, not a key list. Heatmaps flush on a timer: wait about 20 s in capture tests.
- `Page.navigate`'s `referrer` didn't reach PostHog (`$direct`). Navigate from a real page instead.
- The kit's CMS vertical deploys alongside storefront without touching shared files; its seed reports `itemsInCollection` as a built-in verify.

**One-pass prompt:** "Wire the home page to Wix: Sports subcategories, the new-arrivals and popular categories, and a CMS Slides collection seeded via the kit's CMS vertical from catalog photos. Bag button links to the product page. Track product_clicked and promotion_clicked through a typed PostHog event catalog; identify by id only; strip queries from every URL in before_send at any depth; ph-no-capture on member name/email; test with a non-headless UA and a sendBeacon wrapper."
