# 05 · Store data: data map, catalog seed and storefront data layer

Status: done

<!-- review → approved → done, or dropped. Only the user approves. -->

**Request:** "Plan the data behind all of our page designs, which I've attached, and show which parts come from Wix stores, Wix CMS or Wix Members. Point out anything that has no data source yet. Then set up out store from the Kix catalog I've unzipped into the .seed folder, following its README but leaving the 3D models for later, and add the store data layer using the storefront part of the wix headless kit skill." (images: the seven designs: create account, sign in, home, explore, product, design system, cart)

## Goal

Every element on the seven designs has a named data source, or is listed as having none, so later page plans only wire data. The Kix site has a real Wix Stores catalog: 12 Kix sneakers in USD with their colors (as swatches with photos), sizes, the optional "Design code" field, per-product Features/Materials/Care sections, the three compare-at prices, and the 11 categories nested as the catalog README describes. Wix's sample products are gone. The kit's storefront data layer and hooks (`src/wix/storefront/`, `src/hooks/storefront/`) are in the project, type-check, and return the seeded catalog from a local dev server. No page changes yet: pages keep reading `mock.ts` until their own plans wire them.

## Out of scope

- 3D models: no upload to Wix Media, no `ProductModels` collection (README steps 4 and 5). Their own plan, after this one.
- Wiring any page to Wix (home, explore, product, cart). Each is its own plan; the data map below is their input.
- Creating CMS collections (`Slides`, `ProductModels`, `SavedDesigns`, …). The map proposes them; each is created in the plan that first needs it.
- Reviews, wishlist, newsletter, shipping rules, coupons, payments: listed as gaps, no work here.
- Upgrading to Astro 7 / `@wix/astro` 3. The storefront data layer doesn't need it (see Context).
- Releasing. Nothing visible changes on the live site.

## Decisions

- **Currency USD.** *(you chose)* The site is ILS today. The kit seed sets `paymentCurrency` to USD before any product exists, so the catalog's prices are stored as dollars.
- **Delete Wix's sample products after the seed.** *(you chose)* Installing Wix Stores adds Wix's sample catalog. The seed reports those products by name (`preexisting[]`); I show you that exact list, and after your OK delete only those ids with Bulk Delete Products. Nothing named in the Kix catalog is touched.
- **Upload 22 of 24 photos; Court 1 Retro starts without photos.** *(you chose)* Its two photos look close to a real brand's high-top (AGENTS.md bans real brands' shoe designs). The product is created with its colors and sizes but no media, and pages show the marked placeholder. Nightshift High and Drill TR (a different shoe per colorway) and the four borderline products upload as-is and are listed in **You need to**.
- **Lifestyle's category image comes from Kix Meridian Premium (Sail / Black).** The catalog's `categories/lifestyle.png` is byte-identical to Court 1 Retro's Team Red photo, so it falls under the decision above. Meridian Premium is a Lifestyle product; the other four category images are used as given (each is the same file as one of its products' photos).
- **Seed with the kit's `seed-storefront.mjs`, plus a thin Kix wrapper for the three things it doesn't do.** The wrapper lives in git-ignored `.seed/scripts/` (AGENTS.md) and imports the kit's exported seed functions; it writes no Wix call the kit already makes.
  1. *Nested categories with the catalog's slugs.* The kit creates categories flat and lets Wix pick slugs. The wrapper creates all 11 first, in catalog order, with `slug` and `parentCategory` (Create Category, docs below). The kit's seed then finds them by name and only assigns products (its `createCategories` reuses an existing name).
  2. *Info sections unique per product.* The kit's `buildInfoSections` derives `uniqueName` from the title, so all 12 products would share one "Features" section. The plan file carries no `infoSections`; the wrapper creates 36 sections named `<slug>-features|materials|care` (titles "Features", "Materials", "Care") with Bulk Create Info Sections, and assigns each product its three with Bulk Add Info Sections To Products. The rich-text body comes from the kit's own `mkDesc`.
  3. *Slugs.* The kit doesn't set slugs. After the seed the wrapper compares each product's slug with the catalog's, and sets any that differ with Update Product (`id`, `revision`, `slug` only). Expected: none differ, because Wix derives `kix-court-1-retro` from "Kix Court 1 Retro".
- **Photos as color-choice images, no separate product image.** Each colorway's photo goes on its Color choice (`imagePath`), so picking a color swaps the photo and the gallery holds each photo once. The catalog lists the main color first in every product, so the gallery opens on the `main: true` photo. A product-level image would upload the main photo a second time.
- **Stock untracked** (`inStock: true`), one price per product, as the README says. Meridian Premium, Nightshift High and Pacer 2 carry a uniform compare-at price in `variants[]` (185, 220, 170), which the README's table doesn't mention; they go in as `compareAtPrice` because they're the catalog's data.
- **New Arrivals and Popular are Wix categories, not a sort.** Plan 02 planned New Arrivals as "newest first". The catalog curates both lists as categories, so the owner picks them in the dashboard and "View All" gets a real `/category/new-arrivals` page. The home plan swaps `searchCatalog({ sort: 'newest' })` for `fetchProductsByCategory`.
- **Kit deploy: data layer and hooks only.** `deploy.mjs storefront --stack astro` copies with `force: false` (no existing file is overwritten) and adds only missing dependencies. Afterwards I delete what it adds that we don't use yet: `src/layouts/SiteLayout.astro` (we have `Layout.astro`) and `src/components/storefront/` (CartButton, CartDrawer, FilterPanel, OptionPicker, QuickAdd use theme tokens we don't define, and each page plan decides whether its design matches them; a re-run of `deploy.mjs` restores them). `src/wix/storefront/` and `src/hooks/storefront/` stay.
- **New dependencies** (added by the deploy, versions as the kit pins them): `@wix/stores`, `@wix/categories`, `@wix/ecom`, `@wix/redirects`, `@wix/seo`. `@wix/essentials` is already there. No new service.
- **`src/data/types.ts` goes.** It's a byte-identical copy of the kit's `types.ts` (diff: 0 lines below its header), and its header says to delete it once the kit is merged. Its 8 importers and `mock.ts` switch to `src/wix/storefront/types`.
- **`.seed/` gets git-ignored.** AGENTS.md says it is, but `.gitignore` doesn't list it, and the folder holds 118 MB (models and photos). One `git add -A` would commit it.
- **Commits stage named paths only.** The working tree has uncommitted PostHog work (`Layout.astro`, `account-menu.ts`, `auth-form.ts`, `posthog.astro`, `analytics.ts`) and `prompts/prompt-assets/`. They stay out of this plan's commits.

## Context

- Skills: `wix:wix-headless-kit` (plugin 1.42.1). Read `SKILL.md`, `templates/storefront/INSTRUCTIONS.md`, `seed/SEED.md`, `seed/seed-storefront.mjs`, `seed/seed-storefront-plan.mjs`, `seed/read-site.mjs`, `shared/SUPPLIED-CONTENT.md`, `shared/seed/site.mjs`, `shared/seed/images.mjs` (local `imagePath` upload), `install/deploy.mjs`, `storefront/project/package.json`.
- Kit scripts: `context.mjs` → shape `wix-project` ("iterate: deploy, one install, no scaffold or reseed"), publisher `cli`, npm and S3 reachable. `check.mjs` → this kit is **behind** its repository (`install/deploy.mjs` differs, `install/vendor.mjs` missing), as in plan 04. Not blocking: the plugin's update is in **Notes**.
- Versions: `astro` 5.18.2, `@wix/astro` 2.75.5, `@wix/sdk` 1.21.19, React 18.3.1. The kit's composed project is on Astro 7 / `@wix/astro` 3, but the storefront data layer imports only `@wix/sdk` modules through `src/wix/sdk.ts`, which is byte-identical to ours and already runs ambient on 2.75 (members). `@wix/seo` and `WIX_APPS.checkoutAndOrders` matter only for the product and category pages, checked in their plans.
- Site `9242af30-01e3-4cd9-9504-6a87fe877f7b` (Wix MCP site context): Free plan, currency ILS, apps Promote SEO, Wix Invoices, Wix Members Area. `read-site.mjs` → Wix Stores **not installed**.
- Catalog `.seed/kix-catalog/` (exported 2026-11-04): `README.md`, `catalog.json`, 12 `product.json`, 24 product photos (1024×1024 PNG, all distinct), 5 category images (each a copy of one product photo), 12 GLBs. I viewed all 24 photos: no visible logos.
- Docs (Wix MCP search): Create Category (`POST /categories/v1/categories`, `parentCategory.id`, `slug`, `treeReference` beside `category`): https://dev.wix.com/docs/api-reference/business-solutions/stores/catalog-v3/categories/create-category · Bulk Create Info Sections (`POST /stores/v3/bulk/info-sections/create`): https://dev.wix.com/docs/api-reference/business-solutions/stores/catalog-v3/info-sections-v3/bulk-create-info-sections · Bulk Add Info Sections To Products (`POST /stores/v3/bulk/products/add-info-sections`, `infoSectionIds`, `products[{productId, revision}]`): https://dev.wix.com/docs/api-reference/business-solutions/stores/catalog-v3/products-v3/bulk-add-info-sections-to-products · Update Product (`PATCH /stores/v3/products/{id}`, partial): https://dev.wix.com/docs/api-reference/business-solutions/stores/catalog-v3/products-v3/update-product · Bulk Delete Products (`POST /stores/v3/bulk/products/delete`, `productIds`): https://dev.wix.com/docs/api-reference/business-solutions/stores/catalog-v3/products-v3/bulk-delete-products · Reviews API (stores namespace only): https://dev.wix.com/docs/api-reference/crm/community/feedback-moderation/reviews/reviews/introduction. Each write step re-reads its method article in full before the first call.
- Builds on plans 01 (DTO-shaped mock data), 02 (home lists) and 04 (Members).

## Data map: the seven designs

Sources: **Stores** = Wix Stores catalog and categories through the kit's `catalog.ts` (`ProductSummary`, `ProductDetail`, `Category`, `Facet`). **eCom** = Wix eCommerce cart and hosted checkout through the kit's `cart.ts`/`useCart` (Wix's store backend, owned by Stores in AGENTS.md). **CMS** = a Wix CMS site collection (proposed, created in the plan that needs it). **Members** = Wix Members (done in plans 03–04). **Static** = copy in code. **None** = no data source yet.

### Header and footer (every page)

| Element | Source | Notes |
|---|---|---|
| Men / Women / Kids nav | Stores | Top-level categories `men`, `women`, `kids` → `/category/<slug>` |
| Customize nav | None | The 3D customizer: `ProductModels` (CMS, 3D plan) and `SavedDesigns` (CMS, member-owned). No page yet |
| Membership nav | None | No membership page or confirmed member perks (see Members Get More) |
| Cart icon and count badge | eCom | `useCart().cart.itemCount` |
| Person icon, account menu | Members | Done (plan 04) |
| Footer link columns | Static | Most targets (Help Center, Shipping, Returns, Order Status, Size Guide, About, Careers…) have no page or content |
| Newsletter | None | Hidden by plan 02. A Wix Forms or email-marketing plan |
| Social icons | None | Kix has no social accounts |

### Home

| Element | Source | Notes |
|---|---|---|
| Hero carousel (eyebrow, title, subtitle, CTA, photo) | CMS `Slides` | Fields = `content-types.ts` `Slide` + `placement` (hero/feature) + `order`. Mock today. A slide can link a product by slug |
| Shop by Category (5 tiles) | Stores | Children of `sports`, sorted by `index`; name, `imageUrl` (the 5 seeded images), link |
| New Arrivals (3 cards) | Stores | Category `new-arrivals` (Court 1 Retro, Strap High LX, Summit High) |
| Card: name, price, struck price, photo, quick-add | Stores + eCom | `ProductSummary`; add = cart |
| Card stars | None | Plan 01: no stars without reviews |
| "Limited collection" banner carousel | CMS `Slides` | `placement: feature` |
| Popular Right Now (4 cards) | Stores | Category `popular` (Meridian Premium, Nightshift High, Orbit High, Sandlot Suede) |
| Members Get More perks | None | Free shipping over $100, 30-day returns and early access aren't confirmed policies; hidden by plan 02 until you confirm and set them up |

### Explore (category page)

| Element | Source | Notes |
|---|---|---|
| "632 Lifestyle sneakers" heading | Stores | Category name + `useShop().total` |
| Sidebar categories with counts | Stores | Sports children with `productCount` |
| Search box | Stores | `setFilters({ search })`, server-side across the catalog |
| Price slider ($40–$450) | Stores | `priceRange` from search aggregations (the catalog spans $69–$229) |
| Color swatches (15 generic colors) | Stores, partly | Facets are each product's own color names (24, such as "Team Red / White"), not color families. A family filter needs a new field: a decision for the explore plan |
| Product grid, quick-add | Stores + eCom | `ProductSummary`, cursor paging |
| Stars and review counts | None | Reviews |

### Product page

| Element | Source | Notes |
|---|---|---|
| "Men's Shoe" label | Stores | From category membership (men / women / kids → "Kids' Shoe") |
| Name, price, struck price, description | Stores | `ProductDetail` |
| "16% OFF" badge | Stores, decision | The percent can be computed from real prices, but the kit's rule says "no computed percent-off". A decision for the product plan |
| Gallery thumbnails (side, front, back, top, bottom) | Stores, partly | The catalog has one photo per color, not five views per shoe |
| "3D" button and viewer | CMS `ProductModels` | 3D plan: model URL, part-to-zone map, presets keyed by Color `choiceId` |
| Color swatches, "Color: …" | Stores | Color option with hex swatch and linked photo |
| Size grid, availability | Stores | Size option; stock is untracked, so every size is available |
| Size Guide link, Fit & Sizing | None | No size-guide content |
| Add to Cart | eCom | Through `useProductDetail`; "Design code" is the optional text field |
| Wishlist heart | None | Could be a member-owned CMS `Wishlist`; not decided |
| Free Shipping / Easy Returns / Secure Checkout strip | None | Unconfirmed policies; "multiple payment options" needs payments connected |
| About This Product bullets | Stores | Info section "Features" (one paragraph per bullet). Per-bullet icons have no source |
| Product Details: Colorway, Material, Product Care | Stores | Picked color name; info sections "Materials" and "Care" |
| Product Details: Style code, SKU, Origin | None | The catalog has no SKUs or origin (SKUs are dashboard-only in the kit) |
| Shipping & Returns block | None | Unconfirmed policies |
| Customer Reviews, Write a Review | None | Real source when wanted: the Wix Reviews app (stores namespace), with real reviews only |
| You Might Also Like | Stores | Same sport category, current product excluded |
| Breadcrumbs (design-system sheet) | Stores | `ProductDetail.breadcrumbs` |

### Cart

| Element | Source | Notes |
|---|---|---|
| "3 items", lines (photo, name, color, size, price, struck price, stepper, remove) | eCom | `useCart`; color, size and design code arrive as `descriptionLines` |
| Subtotal, Discount, Total | eCom | Cart estimate; never summed in code |
| Shipping "FREE" | None | No shipping rules: the kit shows "calculated at checkout" |
| Checkout | eCom | Wix hosted checkout. You see "We can't accept online payments" until payments are connected and the plan is premium |
| Shop Pay button | None | Not a Wix checkout option here; drop it |
| Promo code, "SUMMER50 applied" | eCom | Wix coupons; none exist until you create them |
| Free Shipping / Easy Returns / Secure Checkout list | None | Unconfirmed policies |
| You Might Also Like | Stores | For example the `popular` category minus items in the cart |

### Sign in and create account

| Element | Source | Notes |
|---|---|---|
| Forms, Google, verification, reset | Members | Done (plans 03–04) |
| Hero headline, copy, photo | Static | Editorial |
| "Track orders, save your favorites, get early access" copy | Partly | Orders: Wix eCommerce orders for the member (no account page section yet). Favorites: none (wishlist). Early access: none. Worth rewording until they exist |
| Remember me | None | Needs a custom route (AGENTS.md) |
| Terms of Service, Privacy Policy | None | Pages don't exist (still 404) |

### Design system sheet

Reference only. Badge words map to Stores ribbons ("New release", "Bestseller", "Limited"; the catalog has none, so none show), "In stock" to inventory, "Customizable" to having a `ProductModels` row (CMS), and "Save Design" to `SavedDesigns` (CMS, member-owned).

### Proposed CMS collections (created in their own plans)

| Collection | Owner | Fields |
|---|---|---|
| `ProductModels` | Site (public read) | `productId` (text), `modelUrl`, `madeFromColor`, `rotateYDegrees`, `parts` (mesh → zone), `presets` (Color `choiceId` → zone colors). Filled from each `product.json` `model` |
| `SavedDesigns` | Member (`SITE_MEMBER_AUTHOR`) | `productId`, `colorChoiceId`, zone colors, `designCode` (≤ 20 chars, the cart field) |
| `Slides` | Site (public read) | `placement`, `order`, `eyebrow`, `title`, `subtitle`, `ctaLabel`, `href`, `image`, `imageAlt` |
| `Wishlist` (only if you want one) | Member | `productId` |

## Catalog → seed plan mapping

Read 12 products, 24 photos, 5 category images, 11 categories. Seeded: 12 products, 22 photos, 5 category images, 11 categories.

| Catalog | Seed plan / wrapper | Notes |
|---|---|---|
| `name` | `name` | Verbatim |
| `descriptionHtml` | `description` | Simple `<p>` HTML, converted to rich text by the kit |
| `price.amount` | `price` (number) | |
| `variants[].compareAtPrice` | `compareAtPrice` | Uniform per product: Meridian 185, Nightshift 220, Pacer 170 |
| stock untracked | `"inStock": true` | |
| `options.colors[]` | `options[0]`: `{ name: "Color", type: "color", choices: [{ name, colorCode: hex, imagePath, altText }] }` | `imagePath` = the color's photo, `altText` = its catalog `alt`; no `imagePath` on Court 1 Retro |
| `options.sizes`, `sizeOptionName` | `options[1]`: `{ name: "Size", choices: sizes }` | In catalog order (Mini Court: 1Y–7Y) |
| `customTextFields[]` | `modifiers: [{ name: "Design code", type: "text", mandatory: false, maxChars: 20 }]` | |
| `infoSections[]` | Wrapper | 36 sections, `<slug>-<title>` unique names |
| `categories`, `catalog.json` tree | `categories` (name → product names) + wrapper pre-create | Slugs, parents and images per catalog |
| `slug` | Wrapper check | Fixed only if Wix derives a different one |
| `productType` | Kit default `PHYSICAL` | |
| `currency` | `"currency": "USD"` | |
| `model` | Dropped | 3D plan |

## Approach

1. `.seed/scripts/build-plan.mjs` reads the catalog (plain JSON parsing, no code from the folder runs) and writes `.seed/kix-plan.json` per the mapping, plus `.seed/kix-extras.json` (category tree with slugs, parents and image paths; info sections per slug; expected slugs). It prints read vs. mapped counts.
2. `.seed/scripts/seed-kix.mjs`, run from the project root on Node 24 with the logged-in Wix CLI (the kit mints a site token through it; the token never leaves the process). It imports the kit's `makeCtx`, `installStoresApp`, `queryCategoriesByNames`, `setupStore` (`seed-storefront.mjs`), `mkDesc` (`seed-storefront-plan.mjs`) and `resolveItemImages` (`shared/seed/images.mjs`) from the templates folder `install/templates.mjs` prints. Order: install Stores → create the 11 categories that don't exist yet (sequential: the tree 409s on concurrent creates), parents first, with uploaded images → `setupStore(plan)` (currency, products, assignments, photos, choice links) → info sections → slug check → write `.seed/seed-result.json`. Re-runnable: everything is matched by name, unique name or slug.
3. Delete the samples from `preexisting[]` after you OK the list.
4. Deploy the kit's storefront code, delete the unused UI, switch imports from `src/data/types.ts`.
5. Smoke-test the data layer through a temporary page on the local dev server, deleted before commit.

Server cost when pages use this later: a category page is 2–3 sub-requests (category by slug, products, categories), well under 20.

## Steps

- [x] 1. Add `.seed/` to `.gitignore`; check the Wix CLI login (`npx wix whoami` on Node 24). (check: `git status --short` no longer lists `.seed/`; whoami prints an account)
- [x] 2. Write `build-plan.mjs`, run it. (check: 12 products, 22 choice photos, 11 categories, 36 sections; every `imagePath` exists; no Court 1 Retro path; Lifestyle image = `kix-meridian-premium/photos/sail-black.png`)
- [x] 3. Re-read the Create Category, Bulk Create Info Sections, Bulk Add Info Sections and Update Product articles in full; write `seed-kix.mjs`; run it once. (check: result has 12 products, `failures: []`, `imagesAttached` 11 (Court 1 Retro has none), `choiceImagesLinked` 22, empty `imageFailures`/`choiceImageFailures`; any failure → re-run the same script once, then stop and report)
  - *(result)* Run 1 created the 11 categories, the 12 products (photos, choice links), all 36 sections, then got `429 {}` on the first Bulk Add Info Sections call and stopped before writing its result. The wrapper now retries 429 with backoff, waits 1.5 s between the 12 assignment calls, and skips the kit's `setupStore` once every plan product exists (a second run would attach the photos again); photo counts moved to the step 4 read-back. Run 2: categories existing, 36 sections existing, 12 products assigned, 0 slug fixes, `preexisting` = 12 Wix samples.
- [x] 4. Read back with `read-site.mjs` and one Query Categories read. (check: currency USD; 12 Kix products at catalog prices, three with compare-at; each gallery opens on its `main` photo; 11 categories with catalog slugs and Sports as parent of five; each product in its catalog categories; 3 sections per product with unique names; slugs match)
  - *(result)* `.seed/scripts/verify.mjs` (the kit's detail read per slug + Query Categories): `problems: []`. Every check above passed except currency: products read `ILS` although Site Properties read `paymentCurrency: USD` (the kit's undocumented PATCH had set it). Following Wix's "Change Store Currency" recipe, I sent the documented Update Business Region (`POST /site-properties/v4/properties/business-region`, `paymentCurrency: USD`, same value); about 3 minutes later all 12 products read `USD` ($159, was $185). Choice photos sit in `choicesSettings.choices[].media.items` (`linkedMedia` stays empty), which is what the kit's mapper reads.
- [x] 5. Show you the `preexisting[]` list; after your OK, Bulk Delete Products on exactly those ids. (check: read-back lists only the 12 Kix products)
  - *(result)* You OK'd the 12 names. `totalSuccesses: 12, totalFailures: 0`; catalog now 12 products, none outside the plan.
- [x] 6. `deploy.mjs storefront --stack astro`, one `install.mjs`; delete `src/layouts/SiteLayout.astro` and `src/components/storefront/`. (check: deploy JSON lists `depsAdded`; `npm ls @wix/stores @wix/categories @wix/ecom @wix/redirects @wix/seo` resolves; no existing file changed in `git diff --stat` except `package.json` and `package-lock.json`)
  - *(result)* `depsAdded`: `@wix/stores`, `@wix/categories`, `@wix/ecom`, `@wix/redirects`, `@wix/seo`; `install.mjs` ran `npm install` (4 not in the lock), status 0, 155 packages. Resolved: `@wix/stores` 1.0.1016, `@wix/categories` 1.0.235, `@wix/ecom` 1.0.2727, `@wix/redirects` 1.0.134, `@wix/seo` 1.0.119; `astro` 5.18.2 and `@wix/astro` 2.75.5 unchanged. Deleted the deploy's `SiteLayout.astro` and `components/storefront/` (5 files).
- [x] 7. Point the 8 importers and `mock.ts` at `src/wix/storefront/types`, delete `src/data/types.ts`. (check: `npm run check` passes)
- [x] 8. Smoke test: a temporary page calls `fetchCategories()`, `fetchCategoryBySlug('lifestyle')`, `fetchProductsByCategory(popular.id)`, `fetchProductBySlug('kix-meridian-premium')` and `searchCatalog({ search: 'high' })` on `npx astro dev --port 4321`, and prints counts and fields. Delete the page. (check: 11 categories, Lifestyle with parent Sports and 4 products, 4 popular products, Meridian at $159 with compare-at $185, 2 color choices with photos, 10 sizes, Design code modifier, 3 info sections; search returns the High models)
  - *(result)* All as expected (Popular: Sandlot Suede $119, Orbit High $119, Nightshift High $189 was $220, Meridian $159 was $185; Court 1 Retro: empty gallery, null choice photos). Search for "high" returned the 4 High models but `total: 12`: the kit's `searchCatalog` counts with `filter` only and drops the search text (`catalog.ts` line 61). Also seen: info sections come back Care, Materials, Features (reverse of the catalog), and `breadcrumbs` is `[all-products]`, because Wix set each product's main category to All Products. The page was deleted; dev server stopped.
- [x] 9. `npm run build`. (check: passes; output shown)
- [x] 10. Close-out: Result, status, index, proposed AGENTS.md edits.

## Files

- Create (git-ignored): `.seed/scripts/build-plan.mjs`, `.seed/scripts/seed-kix.mjs`, `.seed/kix-plan.json`, `.seed/kix-extras.json`, `.seed/seed-result.json`
- Create (by the kit deploy): `src/wix/storefront/{types,catalog,catalog-core,cart,cart-core,cart-store,shop-store,product-detail-store}.ts`, `src/hooks/storefront/{useCart,useShop,useProductDetail}.ts`
- Change: `.gitignore`, `package.json`, `package-lock.json`, the 8 importers of `src/data/types.ts` (`home/CategoryRow`, `home/ProductRow`, `ui/CategoryCard`, `ui/ColorSelector`, `ui/ProductCard`, `ui/SizeSelector`, `ui/react/ColorSelector`, `ui/react/SizeSelector`) and `src/data/mock.ts` (imports `./types`)
- Delete: `src/data/types.ts`; the deploy's `src/layouts/SiteLayout.astro` and `src/components/storefront/`
- Plans: this file, `prompts/README.md`

## Acceptance criteria

- WHEN the Wix dashboard's Products page opens, THE SITE SHALL list exactly the 12 Kix products, priced in USD as the catalog.
- WHEN a seeded product is read, THE SITE SHALL return a Color option with the catalog's hex swatches and (except Court 1 Retro) a photo linked per color, the main color's photo first, a Size option in catalog order, an optional "Design code" text field of up to 20 characters, and its own Features, Materials and Care sections.
- WHEN categories are read, THE SITE SHALL return Men, Women, Kids, Sports, New Arrivals and Popular at the top level and Lifestyle, Running, Basketball, Skate and Training under Sports, with the catalog's slugs and product lists, and an image on the five sport categories.
- WHEN `fetchProductBySlug('<catalog slug>')` runs for any of the 12 slugs, THE SITE SHALL return that product.
- WHEN `npm run check` and `npm run build` run, THEY SHALL pass with the kit's storefront code in the project.
- No page's output changes, and no page imports the storefront data layer yet.

## Verification

- Step outputs: `build-plan.mjs` counts, the seed result JSON (trimmed to counts, failures and `preexisting`), `read-site.mjs` output, the category read-back.
- The smoke page's printed values.
- `npm run check` and `npm run build` output.
- A screenshot of the dashboard isn't possible headless; you check the Products and Categories pages yourself (**Test it yourself**).

## Risks and open questions

- **Wix AI credits: none.** Every image is a local upload (27 files, about 70 MB of PNG, into the site's Media Manager).
- **Choice photo linking** failed once in three products in the kit's own live runs; the kit retries once and a re-run links the rest. If `choiceImagesLinked` stays below 22 after two runs, I stop and report.
- **Gallery order** with choice-only photos is untested in the kit. If a gallery doesn't open on the main photo, the fix is one Update Product per product reordering `media` (the "Update product's main and choice images" example), which I'd ask about first.
- **Category `index`** follows creation order, as far as I can tell; the explore sidebar sorts by `index`. Created in the catalog's order (Lifestyle, Running, Basketball, Skate, Training), which matches the design's order.
- **The deploy's lockfile sync** (`lock.mjs`) may leave five packages out of the lock, so `install.mjs` runs `npm install`; Astro and `@wix/astro` stay pinned because we aren't the blank starter (as in plan 04).
- **Sample deletion is permanent.** Only ids in `preexisting[]`, only after you OK the list.

## Result

**Shipped.** Every element of the seven designs has a source or is listed as a gap (Data map above). The Kix site runs Wix Stores (Catalog V3) with the 12 Kix sneakers in USD: hex swatches with each colorway's photo linked (22 photos; Court 1 Retro none), catalog sizes, the optional 20-character Design code, three compare-at prices, 36 per-product info sections, and 11 categories with the catalog's slugs and nesting (5 sport images, Lifestyle's from Meridian Premium). Wix's 12 sample products are deleted. The kit's storefront data layer and hooks are in `src/wix/storefront/` and `src/hooks/storefront/`; `src/data/types.ts` is gone. `npm run check` and `npm run build` pass. No page changed; nothing was released.

**Differed from the plan:**
- Bulk Add Info Sections answered `429 {}` on back-to-back calls. The wrapper got backoff, pacing and a guard that skips the kit's `setupStore` once the products exist (a re-run would attach photos twice); photo checks moved to a read-back (`verify.mjs`).
- Currency: the kit's `setSiteCurrency` (an undocumented `PATCH /site-properties/v4/properties`) set `paymentCurrency: USD`, yet products created right after it read ILS for minutes. After the documented Update Business Region (same value), all products read USD within about 3 minutes. I can't tell whether the second call or plain lag fixed it; next time, use Update Business Region and re-read the products.
- Choice photos live in `choices[].media.items`, not `linkedMedia` (which stays empty). Not a problem; it's what the kit reads.

**Found for later plans:**
- Kit bug: `searchCatalog`'s `total` ignores the search text (counts the whole filtered catalog). The explore plan must not show `total` for a text search until the kit fixes it, or pass the search to the count via a documented field.
- Each product's main category is All Products, so `ProductDetail.breadcrumbs` is `[All Products]`. The product plan sets `mainCategoryId` to the sport category (Update Product), or builds breadcrumbs from `categoryIds`.
- Info sections read Care, Materials, Features. The product plan picks them by title, or reorders them with one Update Product per product.

**Lessons:**
- The kit's seed shares info sections by title and creates flat categories; nested categories with fixed slugs must exist before `setupStore`, which reuses them by name.
- Wix bulk product endpoints rate-limit back-to-back calls (429 with an empty body); pace them.
- A product's currency follows the site's after a delay; re-read products, not only Site Properties.

**One-pass prompt:** "Map every design element to Wix Stores, CMS or Members with a gaps list; seed .seed/kix-catalog via the kit's storefront seed with a wrapper for nested categories, per-product info sections (paced) and slugs, currency via Update Business Region, delete Wix samples after I OK the list; deploy the storefront data layer and hooks only."
