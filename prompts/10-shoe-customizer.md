# 10 · Shoe customizer: recolor each part in 3D, buy it with a design code, save it to the account

Status: done

<!-- review → approved → done, or dropped. Only the user approves. -->

**Request:** "When a shoe is shown in 3D on the product page, add a Customize option there where shoppers change the color of each part the model has, starting from the color they picked. Whatever customization they have picked, show it in the circle beside the color variants with circles showing different colors they choose in proportions. Signed in shoppers can save the design to theri account and open it again later. Use our design system, since there is no design for this panel."

## Goal

On `/products/<slug>`, while the 3D shoe shows, a shopper presses **Customize**. A panel opens with the shoe's named parts and a set of colors. They pick a part, pick a color, and the 3D shoe changes at once. Every part starts in the colorway they had picked.

As soon as one part differs, a new circle appears after the color swatches. It is a pie of the design's colors, each slice sized by how much of the shoe that color covers, and it's checked.
- **Add to Cart** buys the base colorway in the picked size. The line carries a **Design code** the owner can read on the order: the code plus each part's color.
- **Signed-in shoppers** can save the design. They find it again in the panel (for that shoe) and on `/account` (all shoes), and a link reopens it in 3D.
- **Guests** see "Sign in to save". Their draft survives the trip through sign-in.

## Out of scope

- A price for custom designs (same price as the colorway), and any production or fulfillment flow. The owner reads the design from the order line.
- Photos of the custom design: the gallery, cart line and order show the base colorway's photo.
- Renaming designs, sharing designs with others, opening another member's design, and a guest link that rebuilds a design from its code.
- Customizing outside the product page (cards, explore), materials or textures (color only), and logos or text on the shoe.
- The cart page (its own design and plan). This plan proves the design code reaches the cart through the cart API and Wix's hosted checkout.
- PostHog insights or dashboards, and releasing.

## Decisions

- **Shoppers recolor named parts, not zones.** *(You chose.)* Each distinct `label` in the model's `parts` is one row, so 3 to 8 rows per shoe (Court 1 Retro has 6, Meridian Premium 7). Meshes that share a label, such as Circuit Trainer's four "Lace loop" meshes, share one color.
  - Each part starts at its zone's hex in the picked colorway's preset. A zone with no preset color keeps the model's own material color, read back as sRGB hex.
  - Known limit: fused parts stay fused. Black / Crimson, Graphite / Volt and Grape / Teal accents are still painted into other meshes, and Nightshift High's "Upper, collar and laces" is one part.
- **Colors: this shoe's colors, a curated palette, and any color.** *(You chose; I asked about ~16 colors, and the list below has 20.)* The color row for the chosen part shows, in order:
  1. Every hex the product's presets use, deduplicated, so the catalog colorways are one tap away.
  2. A palette of about 20 shoe colors in `src/data/customizer-palette.ts` (name + hex): White, Sail, Bone, Gum, Wheat, Mocha, Stone, Graphite, Black, Crimson, Team Red, Coral, Volt, Sage, Forest, Sky, Ocean, Navy, Grape and Petal. Final list and hexes are set in step 3. This is shoe color data, like the CMS presets, so it isn't a UI token.
  3. A "More colors" swatch: a native `<input type="color">` drawn as a swatch with Lucide `pipette`. It previews on `input` and commits on `change`.
  - Swatch names are the accessible labels. A color from the picker is named by its hex.
- **The custom circle.** The `ColorSelector` twins gain an optional `custom` swatch after the catalog swatches. It's the same 28px `.swatch` with a `.swatch-dot--pie` whose background is a `conic-gradient` of the design's colors.
  - Slices merge parts with the same hex, run largest first from 12 o'clock, and are sized by surface area. The viewer adds up each part's triangle area at load and reports each label's share. Shares are saved with the design, so `/account` draws the pie without loading a model.
  - It appears when any part differs from the base colorway, or when a saved design or a guest draft is restored. It stays in the row (radio value `custom`) until Reset.
  - Picking a catalog swatch shows that colorway and keeps the design, and picking the circle shows the design again.
  - The color label reads "Color: Custom design (from Team Red / White)", and its accessible name is "Custom design".
  - Changing a part while a catalog swatch is checked starts a new design from that colorway and checks the circle. If an earlier design exists, it's replaced, and an inline line says so: "Started a new design from Black / Sail."
- **The Customize entry point sits on the 3D stage.** "There" in the request means the 3D view.
  - While 3D shows, a second pill, **Customize** (Lucide `palette`, `Button pill`), appears beside the "Photos" pill. In photos mode it isn't there. Disabled 3D (no model, no WebGL) means no customizer.
  - Pressing it opens the panel in the buy column, right under the Color row, and moves focus to the panel's first part chip. The pill shows `aria-pressed`.
- **Panel** (`components/product/CustomizePanel.tsx`), built from existing primitives:
  - Header: "Customize" (`font-condensed text-h4 font-bold uppercase`) with an `IconButton` "Close customize" (Lucide `x`).
  - "Part": a radio group of chips, one per named part, in model order, wrapping. Each chip has a small dot of the part's current color.
  - "Color for {part}": the swatches above.
  - Actions: `Button` outline "Reset" (Lucide `rotate-ccw`) back to the base colorway, which removes the custom circle. Then `Button` "Save design" (Lucide `bookmark`) when signed in; for a guest, a `TextLink` "Sign in to save" to `/sign-in?returnTo=/products/<slug>`.
  - "Your designs" (signed in, this shoe only, newest first, up to 12): each row has the pie, "Design KX-3F9A2C", the saved date, a `TextLink` "Open" and an `IconButton` "Delete design" (Lucide `trash`, confirm in place: "Delete" / "Keep").
  - Status lines (`role="status"`): "Saved to your account.", errors as `Alert`.
  - Closing the panel, leaving 3D, or a 3D failure hides the panel. The design and the circle stay, so Add to Cart still works.
- **New primitive: `ChoiceChips`** (Astro + React twins): a radio group drawn with the existing `.chip` style, checked = the `aria-pressed` look (`:has(input:checked)`). An optional `dot` color per chip. It's on `/design-system` and `/design-system/twins`. `ColorSelector` gains `custom` (pie) and `anyColor` (picker swatch) in both twins and on both pages. No new colors, radii or motion values. Any missing size becomes a proposed token in step 4, not a literal.
- **Design code.** `KX-` plus 6 base-36 characters from an FNV-1a hash of product id + each label:hex in model order. The same design always gets the same code. The cart line's text is the code plus a readable recipe, capped at Wix's 500-character limit:
  `KX-3F9A2C · Midsole and outsole #F5F1E8 · Side panels and collar #E10600 · Laces #FFFFFF · …`
  If it would pass 500 characters, labels are shortened to their first word. The longest catalog shoe (Meridian Premium, 7 parts) is about 260 characters.
- **Cart: a "Design code" free-text modifier on the 12 products.** *(You chose.)*
  - One Catalog V3 customization: `MODIFIER`, `FREE_TEXT`, name and title "Design code", `maxCharCount: 500`, `mandatory: false`.
  - It's attached to each of the 12 products by a paced script (`.seed/scripts/design-code-modifier.mjs`, read-modify-write with `revision`). Plain colorway purchases are unchanged, because it isn't mandatory.
  - *(amended in step 2)* Plan 05 had already seeded this modifier ("Design code", optional, **20** characters) on all 12 products. The script found and reused it. A 20-character code can't carry 3–8 part colors, so you chose to raise its cap to 500. That's one Update Customization; the products follow it. An order search first found 0 orders, so no stored data changed meaning.
  - With the circle checked, the island calls `d.setModifier(key, lineText)` before `d.add()`; the kit's store already sends text modifiers as `customTextFields`. With a catalog swatch checked, the value is cleared, and the store skips empty values.
  - A product without the modifier (a future product) keeps the customizer, but Add to Cart is disabled with the custom circle checked: "Custom designs can't be ordered for this shoe yet."
  - The variant is the base colorway + size, so stock and price follow it.
- **Saved designs: a `SavedDesigns` site CMS collection,** created by API (`POST /wix-data/v2/collections`, script `.seed/scripts/create-saved-designs.mjs`). The pattern is the one AGENTS.md records for member-owned data.
  - Permissions: read, update and remove `SITE_MEMBER_AUTHOR`; insert `SITE_MEMBER`.
  - Fields: `productId`, `productSlug`, `productName`, `baseChoiceId`, `baseColorName`, `code` (text); `parts` (array of `{ label, hex, share }`). Wix adds `_owner` and `_createdDate`.
  - The product page reads and writes from the browser as the member (`queryItems` / `insertItem` / `removeItem`), filtered on `_owner` = the member's `id` and `productId`. The page HTML doesn't change per visitor, so caching stays as it is.
  - A save is refused in the browser past 50 designs per member ("You've saved 50 designs. Delete one to save another.").
  - Saving the same code twice for the same shoe doesn't add a row: "Already in your designs."
- **Open again: `/products/<slug>?design=<id>`.** The island reads the parameter after hydration.
  - Signed in: it reads the item by id as the member and checks it. The `productId` must match, every label must be one of the model's labels, every hex must be `#RRGGBB`, and `baseChoiceId` must be a current color choice.
  - If it checks out, the island selects the base colorway, restores the design (the circle is checked), opens 3D and the panel. Labels the model no longer has are dropped, with the note "Some parts of this design changed. Check the colors."
  - Not found, not theirs, or invalid: "We couldn't open that design." and the page is otherwise normal.
  - Signed out: "Sign in to open your saved design.", linked to `/sign-in?returnTo=` the same URL.
  - `before_send` already strips the query from analytics URLs.
- **Guest drafts survive sign-in.** The current design is kept in `sessionStorage` (`kix-design:<productId>`: base choice + label:hex), written on each commit. On load, a draft restores the circle (not 3D). Reset clears it.
- **Account: a "Saved designs" card** on `/account`, after Profile and before Password.
  - Server-rendered: one `queryItems('SavedDesigns', _owner = member.id, newest first, limit 50)` as the member. That's 1 sub-request, run in parallel with the page's existing work.
  - Each row: pie (`ColorSelector`'s pie style through a small `DesignSwatch` Astro primitive), product name, "Design KX-…", base colorway, saved date and a `TextLink` "Open in 3D" to `?design=`. "Delete" is a same-origin form POST (`intent=delete-design`): the server checks the row's `_owner` equals the member, then removes it. Post/redirect/get with `?saved=design-deleted`.
  - Empty: "No saved designs yet. Open a shoe in 3D and press Customize." If the read fails: "We couldn't load your designs. Refresh to try again."
- **Phones (390px).** The design is desktop-only; derived choices:
  - The pills sit side by side, centered at the stage's bottom edge.
  - While the panel is open, the 38vh stage band sticks to the top (`position: sticky`), so the shoe stays in view while the panel scrolls under it.
  - The part chips wrap, and the swatch row wraps at 28px swatches with the existing 1rem gap.
  - Add to Cart stays in the buy column after the panel.
- **Analytics** (`EventMap` first; catalog data and counts only, nothing typed, no personal data; hexes aren't sent). `Product3dBase` is reused.

  | Event | When | Properties |
  |---|---|---|
  | `product_customize_opened` | Customize pressed | base + `color` (base colorway) |
  | `product_customize_closed` | Panel closed (button, leaving 3D) | base + `parts_changed`, `colors_used`, `used_picker: boolean`, `seconds_open` |
  | `product_design_saved` | Save succeeded | base + `parts_changed`, `colors_used` |
  | `product_design_opened` | A saved design restored | base + `source: 'link' \| 'panel'` |
  | `product_design_deleted` | Deleted on the panel or account | base (account: `product_id`, `product_slug` only) |
  | `product_added_to_cart` (existing) | Unchanged, plus one property | + `custom_design: boolean` |

  Save, list, open and delete failures call `reportError()` with `feature: 'product_design'`, so `ErrorContext` becomes a union. The 50-design limit and a guest pressing Save are expected cases, not errors.
- **Commits stage named paths only.** `prompts/prompt-assets/` stays out.

## Context

- Request decisions from the question panel: named parts; palette plus any color; add to cart with a design code (a Wix catalog write); saved designs on the product page and the account.
- Code read:
  - `ProductView.tsx`: stage modes, the pill, `pick()`, `addToCart()`, the color row;
  - `ShoeViewer.tsx`: `prepare()` clones materials per part by zone, `applyPreset()`, `frameloop="demand"` with `invalidate`;
  - `server/product-model.ts`: `validateModel` drops `label`;
  - `useProduct3dTracking.ts`, `useProductTracking.ts` (`added(…, viewed3d)`), `scripts/analytics.ts` (`EventMap`, `ErrorContext` = `product_3d` only);
  - `react/ColorSelector.tsx` and `ColorSelector.astro`, `ChipGroup.astro`, the `.swatch` and `.chip` styles in `global.css`;
  - `wix/storefront/product-detail-store.ts`: `setModifier`, `add()` sends text modifiers as `customTextFields`, and a non-mandatory modifier doesn't block `canAdd`;
  - `catalog-core.ts` `toModifiers` (`FREE_TEXT` → `type: 'text'`, key = `freeTextSettings.key`);
  - `wix/cms/items.ts` (`queryItems`, `getItemById`, `insertItem`, `removeItem`), `hooks/members/useMember.ts`;
  - `pages/account.astro` (`requireMember`, post/redirect/get forms), `pages/products/[slug].astro`.
- Data: the 12 models' part labels in `.seed/kix-catalog/products/*/product.json`, which match the `ProductModels` rows. Labels per shoe: Circuit Trainer 6, Court 1 Retro 6, Drill TR 4, Meridian Premium 7, Mini Court 4, Nightshift High 5, Orbit High 5, Pacer 2 5, Sandlot Suede 6, Strap High LX 6, Summit High 7, Tempo Run 3.
- Wix docs read:
  - Customizations V3, Create Customization (`FREE_TEXT` needs `freeTextInput.title`; `maxCharCount` max 500; `modifierSettings.defaultMandatory` defaults false);
  - Customizations V3 sample flows (product `modifiers` with `freeTextSettings`).
  - Update Product V3's exact body (attaching an existing customization by id with `revision`) is read in step 2 before any write.
- Builds on plan 09 (viewer, presets by `choiceId`, events) and plan 04 (members, `/account`).
- No design exists for the panel: it is composed from the design system (chips, swatches, buttons, text links, alerts, icon buttons).

## Approach

1. **Pure design logic** (`src/lib/design.ts`, no React or three):
   - `partGroups(model)`: labels in model order, each with its zone;
   - `startColors(model, choiceId, originals)`;
   - `designCode()`, `lineText()` (≤ 500);
   - `pieStops(colors, shares)` → merged, sorted stops and a `conic-gradient` string;
   - `validateDesign(item, model, colorChoices)`, `isChanged()`.
2. **Viewer.**
   - `ShoeViewer` takes `colors: Record<label, hex> | null`. When set, it overrides the preset per label; otherwise behavior is unchanged.
   - `prepare()` groups materials by label as well as zone, and computes each label's world-space triangle area once.
   - A new `onParts([{ label, share, originalHex }])` fires once after load.
   - Recoloring stays `material.color.set()` + `invalidate()`, with no reload.
3. **Island.** `ProductView` holds:
   - `design: { baseChoiceId, colors } | null`, `colorChecked: choiceId | 'custom'`, `panelOpen`, `parts` (from `onParts`);
   - the `?design=` and draft restore on mount.

   `CustomizePanel` is a child component that takes `parts`, `colors`, `activePart`, the palette and the callbacks. Saved designs go through a small `src/scripts/saved-designs.ts` (browser CMS calls, validation, the 50 cap), used by the panel. `/account` uses the server variant in `src/server/saved-designs.ts`.
4. **Wix (one-time, scripted in `.seed/scripts/`):**
   - the `SavedDesigns` collection;
   - the "Design code" customization, attached to 12 products (paced, read-modify-write).
5. **Styles.**
   - `global.css`: `.swatch-dot--pie`, `.swatch-any` (picker swatch), `.choice-chips` and `.chip:has(input:checked)`, plus `.chip-dot` (primitive styles, after their base rules).
   - `site.css`: `.product-stage-pills` (two pills in a row), `.customize-panel` grid, the phone sticky stage, `.account-designs` list.
   - Proposed tokens only if a needed size has none (listed in step 4's result).

## Steps

- [x] 1. Add this plan to `prompts/README.md`; on approval, set `approved`. (check: the index lists 10)
- [x] 2. Wix setup. Read Update Product V3's and Create Customization's full schemas. Run `create-saved-designs.mjs` (collection with the permissions above), then `design-code-modifier.mjs` (create the customization once, attach to the 12 products, paced; a re-run skips products that have it). (check: Get Collection shows the fields and permissions; each product's `modifiers` lists "Design code", `FREE_TEXT`, not mandatory; on dev, `/products/kix-court-1-retro`'s island prop has a `type: 'text'` modifier with a key; Add to Cart of a plain colorway still works)
  - *(result)* `SavedDesigns` was created with read, update and remove `SITE_MEMBER_AUTHOR`, insert `SITE_MEMBER`, and the 7 fields as planned. The "Design code" customization (`4d28b4df…`) was already on all 12 products from plan 05, at 20 characters. After an order search found 0 orders, its cap went from 20 to 500; the 12 products read back `FREE_TEXT`, mandatory false, key "Design code", max 500. On dev, Court 1 Retro's island prop has `{ key: "Design code", type: "text", mandatory: false, maxChars: 500 }`. A plain-colorway add is rechecked in step 6.
- [x] 3. `product-model.ts` keeps `label` (missing → the zone name, capitalized); `customizer-palette.ts`; `src/lib/design.ts`. (check: `npm run check`; an esbuild unit run: groups per shoe match the label counts in Context; Meridian's line text ≤ 500 and stable; same design → same code; a design with a foreign label, a bad hex or another product's id → invalid; pie stops merge equal hexes and sum to 100%)
  - *(result)* `npm run check` 0 errors (143 files). The esbuild unit run on the 12 catalog models (`product.json` parts and presets) passed every case:
    - part counts match Context;
    - codes are stable per design and differ from the colorway's;
    - every line is ≤ 500 characters (longest 174; Meridian 169);
    - pies merge equal hexes and sum to 1;
    - a row with another product id, a foreign-only label, a bad hex, a bad code or bad draft JSON is refused.

    The palette has 21 colors (Bone and Volt added to the catalog's hexes). `design.ts` lives in a new `src/lib/`, because the island, the browser calls and the account page all use it.
- [x] 4. Primitives: `ChoiceChips` twins; `ColorSelector` `custom` + `anyColor` in both twins; `DesignSwatch.astro`; samples on `/design-system` and `/design-system/twins`. (check: twins page screenshot at 1440: both twins match in size, radius, checked and focus rings; keyboard arrows move within each radio group; the picker swatch opens the native picker on Enter/Space)
  - *(result)* On the twins page at 1440 (headless Chrome), the Astro and React sides measured the same:
    - pie swatch 28px, checked ring `0 0 0 2px card, 0 0 0 3.5px ink`;
    - chips 44px tall with pill radius, checked ink on white;
    - picker swatch 28px, card fill with the `pipette` icon;
    - saved-design pie 28px.

    The keyboard works: ArrowRight in the React chips checks the next part, and the focused chip shows a solid outline. Setting the React picker to #123456 and firing `change` commits it and fills the swatch rgb(18, 52, 86).
    - **Changes from the plan:** `ColorSelector` takes any `{ name, choices }` list (the palette isn't a product option), and `DesignSwatch` gained a React twin for the panel's list.
    - **No new tokens.** The chip dot (0.75rem) and pie (1.75rem) follow the swatch's existing literal sizes in `global.css`.
    - **Icons:** `palette`, `pipette`, `rotate-ccw` and `trash` were added to the three registries.
- [x] 5. Viewer: `colors` override, label grouping, area shares, `onParts`. (check on CDP with SwiftShader, Court 1 Retro: `onParts` reports 6 labels with shares summing to 1; setting "Side panels and collar" to #1E5EFF turns that region's sampled pixels blue with no new GLB request; clearing `colors` returns the preset look)
  - *(result)* Checked through the island in step 6, Chrome on SwiftShader, Court 1 Retro:
    - The viewer reports 6 labels. With every part a different color, the pie's slices are the measured surface shares (37.4 + 32.7 + 15.0 + 6.5 + 4.2 + 4.2 = 100%), not equal ones.
    - "Side panels and collar" set to #1E5EFF turns that region blue in the screenshot.
    - Every recolor reused the one GLB download.
    - Leaving the design (a catalog swatch) shows the preset again.
- [x] 6. Island and panel: Customize pill, panel, custom circle, color label, Reset, draft in `sessionStorage`, design code on Add to Cart. (check on CDP:
  - the Customize pill appears only in 3D;
  - each part chip + swatch recolors the shoe;
  - the circle appears after the first change, checked, with a pie whose computed `background-image` holds the design's hexes;
  - picking a catalog swatch then the circle swaps looks;
  - Reset removes the circle;
  - Add to Cart with the circle checked → the cart read (`currentCart`) shows the line's `customTextFields` with the `KX-…` text; with a catalog swatch, no custom text;
  - a reload keeps the draft circle;
  - on Meridian Premium (7 parts), Mini Court and Tempo Run (3 parts)) **You need to:** before step 7, give me a test member: create one on `/create-account` (the reCAPTCHA checkbox needs a person) and put `KIX_TEST_EMAIL` / `KIX_TEST_PASSWORD` in `.env.local`. Sign-in itself needs no captcha, so tests sign in headlessly.
  - *(result)* CDP, SwiftShader: 20/20 checks on Court 1 Retro.
    - **Before any change:** no Customize pill in photos mode; the pill shows in 3D with `aria-pressed`; focus lands on the checked part; no circle until a change.
    - **The circle:** checked, with the blue slice; the label reads "Custom design (from Team Red / White)". A catalog swatch unchecks it and the circle brings the design back. A reload restores the draft, checked.
    - **Cart:** Add to Cart sends `customTextFields: { "Design code": "KX-B1MSXA · Midsole and outsole #E6194B · …" }`. The cart line returns it in `modifierGroups` (label "Design code", the full text).
    - **Reset:** removes the circle and the `kix-design:` draft. A later colorway add is its own line with no design text.
    - **Downloads and console:** one GLB download in all; no new console errors.

    Meridian Premium (7 parts), Mini Court (4) and Tempo Run (3) list their parts and recolor in place. Screenshots show the laces, sole and outsole blue. The pixel share is small (0.05–0.5%) because shading moves pixels outside the color tolerance. Tempo Run failed one check once and passed on the rerun.
    - **Found:** Wix returns the design in the cart line's `modifierGroups` and `catalogReference.options.customTextFields`, not in `attributes.descriptionLines`. The kit's `toLine` maps only `descriptionLines`, so `fetchCart()` doesn't show the design. The kit is left as is; the cart page plan must read `modifierGroups`.
    - **Changed from the plan:**
      - The panel heading uses `text-title` (there's no `text-h4` token).
      - On phones, a sticky gallery inside the grid sticks only within its own row, so while customizing `.product-top` becomes a flex column and the thumbnails hide.
- [ ] 7. Saved designs on the product page: save, duplicate refusal, list, open, delete, `?design=` (signed in and out), guest "Sign in to save" → sign in → draft restored. (check on CDP, signed in as the test member: a save adds one `SavedDesigns` row with `_owner` = the member; the same design again → "Already in your designs."; the list shows it; "Open" restores it; `?design=<id>` in a new tab opens 3D with the design; a made-up id → "We couldn't open that design."; signed out → the sign-in note; delete removes the row; a Wix Data query as another visitor (anonymous) returns 0 rows)
  - *(result, partly verified)* Built. **Verified signed out** (CDP, 5/5):
    - a guest sees "Sign in to save" (`/sign-in?returnTo=%2Fproducts%2Fkix-court-1-retro`) and no Save button;
    - `?design=abc123` while signed out shows "Sign in to open your saved design." with a return link to the same URL;
    - Wix refuses an anonymous `SavedDesigns` query and insert (`WDE0027 … does not have permissions to read/insert`).

    **Not verified:** save, duplicate refusal, list, Open, `?design=` restore, delete and the guest draft after sign-in, all signed in. No test member was available (you chose to close out without one). These are under **Test it yourself**.
    - **Changes from the plan:**
      - The CMS calls live in one `src/lib/saved-designs.ts` used by both the browser and `/account` (`src/server/saved-designs.ts` wraps it with logging), not in a separate `src/scripts/` file.
      - A React `TextLink` twin was added for "Sign in to save" and "Open".
- [ ] 8. `/account` "Saved designs" card with delete. (check: signed in, the card lists the saved designs with pies, newest first; "Open in 3D" lands in 3D with the design; delete → `?saved=design-deleted` and the row is gone; a forged POST with another id the member doesn't own → no removal; a cross-origin POST → 403; empty state shown with no designs)
  - *(result, not verified)* Built: the "Saved designs" card after Profile, with one server read as the member. Delete is a same-origin form POST that checks `_owner` before removing (`deleteMyDesign`), then redirects to `?saved=design-deleted#saved-designs`. It has empty and error states, and a client `product_design_deleted` event on submit. Type-checked and built; not opened signed in (no test member).
- [x] 9. Analytics: `EventMap` events, `custom_design`, `ErrorContext` union, calls wired. (check: decoded PostHog payloads on CDP with the UA override: each event in Decisions once as described, `custom_design: true` on a custom add, no hex, no email-like string, no URL query; a blocked Wix Data request on save → `$exception` with `feature: 'product_design'`)
  - *(result)* Decoded PostHog payloads (CDP, UA override, sendBeacon/fetch/XHR wrapped, gzip decoded), Court 1 Retro, guest, 7/7:
    - `product_customize_opened` {color "Team Red / White"};
    - `product_customize_closed` {parts_changed 2, colors_used 3, used_picker true, seconds_open};
    - `product_added_to_cart` {custom_design true, viewed_3d true}.

    No hex in customizer events, no design code, no email-like string and no URL query anywhere. `product_design_saved/opened/deleted` and the `$exception` for a failed save need a signed-in member: not verified.
    - **Found and fixed:** the picker input was controlled, so the preview's re-render reset its value before the native `change`, and the commit read the old color. A real drag in the picker would have lost the pick. `ColorSelector` now keeps a draft value until the commit.
- [x] 10. Design check at 1440 and 390: photos, 3D, 3D + panel (each state: part picked, picker swatch, saved list, guest), the circle in the color row, `/account` card. Compare with the product design (plan 08's asset) and the design system, list differences, fix, repeat. (check: no sideways scroll at 390; the sticky stage keeps the shoe in view while the panel scrolls; remaining differences listed)
  - *(result)* Court 1 Retro, 3D + panel + one part changed, guest:
    - **1440:** the pills ("Photos", "Customize") are centered at the tile's bottom. The color row reads "Color: Custom design (from Team Red / White)" with the pie checked after the two swatches. The panel sits under a border with "CUSTOMIZE" and a close ×, wrapped part chips with color dots, "Color for Side panels and collar: Ocean", 21 + 4 swatches in rows of 9, the picker swatch, then Reset and "Sign in to save". No sideways scroll.
    - **390:** the same, stacked; no sideways scroll (scrollWidth 390). Scrolled into the panel, the photo band stays stuck at the top (gallery top 0, bottom 329), with the thumbnails hidden.

    Remaining differences: there's no design for the panel (built from the design system). Add to Cart moves below the first screen while the panel is open (1440: y = 1013), which is expected while customizing. The `/account` card wasn't screenshotted signed in.
- [x] 11. `npm run check` and `npm run build`. (check: both pass; `ProductView`'s chunk grows by under 8 kB gzip; `grep -r WebGLRenderer dist/server` finds nothing)
  - *(result)* `npm run build` exit 0, `astro check` 0 errors, 0 warnings.
    - The first build put `ProductView` at 42.91 kB gzip (+29 kB): static imports pulled `@wix/data` and `@wix/members` into the page. Both now load on demand, so `ProductView` is 19.36 kB gzip, +5.3 kB over plan 09's 14.04 kB and inside the 8 kB budget. The new lazy chunks are `saved-designs` (23.86 kB) and `member-store` (6.06 kB).
    - `ShoeViewer` 265.76 kB gzip (was 265.34).
    - `WebGLRenderer` appears in no server file.
- [x] 12. Close-out: Result, status, index, proposed `AGENTS.md` edits (`SavedDesigns` schema, the Design code modifier, the customizer in "Who owns what").

## Files

- Create:
  - `prompts/10-shoe-customizer.md`;
  - `src/lib/design.ts`, `src/data/customizer-palette.ts`;
  - `src/components/product/CustomizePanel.tsx`, `src/scripts/saved-designs.ts`, `src/server/saved-designs.ts`;
  - `src/components/ui/ChoiceChips.astro`, `src/components/ui/react/ChoiceChips.tsx`, `src/components/ui/DesignSwatch.astro`;
  - `.seed/scripts/create-saved-designs.mjs`, `.seed/scripts/design-code-modifier.mjs` (git-ignored).
- Change:
  - `src/server/product-model.ts`, `src/components/product/ShoeViewer.tsx`, `ProductView.tsx`, `useProduct3dTracking.ts` (or a sibling `useCustomizeTracking.ts`), `useProductTracking.ts`;
  - `src/scripts/analytics.ts`;
  - `src/components/ui/ColorSelector.astro`, `react/ColorSelector.tsx`;
  - the three icon registries (`palette`, `pipette`, `rotate-ccw`, `trash`; names checked in `node_modules/@lucide/*` first);
  - `src/pages/account.astro`, `src/pages/design-system/*.astro`;
  - `src/styles/global.css`, `src/styles/site.css`, `prompts/README.md`.
- Wix: creates the `SavedDesigns` collection and one "Design code" customization, and adds it to the 12 products' `modifiers`. No other catalog field changes, no deletes.

## Acceptance criteria

- WHEN the 3D shoe shows, THE SITE SHALL show a Customize pill; WHEN 3D isn't showing, THE SITE SHALL NOT.
- WHEN a shopper opens Customize, THE SITE SHALL list every named part, each starting at the picked colorway's color.
- WHEN they pick a color for a part, THE SITE SHALL recolor that part in 3D without reloading the model, and show a checked custom circle after the color swatches whose slices match the design's colors by surface share.
- WHEN they add to cart with the custom circle checked, THE SITE SHALL add the base colorway and size with a Design code line text holding the code and each part's color; WHEN a catalog swatch is checked, THE SITE SHALL add no design text.
- WHEN a signed-in shopper saves, THE SITE SHALL store the design under their member only, and list it on that shoe's panel and on `/account`; WHEN they open it, THE SITE SHALL restore it in 3D.
- WHEN a guest presses Save, THE SITE SHALL send them to sign in and restore their draft on return.
- THE SITE SHALL never show or delete another member's design.
- THE SITE SHALL send the events in Decisions with no personal data, hexes or URL query, and report real save, open or delete failures.

## Verification

- Script outputs for step 2 (collection permissions, the 12 products' modifiers).
- The esbuild unit run for `design.ts`.
- CDP logs for steps 5 to 9: sampled pixels per change, cart line custom text, `SavedDesigns` rows and owner checks, decoded events (trimmed).
- Screenshots at 1440 and 390 for each state, with the difference list.
- `npm run check` and `npm run build` output with chunk sizes; the server `grep`.

## Risks and open questions

- **Wix writes (approval asked here):** a new site collection, one customization, and the 12 products' modifiers. Reversible: detaching the modifier and deleting the empty collection restore today's state. No credits, no money, no new dependency or service.
- **A test member is needed** for steps 7 to 9 (the reCAPTCHA checkbox needs a person). Without one, the signed-in checks move to **Test it yourself**.
- **Server reads as the member** on `/account` rely on `@wix/astro`'s ambient member auth for Wix Data, as plan 04 relied on it for Members. If Wix Data answers as a visitor there (0 rows), the account card becomes a small island that reads in the browser, with the same look; I'll report it rather than elevate.
- **Surface share** counts hidden faces (linings, insoles) too, so a lining's color gets a slice. It's still the closest honest "proportion". Hidden parts like "Collar lining" are few.
- **Fused parts** limit what can be recolored apart (see Decisions). The fix is new models, out of scope.
- **Hosted checkout display:** Wix shows the custom text as "Design code: …" on the checkout and order. The exact look is Wix's; step 6 records it with a screenshot of the hosted checkout.
- **Draft in `sessionStorage`** is per tab: a sign-in that opens in another tab loses it (our sign-in stays in the tab).

## Result

**Shipped (signed-out paths verified; signed-in paths built, not verified).** On `/products/<slug>`, while the 3D shoe shows, a **Customize** pill opens a panel in the buy column.
- **Panel.** Shoppers pick one of the shoe's named parts (3–7 per shoe), then a color: the shoe's own colorway colors, a 21-color palette, or any color from the native picker. Every part starts at the picked colorway's color, and the shoe recolors live without reloading the model.
- **Custom circle.** After the first change, a pie swatch appears after the color swatches, checked. Its slices are the design's colors, sized by each part's measured surface area. A catalog swatch shows that colorway and keeps the design; the circle brings it back; Reset removes it.
- **Cart.** Add to Cart buys the base colorway and size with a "Design code" line text, the code plus each part's color, e.g. `KX-B1MSXA · Midsole and outsole #E6194B · …`.
- **Saved designs.** Members save designs to `SavedDesigns` (member-only). They're listed in the panel and on `/account`, and `?design=<id>` reopens one in 3D. Guests get "Sign in to save", and their draft survives the trip in `sessionStorage`.
- **Tracking.** Customize opened/closed, design saved/opened/deleted, and `custom_design` on add to cart. Failed saved-design calls are reported.
- **Wix:** the `SavedDesigns` collection was created; the existing "Design code" field was raised from 20 to 500 characters (0 orders existed). Nothing was released.

**Differed from the plan:**
- **The Design code field already existed** (plan 05, 20 characters). You chose to raise it to 500 instead of creating one.
- **Where the design lands in the cart:** Wix returns it in the cart line's `modifierGroups` and `customTextFields`, not `descriptionLines`. The kit's `fetchCart()` doesn't show it yet.
- **Code organization:** `src/lib/` (design logic and CMS calls shared by browser and server) instead of `src/scripts/saved-designs.ts`. A React `TextLink` twin and a `DesignSwatch` twin were added.
- **Phones:** sticky needs a flex column (a grid item sticks only within its row).
- **Heading token:** `text-title` (no `text-h4` exists).
- **Bundle size:** saved designs and the member store load on demand, to keep `ProductView` inside its size budget.
- **Unverified:** the signed-in checks in steps 7–9 and the `/account` screenshot. No test member; you chose to close out without one.

**Lessons:**
- A controlled `<input type="color">` that previews through React state resets its own value on each preview render, so the native `change` commits the old color. Keep a local draft until the commit.
- In tests, setting `.value` directly bypasses React's value tracker, so React's `onChange` never fires. Use the native setter (`Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set`).
- `position: sticky` on a grid item sticks only within its grid area. CDP screenshots with `captureBeyondViewport` enlarge the viewport, so sticky elements look broken in them.
- Wix V3 carts put a free-text modifier in `lineItems[].modifierGroups[].modifiers[]` (`label`, `details`) and `catalogReference.options.customTextFields`, not in `attributes.descriptionLines`.
- A static import of the CMS or members layer in an island adds about 29 kB gzip. Import them on demand.
- Read the earlier data-map plan (05) before planning Wix writes: it had already seeded the field.

**One-pass prompt:** "On the product page, while 3D shows, add a Customize pill that opens a panel under the color swatches: radio chips for the model's distinct part labels, then the shoe's preset colors, a ~20-color palette and a native color picker (draft value until native change). Recolor part materials by label in the viewer and report each label's surface-area share. After the first change, add a pie swatch (conic gradient by share) after the color swatches. Add to Cart sends the base variant plus the existing 'Design code' text modifier (raise it to 500 chars) holding `KX-hash · Part #HEX · …`. Members save to a SITE_MEMBER_AUTHOR `SavedDesigns` collection (list in the panel and on /account, `?design=` reopens in 3D); guests keep a sessionStorage draft through sign-in. Lazy-import the CMS and member layers. Track counts only."
