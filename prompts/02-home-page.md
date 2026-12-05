# 02 · Home page

Status: done

<!-- review → approved → done, or dropped. Only the user approves. -->

**Request:** "Build the complete home page from the attached design, the whole landing page from the header and hero down to the footer, using only our design system components. Use placeholder data shaped like the store data types the wix headless kit skill ships so we can swap in real Wix data later. Match the design at desktop and phone width, then release it." (image: one 774×2032 home page design: header, hero carousel, Shop by Category, New Arrivals, a "Limited collection" banner carousel, Popular Right Now, Members Get More, footer)

## Goal

Shoppers landing on `/` see the Kix home page from the design: a hero carousel of featured shoes, five category tiles, three new arrivals, a collection banner, four popular shoes and the site footer, all at 1440px and 390px. Every list reads from mock data shaped like the kit's `ProductSummary` and `Category` DTOs, so wiring it to Wix later means swapping the imports for kit calls. The page is released to the live Wix site.

## Out of scope

- Wiring to Wix data (catalog, categories, cart). Quick-add buttons render and take focus but do nothing, as in plan 01. The kit's `QuickAdd` replaces them when the store is wired.
- The pages the home page links to (`/shop`, `/category/<slug>`, `/products/<slug>`, `/men`, footer pages). Those links return 404 until their plans ship.
- The newsletter signup (hidden, per your answer) and social icons. The kit's Forms vertical or Wix email marketing gets its own plan.
- Star ratings: no review data exists (plan 01 decision), so cards show no stars.
- The mobile nav drawer (the menu icon still does nothing, as in plan 01).
- Analytics: PostHog isn't set up yet (no `src/scripts/analytics.ts`).
- Uploading photos to Wix Media.

## Decisions

- **Scale: design-system sizes, wide grids.** *(user chose)* The design is drawn at about 1.185 page px per image px: its "Shop Now" button is 81 px tall at 2× zoom, which is our 48px button. At 1440 every type size, button and header uses the existing design-system values. Grids and photo tiles stretch to fill the width, so tiles are larger than in the image.
- **Members Get More: built, but off the live page.** *(user chose)* The section renders from `memberPerks` in mock data and shows only when `memberPerksConfirmed` is `true`. That flag stays `false` until you confirm the policies (free shipping over $100, 30-day returns, early access) and set them up in Wix. `PerkCard` is shown on `/design-system` so it can be checked.
- **Newsletter: not built.** *(user chose)* The footer keeps its fifth grid column empty, so adding the newsletter later doesn't shift the layout.
- **Release with placeholders.** *(user chose)* Any photo still missing after the stock search shows a marked placeholder, and the report lists each one.
- **Photos:** free stock (Unsplash, Pexels or other free sources), per AGENTS.md. Only shoes with no visible logo or recognizable brand design, retried in this plan. Credits go in `image-credits.ts`.
- **Page background: white** (`--color-card`), as the design shows (sampled #FFFFFF). The warm tones move to the hero (#F2E7DD) and the banner (#CAB8B4). This also fixes small muted text, which fails contrast on `--color-background` (4.31:1) and passes on white (4.83:1). `Layout` gets a `surface` prop for this.
- **Carousels:** both are real carousels with four slides each, from `heroSlides` and `featureSlides` in mock data. They scroll-snap with swipe, have dots, and the hero also has arrows. No autoplay. Left/Right arrow keys work when the carousel has focus, and smooth scrolling is off when the visitor prefers reduced motion. Slide 1 of each uses the design's copy; slides 2–4 are new Kix copy (listed below).
- **Slides aren't a kit DTO.** They're Kix's own editorial content (a future Wix CMS collection), typed in a new `src/data/content-types.ts`, not in `types.ts`, which stays a pure copy of the kit's DTOs.
- **Products:** the mock catalog grows from 4 to 9 Kix products, so the home rows match the design's prices without badges. The existing four keep their data, because the sheet uses them.
  - New Arrivals: Kix Court 1 Retro $229, Kix Glide High $89, Kix Strata High $279 (new).
  - Popular: Kix Torque High $349, Kix Kickflip Mid $229, Kix Aero Premium $309, Kix Drift Premium $95 (all new).
- **Categories:** Lifestyle, Running, Basketball, Skate, Training, as `Category` DTOs in mock data. Each tile links to `/category/<slug>` and shows the category's own `imageUrl`, as the kit's home contract requires.
- **Truthful headings, once wired:**
  - New Arrivals = `searchCatalog` with sort `newest` (exists in the kit: `createdDate DESC`). "View All" goes to `/shop?sort=newest`.
  - Popular Right Now = a merchant-curated Wix category `popular` (`fetchProductsByCategory`). Wix has no sales ranking; the owner picks. "View All" goes to `/category/popular`.
  - Shop by Category "View All" goes to `/shop`.
- **Header on pages:** the full-bleed header gets a `page` layout matching this design. The nav sits centered between the logo and the icons, with 14px links (the sheet's 12px is the framed variant) and a 40px gap. No link is marked current on home, because home isn't the Men page (the design shows MEN bold).
- **One `h1`:** a visually hidden "Kix sneakers: spin, recolor, wear" heading. Each slide's headline is an `h2`, because four slides would otherwise mean four `h1`s.
- **Brand swaps:** the Nike swoosh becomes the KIX placeholder wordmark (header and footer). "© 2024 Nike, Inc." becomes "© 2026 Kix. All rights reserved." "About Nike" becomes "About Kix". The other footer copy stays as drawn.
- **Branch:** work happens on a new branch `home-page`, cut from `design-system`.
- **Release:** `npm run release -- --version-type minor --comment "Home page (plan 02)"` with the Node 24 prefix. You asked for it in the request; approving this plan confirms it.

## Context

- Read: `AGENTS.md`, `prompts/01-design-system.md`, `src/styles/global.css`, `src/styles/site.css`, all of `src/components/ui/*`, `src/components/site/*`, `src/data/*`, `src/layouts/Layout.astro`, `src/pages/index.astro`, `astro.config.mjs`, `wix.config.json`.
- Skill loaded: `wix-headless-kit`. Read `wix-headless-templates/storefront/INSTRUCTIONS.md`, which holds the home page contract ("what the store sells and one shopping action in the first screen; real products under truthful headings; category tiles → `/category/<slug>` with that category's image"), and the `catalog.ts` exports (`searchCatalog`, `fetchProducts`, `fetchProductsByCategory`, `fetchCategories`) plus `CATALOG_SORTS.newest` in `catalog-core.ts`.
- Lucide 1.87 (installed) has no brand icons (no Instagram, X, YouTube or Facebook), so the design's social row can't come from our icon library.
- Design measured from 2× crops and pixel samples (headless Chrome canvas).
- Builds on plan 01 (tokens, primitives, Header, Logo, ProductCard, Photo, `image-credits.ts`).

## Approach

**Who owns what.**
- Mock data: `src/data/mock.ts`, typed with the kit's DTOs. Slides and perks use the new `content-types.ts`.
- Primitives and their styles: `src/components/ui/` and `global.css`.
- Home sections are compositions in `src/components/home/`. They use only primitives and pass layout classes.
- Footer: `src/components/site/Footer.astro`.
- Page sizes and grids: `site.css`.
- Photos: `public/images/stock/` with credits.

When the page is wired, `index.astro`'s frontmatter swaps the mock imports for `fetchCategories()`, `searchCatalog({ sort: 'newest', limit: 3 })` and `fetchProductsByCategory(popularId, { limit: 4 })` (kit calls, two to three requests, well under the 20 sub-request limit).

All sizes are at 1440, in page px. Values marked *(est.)* were measured from the image at 1.185 px per image px.

### New tokens (global.css)

| Token | Value | Used for |
|---|---|---|
| `--color-tile-cream` | #F2E7DD | hero background *(sampled)* |
| `--color-tile-rose` | #CAB8B4 | banner background *(sampled)* |
| `--color-tile-sky` | #DEF7F4 | Running tile, Glide High *(sampled)* |
| `--color-tile-lavender` | #CED1E8 | Training tile, Aero Premium *(sampled)* |
| `--color-tile-lilac` | #EFDCFE | Drift Premium *(sampled)* |
| `--color-tile-clay` | #E7C5B4 | Strata High *(sampled)* |
| `--shadow-control` | 0 1px 3px rgb(17 17 17 / 0.12) | round carousel arrows *(est.)* |
| `--text-display--line-height-tight` | 3.5rem | two-line slide headlines (56/56; the design's line pitch is 57) |

The other tiles reuse existing tokens: sand (Lifestyle, Court 1 Retro), peach (Basketball, Kickflip Mid), blush (Skate), mint (Torque High). Members boxes use `--color-panel`, and the footer divider uses `--color-border`.

### Primitive changes (all shown on `/design-system`)

- **Layout:** `surface?: 'background' | 'card'` prop. `card` adds `.surface-card` to `<body>` (white).
- **Header:** `layout?: 'sheet' | 'page'`.
  - `page`: 60h, white, padding-x 40.
  - Logo left, nav centered (links `--text-small` 14/20, gap 40), bag and user at the right, gap 16.
  - Below 1024: unchanged (logo, bag, user, menu; padding-x 16).
- **IconButton:** new `round` variant: 36×36, `--radius-pill`, card background, `--shadow-control`, 20px icon. The React twin gets the same variant.
- **ProductCard:** `size?: 'sm' | 'md' | 'lg'` (default `sm` = today's card, unchanged).
  - `md` (4-up): 1/1 photo. Name 14/20 medium uppercase, 12 below. Price `--text-body` 16/24 medium, 4 below. Quick-add 36×36, radius-control, 18px icon, inset 8.
  - `lg` (3-up): 9/8 photo. Name 16/24 medium uppercase and price 18/24 medium on one row (space-between), 12 below, padding-x 4. Quick-add 44×44, 20px icon, inset 8.
  - The tile list grows to: sand, mint, peach, blush, sky, lavender, lilac, clay.
- **New `CategoryCard`:** a link with a square photo tile (radius-control, `tile` prop) and a label (14/20 condensed medium, ink) 12 below, padding-x 4.
- **New `SectionHeader`:** an `h2` (`--text-h2` 32/40, condensed bold) and an optional "View All" link (14/20 condensed medium, ink, underline on hover), baseline-aligned, space-between.
- **New `PerkCard`:** panel background, radius-control, padding 16/20, row gap 20.
  - Icon 28 *(est.)*.
  - Title 16/24 condensed medium ink, text 14/20 muted normal width.
- **New `Carousel`** (`Carousel.astro` + a small inline script, the same pattern as Input's reveal):
  - Props: `label`, `count`, `dots: 'light' | 'dark'`, `arrows: boolean`, a slot of slides.
  - Track: `display: grid; grid-auto-flow: column; grid-auto-columns: 100%`, `overflow-x: auto`, `scroll-snap-type: x mandatory`, scrollbar hidden.
  - Markup follows the WAI carousel pattern: `role="region"`, `aria-roledescription="carousel"`; each slide is `role="group"`, `aria-roledescription="slide"`, `aria-label="n of 4"`, and off-screen slides are `inert`.
  - Dots: 24×24 buttons holding a 10px dot, `aria-label="Show slide n"`, `aria-current` on the active one. Active dot is ink. Inactive is `--color-disabled` (dark variant) or `--color-card` (light variant).
  - Arrows: two `round` IconButtons, `chevron-left`/`chevron-right` swapped for `arrow-left`/`arrow-right` (added to the icon registry), gap 12.
  - The script syncs the dots on `scrollend` (with a `scroll` debounce fallback), handles arrow and dot clicks with `scrollTo`, and adds Left/Right keys on the region.
- **Icon registry:** add `arrow-left`, `arrow-right`, `refresh-ccw` (the returns perk; closest to the design's circular arrows), `lock` (the access perk), and `truck` (already there).

### Home page layout (1440)

Page: `Layout surface="card"`, `Header layout="page"`, then `<main>`:

1. **Hero** (`home/HeroCarousel.astro`)
   - Frame: margin 20 sides, 20 below the header *(est.)*, height 480 *(est. 478)*, square corners, `tile-cream`.
   - Each slide is a 2-column grid: text `minmax(0, 45%)`, photo `1fr`. The text column is padded so it lines up with the section content (56 from the viewport edge), vertically centered.
   - Eyebrow: `--text-title` 20/24 condensed, weight 600, uppercase.
   - Headline: `h2`, `--text-display` 56 with the tight 56 line height, condensed bold, uppercase, max-width 26rem *(est.)*, 12 below the eyebrow.
   - Subtitle: `--text-title` 20 at line height 28, normal width, `--color-foreground-soft` (5.9:1 on cream), 12 below.
   - CTA: primary Button, min-width 10.25rem (165) *(est.)*, 24 below the subtitle.
   - Photo: object-fit contain, filling the right column.
   - Controls row, its center 34 above the frame bottom: dots at the text inset (dark), arrows at right 28.
2. **Shop by Category** (`home/CategoryRow.astro`): sections sit in a container with padding-x 56, 40 below the hero *(est. 36)*.
   - `SectionHeader` "Shop by Category" with View All, 20 above the grid.
   - Grid of 5 equal columns, gap 16. Tiles are square (about 253px).
3. **New Arrivals** (`home/ProductRow.astro`, `size="lg"`): 64 below the previous section. 3 columns, gap 32. Tiles: sand, sky, clay.
4. **Feature banner** (`home/FeatureCarousel.astro`)
   - Frame: margin 20 sides, 64 above, height 344 *(est. 345)*, `tile-rose`.
   - Text column as in the hero, but the eyebrow is weight 500 and the subtitle is ink (`--color-foreground-soft` is 3.9:1 on rose and fails).
   - CTA "Explore", min-width 10.25rem.
   - Dots (light) at the bottom right: center 35 above the bottom, last dot center 52 from the right. No arrows.
5. **Popular Right Now** (`ProductRow`, `size="md"`): 48 below the banner *(est.)*. 4 columns, gap 32. Tiles: mint, peach, lavender, lilac.
6. **Members Get More** (`home/MemberPerks.astro`): renders only when `memberPerksConfirmed`.
   - 64 above, then `SectionHeader` with no link.
   - 3 columns, gap 20. PerkCards: truck "Free Shipping / On orders over $100", refresh-ccw "Easy Returns / 30-day return policy", lock "Exclusive Access / Early drops & member-only releases".
7. **Footer** (`site/Footer.astro`)
   - 1px `--color-border` top rule, inset 20, 40 below the last section. Padding: 32 top, 40 bottom, 40 sides.
   - Grid `minmax(0,2fr) repeat(3, minmax(0,1fr)) minmax(0,2fr)`, with the last column empty (the newsletter's place).
   - Brand column: Logo, then "© 2026 Kix. All rights reserved." (caption 12/16, muted, normal width) 12 below.
   - Link columns:
     - Heading: caption 12/16, weight 600, ink, normal width.
     - Links: caption 12/16 muted, 8 below the heading.
     - Rows are 24 apart. The design draws them about 17 apart; 24 keeps each tap target at least 24px.
   - Columns: Shop (Men, Women, Kids, Customize, Sale), Support (Help Center, Shipping, Returns, Order Status, Size Guide), Company (About Kix, Sustainability, Careers, Investors, News). Each links to `/<slug>`.

**Slide copy:**
- Hero (CTA → product page):
  1. "New release" / "Kix Court 1 Retro" / "Timeless style. Reimagined for today." / Shop Now
  2. "New release" / "Kix Strata High" / "Strap in. Stand out." / Shop Now
  3. "Make it yours" / "Design your pair" / "Spin it. Recolor every part. Wear what you made." / Customize → `/customize`
  4. "Just in" / "Kix Glide High" / "Light on its feet. Built to move." / Shop Now
- Banner (CTA → `/shop` or a category):
  1. "Limited collection" / "Built for what's next" / "Icons, reimagined." / Explore
  2. "Court classics" / "High tops, higher game" / "Made for the hardwood. Worn everywhere." / Explore → `/category/basketball`
  3. "Skate" / "Grip. Flip. Repeat." / "Built to take the hits." / Explore → `/category/skate`
  4. "Run club" / "Miles start here" / "Light, quick, ready to go." / Explore → `/category/running`

### Phone (390) and tablet

Phone stacks each section and keeps the hierarchy. Gutter is 16.
- **Header:** unchanged (logo, bag, user, menu).
- **Hero and banner:**
  - Frame margin 12, auto height.
  - Text block first (padding 24), then the photo as a 4/3 band, then the controls row.
  - Eyebrow body 16/24, headline `--text-h1` 40 at line height 40, subtitle body 16/24.
- **Shop by Category:** horizontal scroll-snap row. Tiles 9.5rem wide, gap 12, bleeding to the screen edges with 16 padding.
- **New Arrivals:** horizontal scroll-snap row, cards 80% wide, gap 16.
- **Popular:** 2 columns, gap 16 × 24.
- **Members:** 1 column.
- **Footer:** brand block, then the three link columns in a 3-column grid. The empty newsletter column collapses.
- **Tablet:** from 768 (md), hero and banner go side by side. From 1024 (lg), categories go to 5 columns and Popular to 4. New Arrivals goes to 3 columns from 640 (sm).

### Photos

- Search Unsplash, Pexels and other free sources by web search, and the official APIs if a key is in `.env.local`. Never Unsplash's `napi`.
- Wanted, matching each slot's colorway as closely as unbranded stock allows:
  - 4 hero shoes and 4 banner shoes: side profile on a plain background, about 1200w.
  - 5 category photos: about 600w.
  - 7 card photos: about 840w.
- Downloads use the CDN's resize and format parameters (Unsplash `w=…&fm=webp&q=75`; Pexels `w=…`), each under 200 KB, saved in `public/images/stock/`. Each one is recorded in `image-credits.ts` (file, source URL, photographer, license).
- Anything not found stays `file: null` (a marked placeholder).

## Steps

- [x] 1. Branch `home-page` from `design-system`. Add the tokens, the `surface` prop and the icons. (check: `npm run check` passes; the hex grep finds no colors outside global.css)
- [x] 2. Header `page` layout, IconButton `round` (Astro and React twin), SectionHeader, CategoryCard, PerkCard, ProductCard sizes. Add each to `/design-system` in a new "Home" row. (check: sheet renders each variant; the twin's class list matches; existing sheet cards are unchanged in a before/after screenshot)
- [x] 3. Carousel primitive. (check: on the sheet, a 4-slide demo moves by arrows, dots, Left/Right keys and swipe-width scroll; `aria-current` and `inert` follow the visible slide; no autoplay)
- [x] 4. `content-types.ts`, plus the catalog growth, categories, slides and perks in `mock.ts`. (check: `npm run check` passes with every list typed as kit DTOs or the new content types)
- [x] 5. Footer and home sections, then `index.astro` replacing the Wix starter `Hero`/`Welcome`. Delete those two starter components and `src/assets/*.svg` if nothing else imports them. (check: `/` renders every section at 1440; Members is absent; flipping the flag locally shows it)
- [x] 6. Stock photo search and download, with credits. (check: each file has a credit with a license, is under 200 KB, and shows no brand marks at 2×)
- [x] 7. Phone and tablet layouts. (check: no horizontal page scroll at 390; only the category and arrivals rows scroll sideways)
- [x] 8. Visual compare loop against the design at 1440 and 390 until no fixable differences remain. (check: the report lists every remaining difference and every estimated value)
- [x] 9. `npm run check`, `npm run build`, then release. (check: the release output's URL answers 200 and its HTML has the h1 and the hero copy)

Commit after each step.

## Files

- Create:
  - data: `src/data/content-types.ts`
  - primitives (`src/components/ui/`): `Carousel.astro`, `SectionHeader.astro`, `CategoryCard.astro`, `PerkCard.astro`
  - site chrome: `src/components/site/Footer.astro`
  - home sections (`src/components/home/`): `HeroCarousel.astro`, `CategoryRow.astro`, `ProductRow.astro`, `FeatureCarousel.astro`, `MemberPerks.astro`
  - photos: `public/images/stock/*`
- Change: `src/styles/global.css`, `src/styles/site.css`, `src/layouts/Layout.astro`, `src/components/site/Header.astro`, `src/components/ui/IconButton.astro`, `src/components/ui/react/IconButton.tsx`, `src/components/ui/ProductCard.astro`, `src/components/ui/icon-config.ts`, `src/components/ui/icons.ts`, `src/components/ui/react/icons.ts`, `src/data/mock.ts`, `src/data/image-credits.ts`, `src/pages/index.astro`, `src/pages/design-system/index.astro`, `prompts/README.md`
- Delete: `src/components/Hero.astro`, `src/components/Welcome.astro`, `src/assets/*.svg` (Wix starter leftovers, if unused)

## Acceptance criteria

- WHEN a shopper opens `/` at 1440px, THE SITE SHALL show the header, hero carousel, Shop by Category (5), New Arrivals (3), feature banner, Popular Right Now (4) and footer in the design's order, at design-system sizes.
- WHEN a shopper opens `/` at 390px, THE SITE SHALL show the same sections stacked, with no horizontal page scroll; only the category and arrivals rows scroll sideways.
- WHEN a shopper presses a hero arrow, a dot or a Left/Right key on a focused carousel, THE SITE SHALL show that slide and mark its dot current; no slide changes on its own.
- WHEN a category tile is clicked, THE SITE SHALL go to `/category/<slug>`; a product card goes to `/products/<slug>`.
- WHEN `memberPerksConfirmed` is false, THE SITE SHALL render no Members Get More section.
- WHEN any section reads products or categories, THE SITE SHALL take them from data typed as the kit's `ProductSummary` / `Category`.
- WHEN a product has no rating, THE SITE SHALL show no stars.
- WHEN a stock photo is shown, its source, photographer and license SHALL be in `image-credits.ts`; a missing photo SHALL show the marked placeholder.
- WHEN the page loads, THE SITE SHALL have one `h1`, a title, a meta description and `alt` text on every product image.

## Verification

- `npm run check` and `npm run build` (Node 24 prefix), output shown.
- Headless Chrome screenshots of `/` at 1440 (full page) and at 390 (a 390px iframe, scrolled so lazy images load), each next to the design, with a list of differences.
- `/design-system` screenshot showing the new Home row.
- Carousel keyboard pass, listing the focus order and each key's effect.
- A contrast table for the new text pairs (foreground-soft on cream, ink on rose, muted on white, muted on panel), from a node script.
- Release output, plus `curl -sI` and `curl -s | grep` against the live URL copied from that output.

## Risks and open questions

- **Photos:** unbranded cut-out shoes on plain backgrounds are rare (plan 01 found none). Expect many placeholders on the live site; each one is listed.
- **Dot contrast:** inactive dots as drawn are below 3:1 against their backgrounds (light gray on cream, white on rose). The hero also has arrows, and both carousels take keys and swipe, but a mouse-only user relies on the banner's faint dots. If you'd rather, the inactive dots can be darkened in the build, as plan 01 did for badges.
- **Dead links and buttons on live:** nav, footer, category, product and "View All" links 404 until their pages ship, and quick-add does nothing.
- **"Limited collection"** is the design's copy. It implies scarcity we can't back with data, so replace it when real collection content exists.
- **Estimated values:** every *(est.)* value, the tile and banner colors (sampled from photos, so shading affects them), and the Archivo-for-Helvetica width difference in headlines.
- **Cost:** no Wix AI credits, no paid services, no new dependencies. The release replaces the live site's current Wix starter page.

## Result

**Shipped** on branch `home-page` and released (minor) to https://headless-ryngfifbmrx-danieljoshuasaar-1410.wix-site-host.com.
- **Home page `/`:** header, hero carousel, Shop by Category, New Arrivals, feature banner, Popular Right Now and footer. Members Get More is built but hidden behind `memberPerksConfirmed = false`.
- **Primitives:** new `Carousel`, `CarouselSlide`, `SectionHeader`, `CategoryCard` and `PerkCard`. `ProductCard` gets sizes `md`/`lg`, `IconButton` gets a `round` variant, `Header` gets `layout="page"` and `Layout` gets `surface="card"`. All of them are on `/design-system` in a new Home row.
- **Data:** the mock catalog has 9 products, 5 categories, 8 slides and 3 perks, typed with the kit's DTOs plus `content-types.ts`.

`npm run check` reports 0 errors and `npm run build` passes. At 390 the page has no horizontal scroll, one `h1`, and `alt` on every image.

**Differences from the plan:**
- **Carousel files:** one `home/PromoCarousel.astro` with `hero` and `feature` variants replaces `HeroCarousel` and `FeatureCarousel`, because they differed only in tile, dots and arrows. `CarouselSlide.astro` became its own primitive, which holds the slide role and label and the `inert` state.
- **Hero order:** the Kix Strata High slide moved to first, because it's the only hero with a real photo. The design's copy ("Timeless style. Reimagined for today.") is on slide 2.
- **Photo format and fit:** photos are JPEG, not WebP, because the Burst CDN ignores its format parameter. Promo photos use `object-fit: cover`, because the stock photos are rectangles, not cut-outs.
- **Commit order:** step 4's mock data landed in step 2's commit, because the sheet's Home row needed `categories`.
- **Hero text height:** the hero text column was 513px tall inside a 480px slide, because the photo's intrinsic height stretched the auto grid row. Fixed with `grid-template-rows: minmax(0, 1fr)`.
- **Section spacing:** spacing after carousels uses classes (`home-after-hero`, `home-after-banner`), not `.home-hero + .home-section`, because Astro 5 renders the Carousel's `<script>` right after it.
- **Slide typography:** slide type styles (`.promo-*`) live in `global.css`, with phone sizes stepped down (eyebrow 16, headline 40/40, subtitle 16).

**Photos:** 5 files fill 6 of the 20 home slots. The Strata High photo is used twice, on its hero slide and its card.
- All come from Burst (shopify.com/stock-photos): 4 under Burst Some Rights Reserved and 1 under CC0. Each is credited in `image-credits.ts`.
- Real photos: Running, Skate and Training tiles; Strata High (hero and card); Torque High card.
- Still marked placeholders (14): hero slides 2–4, all 4 banner slides, Lifestyle and Basketball tiles, and 5 cards (Court 1 Retro, Glide High, Kickflip Mid, Aero Premium, Drift Premium).
- Rejected: Pexels 14174467 (a Yeezy 700 design) and 2529148 (Nike swoosh).

**Remaining differences from the design:**
- Photo placeholders (above).
- Stock photos are studio shots on white brick and wood or plain light gray, not cut-outs on pastel tiles.
- No stars.
- No social icons or newsletter.
- Perks hidden.
- No nav item marked current.
- Footer links are 24px apart (design: about 17) for tap targets.
- Archivo is slightly wider than the design's condensed face.
- Inactive carousel dots fail 3:1 contrast as drawn (1.25:1 on cream, 1.90:1 on rose). This is left as drawn, per Risks.

**Measured against the design (1440):**
- hero 480 tall, text block starting 110 below the frame top (design 108)
- carousel controls centered 34 above the frame bottom
- arrows 28 from the right
- sections 40 after the hero, 64 between sections, 48 after the banner

**Still estimated:** tile and banner colors (sampled from photos), `--shadow-control`, the headline max-width (22rem), quick-add sizes (36 and 44), the perk icon size (28), and all spacing.

**Lessons:**
- Astro 5 renders a component's `<script>` right after its first use, so `A + B` sibling selectors across such a component never match. Use explicit layout classes.
- An `<img>` with `width`/`height` attributes grows an auto grid row to its intrinsic height. Pin fixed-height grids with `grid-template-rows: minmax(0, 1fr)`.
- Burst (shopify.com/stock-photos) is the one free source that had unbranded product shoes: the Shopify Partners studio set, plus some CC0 shots. Its CDN serves JPEG at `?width=N`, and each photo's page gives the photographer and license.
- Check port 4321 before starting a dev server: one may already be running for this project.
- Design images may be drawn at a smaller scale than 1440. Check by measuring a known primitive (a 48px button) before planning sizes.

**One-pass prompt:** "Build plan 02's home page at design-system sizes with wide grids; perks and newsletter hidden; Burst stock photos with placeholders for the rest; then release."
