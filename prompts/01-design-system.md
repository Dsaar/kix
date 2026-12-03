# 01 · Design system

Status: done

<!-- review → approved → done, or dropped. Only the user approves. -->

**Request:** "Build the design system exactly as shown in the attached image." (image: one 1536×1024 sheet with Brand Colors, Typography, Buttons, Input Fields, Navigation, Product Card Variations, Thumbnails, Selectors, Badges, Icons)

## Goal

Kix gets its design tokens and UI primitives. Every later page (home, sign in, explore, product, cart) builds from them instead of picking its own colors and sizes. The store owner can open `/design-system` to see every token and primitive on one sheet that matches the attached design. Kix wordmark, product names and photos replace the Nike references. Shoppers see nothing new yet.

## Out of scope

- Real pages (home, explore, product, cart, sign in). The header, breadcrumbs and chips are built as primitives here but not yet mounted on site pages.
- Wiring to Wix data, cart behavior, wishlist, sharing, saving designs. Those buttons render and get focus but do nothing yet.
- The Astro 7 / `@wix/astro` 3 upgrade the kit templates expect (we're on Astro 5.18.2, `@wix/astro` 2.75.5). That gets its own plan before the kit is merged.
- Dark theme.
- Uploading photos to Wix Media.

## Decisions

- Font: **Archivo** variable, self-hosted via `@fontsource-variable/archivo` (its width axis), because Helvetica Now needs a paid license. Condensed text uses `font-stretch: 75%`, normal text `100%`. *(user chose)*
- Styling: **Tailwind 4** (`tailwindcss`, `@tailwindcss/vite`), because the kit's components theme from Tailwind `@theme` tokens. *(user chose)*
- Icons: **Lucide** (`@lucide/astro` for Astro, `lucide-react` for React twins), 24px, stroke 1.75. *(user chose)*
- Images: **stock photos** from Unsplash or Pexels. Each photo's license is checked and its source, photographer and license recorded. Only shoes with no visible brand logo or recognizable brand design, per AGENTS.md Brand. Any angle that can't be found gets a marked placeholder, listed in the report. *(user chose)*
- Contrast: in two places the design's colors fail contrast and get darkened. The card sale badge uses `--color-brand` (#E10600, 5.0:1) instead of white on coral (2.8:1). BESTSELLER text uses a darker blue `--color-info-strong` (#1D4ED8) instead of #2563EB (4.2:1). The palette hex values themselves stay as shown. *(user chose)*
- Also added: `@astrojs/check` (dev), because AGENTS.md's `npm run check` script doesn't exist yet, plus the `check` script itself.
- The design calls #E10600 "Primary", but in our CSS it's named `--color-brand`, and `--color-primary` is near-black #111111. The kit's components use `bg-primary` for their main buttons, and our main buttons are black. Both names are written into the sheet's labels and the CSS comments.
- Brand mark: a "KIX" text wordmark in Archivo 900 condensed italic. It's a marked placeholder (`data-placeholder="logo"`, plus a code comment) until a real logo exists.
- Copy swaps: "Helvetica Now" → "Archivo"; "Air Jordan 1 Retro" → "Kix Court 1 Retro"; the breadcrumb becomes "Home / Men / Kix Court 1 Retro / Customize". Product card names: KIX COURT 1 RETRO $229, KIX GLIDE HIGH $89, KIX HALFPIPE MID $229 (NEW), KIX VELO PREMIUM $309 (was $369). All other copy is as drawn.
- Ratings: there's no ratings data source. `StarRating` is built, and `ProductCard` shows it only when given a `rating`. The sheet passes sample ratings, labeled "Sample ratings" in the panel subtitle. The sheet is `noindex` and not linked from the site. Real pages show no stars until reviews exist.
- The sheet page lives at `/design-system`, has `noindex`, and isn't in navigation. A second page, `/design-system/twins`, shows each React twin next to its Astro original.
- React twins are built only for primitives a React island will need (the 3D customizer): Button, IconButton, Badge, ColorSelector, SizeSelector, QuantityStepper. They use the same classes.
- Interactive behavior uses native controls: swatches, sizes and thumbnails are radio groups, and chips are links with `aria-current`. Only the password reveal and quantity stepper need a small script.
- A focus ring (2px ink outline, 2px offset) is added to every interactive element. It isn't in the design, but keyboard users need it.
- Node: Wix CLI commands run with `PATH="$HOME/.nvm/versions/node/v24.22.3/bin:$PATH"`. The shell default is 22.15.0, and the CLI needs 24.18.0 or newer. This gets recorded in AGENTS.md at close-out.

## Context

- Read: `AGENTS.md`, `prompts/TEMPLATE.md`, `package.json`, `astro.config.mjs`, `src/layouts/Layout.astro`, `src/pages/index.astro`, `src/components/Welcome.astro`.
- Read the kit's storefront template in `node_modules/@wix/agent-skills/skills/wix-headless-templates/storefront/project/`. `src/styles/global.css` has its `@theme` token names: background, foreground, primary, primary-foreground, secondary, secondary-foreground, muted-foreground, border, destructive, radius-lg/md/sm, radius-control, font-sans. `src/wix/storefront/types.ts` has the `ProductSummary` DTO.
- Installed: astro 5.18.2, @astrojs/react 4.4.2, react 18.3.1, vite 6.4.6. npm latest: tailwindcss / @tailwindcss/vite 4.3.5 (peer vite ^5.2–^8 ✓), @lucide/astro 1.87.0 (peer astro ^4–^7 ✓), lucide-react 1.87.0 (peer react ^16–^19 ✓), @fontsource-variable/archivo 5.3.0.
- No earlier plans.

## Approach

**Canvas scale.** The sheet is 1536px wide, and its content maps to a 1440px page, so the scale is 1536 / 1440 = 1.067. Every size below has already been divided by 1.067 and rounded to the 4px grid (or 2px for small parts). Values marked *(est.)* were read off the image. Values marked *(given)* are printed on the sheet.

**Files and ownership.** Tokens and primitive styles go in `src/styles/global.css` (`@theme` block, then `@layer components`). The sheet's grid goes in `src/styles/site.css`. Primitives live in `src/components/ui/*.astro`, with React twins in `src/components/ui/react/*.tsx` using the same class names. Site-level compositions (Header, Logo) go in `src/components/site/`. Mock products go in `src/data/mock.ts`, typed as the kit's `ProductSummary` (a copy of the type lives in `src/data/types.ts` until the kit is merged). Photo credits go in `src/data/image-credits.ts`.

### Tokens (`@theme` in global.css)

Colors (given):

| Token | Value | Sheet name |
|---|---|---|
| `--color-brand` | #E10600 | Primary |
| `--color-ink` | #111111 | Black |
| `--color-background` | #F7F1E9 | Background |
| `--color-surface` | #EDE3DB | Surface |
| `--color-muted-foreground` | #6B7280 | Text Secondary |
| `--color-success` | #2F6B3A | Success |
| `--color-warning` | #F6A21A | Warning |
| `--color-info` | #2563EB | Info |
| `--color-sale` | #FF6B6B | Sale |
| `--color-border` | #E5E7EB | Border |

Kit aliases: `--color-foreground` and `--color-primary` → ink. `--color-primary-foreground` → #FFFFFF. `--color-secondary` → surface. `--color-secondary-foreground` → ink. `--color-destructive` → brand.

Proposed new tokens (not in the palette; estimated from the image):

| Token | Value | Used for |
|---|---|---|
| `--color-card` | #FFFFFF | buttons, inputs, header, chips |
| `--color-panel` | #FBF8F4 | sheet panels (text-secondary on it is 4.57:1 ✓; on Background only 4.31:1, so muted small text never sits directly on Background) |
| `--color-foreground-soft` | #4B5563 | breadcrumb ancestors |
| `--color-subtle` | #9CA3AF | decorative separators only, never text |
| `--color-ink-hover` | #6E6E6E | Hover state |
| `--color-ink-pressed` | #4A4A4A | Pressed state |
| `--color-disabled` | #D1D1D1 | Disabled state |
| `--color-info-strong` | #1D4ED8 | BESTSELLER text |
| `--color-sale-tint` | #FDE2E2 | 16% OFF badge background |
| `--color-info-tint` | #DCE8FB | BESTSELLER badge background |
| `--color-neutral-tint` | #ECECEC | LIMITED badge background, with foreground-soft text (6.7:1) |
| `--color-success-tint` | #DFEBDD | IN STOCK badge background |
| `--color-customize-ink` | #7A5536 | CUSTOMIZABLE text, on surface |
| `--color-tile-sand`, `--color-tile-mint`, `--color-tile-peach`, `--color-tile-blush` | #EEE7E1, #CFEDE6, #FCE3C3, #F9D5D3 | product photo tiles |

Type (given sizes/line heights): display 56/64, h1 40/48, h2 32/40, h3 24/32, body 16/24, small 14/20, caption 12/16. Proposed: title 20/28 (panel titles, est.), price 18/24 (est.), specimen 96/1 (the "Aa", est.).

Fonts: `--font-sans` is Archivo with system-ui fallback. `--font-display` is the same family, used with `--font-stretch-condensed: 75%`. Weights: 400, 500, 700, 900.

Condensed (display) text: headings, panel titles, swatch names, scale names, button/chip/badge/nav labels, product names, prices, the "Size" label. Normal width: paragraphs, subtitles, hex codes, inputs, breadcrumbs, thumbnail labels.

Radii: `--radius-sm` 2px (badges, quick-add), `--radius-control` 4px (buttons, inputs, sizes, thumbnails, photo tiles), `--radius-md` 8px (header, breadcrumb bar), `--radius-lg` 12px (panels, est.), pill 9999px (chips, swatches).

Spacing: Tailwind's 4px base. Borders: `--border-width` 1px, `--border-width-strong` 1.5px (selected states).

Motion: `--duration-fast` 120ms, `--ease-standard` cubic-bezier(.2,0,0,1). These apply to color/border transitions only, and are off when the visitor prefers reduced motion.

Breakpoints: Tailwind defaults (sm 640, lg 1024, xl 1280).

### Primitives (all measured at 1440)

- **Icon**: wraps Lucide at 24px, stroke 1.75, `aria-hidden` unless labeled.
- **Button** (`variant`: primary | secondary | outline; `size`: md 48h | sm 32h). Optional leading icon (20px), trailing chevron (20px, pinned right), padding-x 20, radius-control, label 16/24 display medium (sm: 12/16).
  - Primary: ink background, white text. Hover uses ink-hover, active ink-pressed, disabled uses the disabled color with white text.
  - Secondary: card background, 1px border, ink text centered.
  - Outline: transparent background, 1px border, leading icon ("Save Design").
  - Renders `<a>` when given `href`.
- **IconButton** (`variant`: outline | solid; 52×48 est.; radius-control). Needs `label` for aria-label. Outline is card + border. Solid is ink with a white icon.
- **Input** (48h, card background, 1px border, radius-control, padding-x 16, text body). Placeholder is muted. Optional leading icon (search). Focus border is ink. The `type="password"` version gets an eye toggle (eye/eye-off icon, `aria-pressed`) on the right.
- **Select**: native `<select>` styled 48h, 120 wide on the sheet, with a chevron-down at the right.
- **QuantityStepper**: 48h, 112 wide; three 36-wide cells (minus | value | plus) split by 1px border lines. Minimum 1, maximum from a prop. Buttons disable at the limits.
- **Badge** (`tone`):
  - new: brand background, white text
  - sale: sale-tint background, brand text
  - info: info-tint background, info-strong text
  - neutral: neutral-tint background, foreground-soft text
  - success: success-tint background, success text
  - customize: surface background, customize-ink text
  - card: brand background, white text, 20h, caption bold, padding-x 6

  Sheet badges are 28h, padding-x 12, radius-sm, 14/20 display medium uppercase.
- **Chip / ChipGroup**: 44h pill, padding-x 20, 14/20 display medium. Active is ink with white text (`aria-current="page"`). Inactive is card with a border. Gap 12. Scrolls sideways on phone.
- **Breadcrumbs**: 36h bar, card background, radius-md, padding-x 16, small text. Ancestors are foreground-soft links, separators are subtle "/" (aria-hidden), and the current page is muted with `aria-current="page"`.
- **Header** (`site/Header.astro`): 60h, card background, radius-md on the sheet (full-bleed on pages), padding-x 16.
  - Left: Logo.
  - Center-right: links MEN WOMEN KIDS CUSTOMIZE MEMBERSHIP, caption 12/16 display medium uppercase, gap 24. The active link is ink bold; the others are muted.
  - Right: bag and user icon buttons (bare 24px icons, gap 20).
  - Below 1024px the links hide and a menu icon shows (no drawer in this plan).
- **Logo** (`site/Logo.astro`): "KIX" wordmark placeholder, about 60×24.
- **ProductCard**:
  - Photo tile with aspect-ratio 5/4, radius-control, and a pastel tile background (`tile` prop).
  - Optional Badge (card tone) inset 8 at the top left.
  - Quick-add: a 24×24 ink square, radius-sm, white 14px bag icon, inset 8 at the bottom right, with aria-label "Add {name} to bag".
  - Name: 14/20 display medium uppercase, 16 below the tile.
  - Price: 18/24 display bold. On sale, the price is brand-colored and followed by the compare-at price, muted with a line-through, at 16.
  - Optional StarRating 8 below.
  - The whole card is a link; the quick-add is a separate button (not nested in the link).
- **StarRating**: five 14px stars with gap 2, filled ink, half star supported, and an `aria-label` of "4.5 out of 5".
- **ThumbnailStrip**: a radio group of 80×88 tiles (est.), gap 8, radius-control. Selected has a 1.5px ink border and an ink medium label. Others have muted labels (14/20, 12 below). Scrolls sideways on phone.
- **ColorSelector**: radio group of 32px circles (est., 28–32), gap 20. Selected gets a 2px ink ring 2px outside. Light colors get a 1px border. Each has a visually hidden name.
- **SizeSelector**: radio group in a 5-column grid of 48×32 cells (est.), gap 12×8, card background, border, radius-control, 14 display medium. Selected has a 1.5px ink border. Sizes out of stock are struck through and disabled (state built, not drawn in the design).

### Sheet page (`/design-system`)

- Layout: page background `--color-background`, padding 24.
- Grid rows (site.css; column gap 8, row gap 16, est.):
  1. Brand Colors · Typography · Buttons · Input Fields, `1.45fr 1.15fr 1.15fr 1fr`
  2. Navigation · Product Card Variations, `2fr 2.9fr`
  3. Thumbnails · Selectors · Badges · Icons, `2.1fr 1.2fr 1.1fr 1fr`
- Panel: panel background, radius-lg, padding 24. Title is 20/28 display bold. Subtitle is small muted, 4 below. Content starts 32 below.
- Panel contents follow the image left to right, top to bottom, with the copy swaps listed in Decisions.
  - Brand Colors: 5-column grid, 56px swatches; Background, Surface and Border swatches get a 1px border. Each has a name (14 display medium ink) and hex (12 muted).
  - Typography: specimen block (Aa 96 + "Archivo" h3) on the left. The scale table (Display…Caption with size/line height) is on the right in two columns, rows 28 apart.
  - Buttons: Add to Cart (primary, bag + chevron), Shop Now (secondary, chevron), four icon buttons (heart, share, bookmark outline; bag solid), state row (Default/Hover/Pressed/Disabled as sm buttons forced into each state), Save Design (outline).
  - Input Fields: search, Size select + stepper side by side, email, password. Gap 24.
  - Icons: a 5×4 grid of the twenty icons, in the image's order: search, user, shopping-bag, heart, menu / layout-grid*, chevron-left, chevron-right, chevron-up, chevron-down / plus, minus, x, square-arrow-out-up-right*, lock-keyhole* / truck, shield-check, rotate-cw, gift, star. (*closest Lucide match, confirmed against the image at build time.)
- Phone (<640px), stacking with the hierarchy kept:
  - All panels go to one column. Brand Colors becomes a 3-column grid. Typography stacks the specimen above the scale.
  - Buttons go full width. Select and stepper stay side by side.
  - Header shows logo, bag, user, menu. Chips scroll sideways.
  - Product cards go to 2 columns. Thumbnails scroll sideways. Sizes stay 5 columns. Badges go to 2 columns. Icons stay 5 columns.
- Tablet (640–1279): 2 columns per row.

### Stock photos

- Card photos: four unbranded sneakers that match the design's colorways (burgundy/white low, green/white high, tan high-top, navy/blue low).
- Thumbnails: six angles (side, front, back, top, bottom, 3/4) of one red/cream high-top, or the closest single-shoe set available.
- Downloads: about 2× display size (card 360w, thumbnail 160w), saved as WebP in `public/images/stock/`.
- Credits: each entry in `image-credits.ts` has file, source URL, photographer and license.
- Shoe colors are photo content, not tokens.

## Steps

- [x] 1. Baseline with Node 24 prefix: add `"check": "astro check"` and `@astrojs/check`. (check: `npm run check` and `npm run build` pass on the untouched project)
- [x] 2. Install tailwindcss, @tailwindcss/vite, @fontsource-variable/archivo, @lucide/astro, lucide-react. Add the vite plugin. Create `global.css` (Tailwind and the Archivo `wdth` import) and `site.css`. Import both in `Layout.astro`, and add `lang`, `title`, `description` and `noindex` props. (check: build passes; Archivo's width file exists in node_modules, otherwise stop and ask; the dev page's computed font-family is Archivo)
- [x] 3. Tokens: the full `@theme` block plus kit aliases. (check: `grep -rE '#[0-9a-fA-F]{3,6}' src --include=*.astro --include=*.tsx` finds no colors outside global.css; build passes)
- [x] 4. Icon, Logo, Button, IconButton. (check: on a draft `/design-system`, each variant renders inside a real `<button>` and as `<a>`; hover, active, disabled and focus-visible all apply, checking CSS order)
- [x] 5. Input, PasswordInput toggle, Select, QuantityStepper. (check: keyboard only, Tab reaches every control; reveal toggles type and `aria-pressed`; stepper stops at 1 and at max)
- [x] 6. Header, Breadcrumbs, ChipGroup. (check: the header switches to the menu icon below 1024; `aria-current` is set)
- [x] 7. `types.ts`, `mock.ts` (four products), StarRating, Badge, ProductCard. (check: `npm run check` passes with mock typed as `ProductSummary`; sale card shows brand price and struck-through compare price; no stars when there's no `rating`)
- [x] 8. ThumbnailStrip, ColorSelector, SizeSelector. (check: arrow keys move the selection in each group; selected styles match)
- [x] 9. React twins plus `/design-system/twins`. (check: each twin's HTML class list equals its Astro original's, compared in the browser console; screenshots side by side look identical)
- [ ] 10. *(deferred by the user, 2026-12-03: retry free stock at later image steps)* Stock photos and credits. (check: every photo has a credit entry with license; each file is under 150 KB; no visible brand marks when viewed at 2×)
- [x] 11. Assemble the sheet page at desktop, tablet and phone. (check: build passes; page has `noindex`)
- [x] 12. Visual compare loop at 1440 and 390 against the design until no fixable differences remain. (check: the report lists differences and estimated values)

Commit after each step.

## Files

- Create:
  - styles and data: `src/styles/global.css`, `src/styles/site.css`, `src/data/types.ts`, `src/data/mock.ts`, `src/data/image-credits.ts`
  - Astro primitives in `src/components/ui/`: `Icon`, `Button`, `IconButton`, `Input`, `Select`, `QuantityStepper`, `Badge`, `Chip`, `ChipGroup`, `Breadcrumbs`, `ProductCard`, `StarRating`, `ThumbnailStrip`, `ColorSelector`, `SizeSelector` (`.astro`)
  - React twins in `src/components/ui/react/`: `Button`, `IconButton`, `Badge`, `ColorSelector`, `SizeSelector`, `QuantityStepper` (`.tsx`)
  - site compositions: `src/components/site/Header.astro`, `src/components/site/Logo.astro`
  - pages: `src/pages/design-system/index.astro`, `src/pages/design-system/twins.astro`
  - photos: `public/images/stock/*.webp`
- Change: `package.json`, `package-lock.json`, `astro.config.mjs`, `src/layouts/Layout.astro`, `prompts/README.md`

## Acceptance criteria

- WHEN a visitor opens `/design-system` at 1440px, THE SITE SHALL show the ten panels in the design's three-row layout, with the given colors, type scale, copy (after the swaps) and component states.
- WHEN a visitor opens `/design-system` at 390px, THE SITE SHALL show one column with no horizontal page scroll; only the chip and thumbnail rows scroll sideways.
- WHEN any primitive is given a color, font, radius or motion value, THE SITE SHALL take it from a token in `global.css`.
- WHEN a keyboard user tabs through the sheet, THE SITE SHALL show a visible focus ring on every control, and arrow keys SHALL change color, size and thumbnail choices.
- WHEN the password eye is pressed, THE SITE SHALL toggle the field between hidden and visible and update `aria-pressed`.
- WHEN a product has no rating, THE SITE SHALL show no stars.
- WHEN search engines crawl `/design-system`, THE SITE SHALL tell them not to index it.
- WHEN a stock photo is shown, its source, photographer and license SHALL be recorded in `image-credits.ts`.

## Verification

- `npm run check` and `npm run build` (with the Node 24 prefix): output shown.
- Dev server on port 4321. Screenshots of `/design-system` at 1440 and at 390 (device emulation or a 390px iframe, scrolled so lazy images load), each next to the design, with a list of differences.
- Screenshot of `/design-system/twins`.
- Keyboard pass: a short screen recording or a list of the focus order.
- Contrast: the node script used in planning, re-run on the final token pairs. All text pairs ≥ 4.5:1 (≥ 3:1 for 24px+), shown as a table.
- Browser: Playwright MCP if connected, otherwise Claude in Chrome. If neither is available, I'll ask you before installing Playwright.

## Risks and open questions

- Estimated values: every *(est.)* value above came from a 1536px raster. Panel radius, panel color, the button state grays and the badge tints are the least certain.
- Stock photos: cut-out shoes on plain pastel backgrounds, with no logo, are rare, and a matching six-angle set of one shoe is rarer. Expect some placeholders or a mixed set, all listed in the report. Most stock sneakers are branded, so some colorways may not be possible.
- Archivo at 75% width is close to, but not the same as, Helvetica Now Display condensed. Headline widths will differ slightly.
- Version gap: the kit templates expect Astro 7 and `@wix/astro` 3, and this plan stays on Astro 5. Tailwind 4 works with both.
- Photos in `public/` ship with the site until they're moved to Wix Media in a later plan.
- Cost: no Wix AI credits, no paid services. Five new runtime dependencies plus one dev dependency (listed above).

## Result

**Shipped** on branch `design-system`:
- tokens in `global.css`
- 16 Astro primitives, plus Header and Logo
- 6 React twins
- `/design-system` (noindex), matching the design's three-row layout at 1440 and one column at 390
- `/design-system/twins`

`npm run check` reports 0 errors and `npm run build` passes.

**Deferred: step 10 (stock photos).** You don't need images yet. Retry free stock (Unsplash, Pexels, others) whenever a later step touches images. Stock search turned up mostly branded shoes (Nike, Puma) or lifestyle shots, and no six-angle set of one shoe. The cards and thumbnails therefore show marked placeholders (`Photo.astro`, `data-placeholder="photo"`). `src/data/image-credits.ts` is ready for the files. Unsplash's internal search endpoint was blocked as unauthorized; the official API needs an access key.

**Differences from the plan:**
- Steps 2–8 were committed as five commits grouped by component, not one per step.
- Values changed after comparing screenshots with the design:
  - panel padding: 20 top / 24 sides
  - title line height: 24 (was 28)
  - chips: 14px text with 16px padding (body text clipped the last chip)
  - swatches: 28px
  - field gap: 20
  - card name gap: 8
- New token `--color-brand-strong` (#C80500): sale-badge text, because brand red on its tint measured 4.06:1. Same fix as BESTSELLER.
- Icon `square-arrow-out-up-right` is renamed `square-arrow-up-right-exit` in Lucide 1.x.
- Shared icon constants live in plain `icon-config.ts`, so React islands never import Astro icon components.
- Color hex labels on the sheet are read from `global.css` at build time (`?raw`), so they can't drift from the tokens.

**Still estimated from the image:** panel color and radius, button state grays, badge tints, photo tile pastels, the 52×48 icon buttons, the 28px swatches, the 80×88 thumbnails, and every spacing value.

**Lessons:**
- A page-level `display: grid` with no columns grows to its widest child. Always set `grid-template-columns: minmax(0, 1fr)`.
- An Astro component's scoped `<style>` can't reach the root of a child component (the Lucide SVG), so primitive state styles go in `global.css`.
- Headless Chrome can screenshot pages without installing Playwright. For 390px, screenshot a 390px-wide iframe.

**One-pass prompt:** "Build plan 01's design system with Archivo, Tailwind 4 and Lucide; use placeholders for photos; check against the image at 1440 and 390."
