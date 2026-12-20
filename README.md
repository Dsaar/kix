# Kix: a 3D sneaker store

Kix is a sneaker store where shoppers can spin every shoe in 3D, recolor each of its parts, and buy that exact design. The design travels with the order as a design code.

It's a full storefront built on **Wix Headless**. The pages are an **Astro** server-rendered site with **React** islands, hosted by Wix. **Wix Stores, eCommerce, Members and CMS** handle the catalog, cart, checkout, accounts and content. The 3D viewer and customizer are **React Three Fiber** over **three.js**, and **PostHog** covers product analytics and error tracking.

**[Live site →](https://headless-ryngfifbmrx-danieljoshuasaar-1410.wix-site-host.com)**

![Kix home page: hero carousel with the Kix Summit High and the Shop by Category row](docs/screenshots/home.webp)

> Kix is a made-up brand. Every product, name and logo on the site is fictional, and no payment method is connected, so checkout stops at Wix's payment step.

---

## Features

### Spin the shoe in 3D

On any product page, the **3D** button replaces the photo with a live model in the colorway you picked. Drag to spin it, scroll or pinch to zoom, or turn it with the arrows. Picking another color swatch recolors the model in place, with no new download.

![Product page in 3D mode: the Kix Orbit High as a 3D model in Grape / Teal](docs/screenshots/product-3d.webp)

- three.js loads only when the shopper asks for 3D. Hovering the button prefetches the code but never the model.
- Models are compressed GLBs, each under 5 MB (meshopt, WebP textures, quantized meshes), served from Wix Media. The decoder is bundled, so nothing loads from a third-party CDN.
- Each model's parts, zones and per-colorway presets live in a Wix CMS collection, so recoloring is data, not code.
- If 3D can't run (no WebGL, a failed or slow load, a lost GPU context, a render error), the photos come back with one plain line explaining why, and the rest of the page keeps working.

### Design your own

While the shoe is in 3D, **Customize** opens a panel listing the model's named parts (3 to 7 per shoe). Pick a part, then a color from the shoe's own colorways, a 21-color palette or any color from the picker, and the model updates live.

![Customize panel: the upper is black, the collar strap coral, and a pie swatch shows the design's colors](docs/screenshots/customize.webp)

- A **pie swatch** joins the color row as soon as the design differs from the catalog colorway. Each slice is sized by how much of the shoe's surface that color covers, measured from the model's meshes.
- **Add to Cart** buys the base colorway in the chosen size and attaches a **design code** (`KX-LRTP0X · Upper #1F1F1F · Collar strap #F08A7E · …`). The store owner can read it on the order.
- **Signed-in shoppers** can save designs to their account and reopen them in 3D later. Guests see "Sign in to save", and their draft survives the trip through sign-in.

### Browse and filter

`/shop` and every category page have a sidebar with live product counts, a price range, color-family swatches and name search. Every filter runs on Wix across the whole category, and the URL keeps the selection, so a shared link opens the same filtered view, rendered on the server.

![Explore page: 12 sneakers in a 3-column grid, with category counts, price and color filters](docs/screenshots/explore.webp)

### Product page

The product page has a gallery with a thumbnail rail and a full-screen view, color swatches that swap the photo, and a size grid. **Add to Cart** stays disabled until the selection can be ordered, and a hint under it says why. Below that come the product's description, features and details, and recommendations ranked by same sport, then same gender.

![Product page: Kix Orbit High photo gallery, color swatches, size grid and disabled Add to Cart with a "Choose Size" hint](docs/screenshots/product.webp)

### Cart and checkout

The cart is Wix's own cart. It shows each line's colorway, size and custom design, with that design's colors one click away. It has quantity steppers, promo codes, and totals from Wix's estimate. **Checkout** hands off to Wix's hosted checkout, which returns the shopper to a thank-you page. Members also see their past orders on their account page.

![Cart: a customized Kix Orbit High with its design code and part colors, order summary and promo code](docs/screenshots/cart.webp)

### Accounts

Wix Members runs sign-in and sign-up: email and password, Google, email verification codes, reCAPTCHA on sign-up, and forgotten-password emails. The header's account menu leads to `/account`, where members edit their name, see their orders and open their saved designs.

![Sign in page: a red high-top on a cream panel beside the sign-in card with Continue with Google](docs/screenshots/sign-in.webp)

### A design system, built first

Every page is composed from 34 Astro primitives and 19 React twins. Both read one set of design tokens (colors, type, radii, motion) defined in `src/styles/global.css`. `/design-system` shows every token and primitive on one sheet, and `/design-system/twins` puts the Astro and React versions side by side so they stay in step.

![Design system sheet: brand colors, Archivo type scale, buttons, inputs, navigation, product cards](docs/screenshots/design-system.webp)

### Built for phones too

Each page has a phone layout derived from the desktop design, checked at 390 px.

<p>
  <img src="docs/screenshots/home-phone.webp" alt="Home page on a phone" width="300">
  &nbsp;&nbsp;
  <img src="docs/screenshots/product-phone.webp" alt="Product page on a phone, with a custom design swatch selected" width="300">
</p>

### Analytics and error tracking

Shopping events flow to PostHog through one typed `track()` wrapper with an event catalog: list views and filters, product views, 3D and customizer use, cart changes and checkout. Real 3D failures are reported as exceptions. Revenue comes from the server: a **Wix backend event** sends `order_paid` with the order total when an order's payment status changes to PAID, so no browser is involved.

Privacy is built in. Events carry member ids only, never names, emails or anything the shopper typed. A `before_send` hook strips query strings and hashes from every URL in every event, at any depth.

---

## Tech stack

| Area | Library | Version | Role |
|---|---|---|---|
| Framework | [Astro](https://astro.build) | 5.18 | Server-rendered pages (`output: "server"`), islands architecture |
| UI islands | [React](https://react.dev) + `@astrojs/react` | 18.3 | Explore, product, customizer and cart islands |
| 3D | [three.js](https://threejs.org) | 0.187 | GLTF loading, meshopt decoding, orbit controls, room lighting |
| 3D | [React Three Fiber](https://r3f.docs.pmnd.rs) | 8.18 | Declarative three.js scene in React, lazily imported |
| Styling | [Tailwind CSS](https://tailwindcss.com) via `@tailwindcss/vite` | 4.3 | Utility classes over our own design tokens |
| Type | [Archivo](https://fontsource.org/fonts/archivo) (`@fontsource-variable/archivo`) | 5.3 | Self-hosted variable font; condensed headlines via its width axis |
| Icons | [Lucide](https://lucide.dev) (`@lucide/astro`, `lucide-react`) | 1.87 | One icon registry for Astro and React |
| Platform | [Wix Headless](https://dev.wix.com/docs/go-headless) (`@wix/astro`, `@wix/sdk`) | 2.75 / 1.21 | Hosting, auth routes, sessions, SDK client |
| Commerce | `@wix/stores`, `@wix/ecom`, `@wix/categories` | 1.0 | Catalog V3, cart, hosted checkout, orders |
| Accounts | `@wix/members` | 1.0 | Member profiles, sign-in, recovery |
| Content | `@wix/data` | 1.0 | CMS collections: slides, 3D models, saved designs |
| Backend | `@wix/essentials`, `@wix/astro/builders` | 1.0 / 2.75 | Elevated server reads; the `orders.onOrderPaymentStatusUpdated` backend event |
| Analytics | [PostHog](https://posthog.com) (posthog-js snippet) | `defaults: 2026-08-30` | Product analytics, autocapture, error tracking |
| Tooling | TypeScript, `@astrojs/check`, Wix CLI | 5.9 / 0.9 / 1.2 | Type checks, dev server, builds, releases |

The storefront, members and CMS data layers (`src/wix/`) and their hooks (`src/hooks/`) come from Wix's headless kit, with a few additive fields marked in the code. The pages, islands and UI are Kix's own.

---

## Architecture

```mermaid
flowchart LR
  subgraph Browser
    P[Astro pages<br/>server-rendered HTML]
    I[React islands<br/>explore · product · cart]
    V[3D viewer + customizer<br/>R3F · three.js, lazy]
  end
  subgraph Wix["Wix (hosting + backend)"]
    S[Astro server<br/>on Wix hosting]
    ST[(Stores<br/>catalog)]
    EC[(eCommerce<br/>cart · checkout · orders)]
    M[(Members)]
    CMS[(CMS<br/>Slides · ProductModels · SavedDesigns)]
    MED[(Media<br/>photos · GLB models)]
    BE[Backend event<br/>order paid]
  end
  PH[(PostHog)]

  S -->|renders| P
  P --> I
  I --> V
  S --> ST & EC & M & CMS
  I --> ST & EC & CMS
  V -->|GLB| MED
  I -->|"track()"| PH
  BE -->|order_paid| PH
```

- **Server-first data.** Each page reads its data on the server in a few parallel calls (Wix limits backend requests to 1000 CPU-ms and 20 sub-requests), so the first HTML already holds products, prices and filtered results.
- **Islands only where there's interaction.** The explore grid, product page and cart are React islands on the kit's stores (`useShop`, `useProductDetail`, `useCart`). Everything else is plain Astro.
- **Elevated reads stay on the server.** Orders have no member-facing API, so `/account` and `/thank-you` read them with app permissions. That happens only after the server checks who is calling, and the results are filtered to that member, with names, emails and addresses removed.
- **Member data written as the member.** Saved designs use CMS permissions scoped to the author, written from the browser with the member's own session.

---

## Project structure

```
src/
├── pages/                 # Routes: /, /shop, /category/[slug], /products/[slug], /cart,
│                          # /thank-you, /account, /sign-in, /create-account, /forgot-password,
│                          # /design-system
├── layouts/Layout.astro   # Page shell: header, footer, PostHog snippet
├── components/
│   ├── ui/                # Design-system primitives (Astro) + ui/react/ twins
│   ├── site/              # Header, account menu, footer, logo
│   ├── home/ explore/ product/ cart/ auth/ orders/   # Feature components and islands
│   └── posthog.astro      # Analytics bootstrap and before_send privacy filter
├── server/                # Server-only data loaders and guards (per page)
├── lib/                   # Design model, design codes, saved designs
├── scripts/               # Client scripts: analytics track(), auth, menus, tracking
├── wix/                   # Wix data layer: storefront, members, CMS (from the headless kit)
├── hooks/                 # React hooks over the Wix stores
├── extensions/            # Wix app extensions (order-paid backend event)
├── data/                  # Editorial types, customizer palette, image credits
└── styles/                # global.css (tokens + primitives), site.css (layout)
prompts/                   # Feature plans, one per feature, with results and lessons
AGENTS.md                  # Living project memory: decisions, rules, known gotchas
```

---

## Running it locally

You need **Node.js 24.18 or newer** (for the Wix CLI) and access to the Wix site in `wix.config.json`.

```bash
npm install
npx wix login            # once
npm run wix env pull     # pull env values into .env.local
npm run dev              # wix dev → http://localhost:4321
```

Sign-in works only on port 4321, the one local origin the OAuth app allows.

| Command | What it does |
|---|---|
| `npm run dev` | Local dev server through Wix (`astro dev` also works) |
| `npm run check` | Type-check with `astro check` |
| `npm run build` | Type-check, then `wix build` |
| `npm run preview` | Shareable preview deployment |
| `npm run release` | Type-check, then release to the live site |

**Environment** (set with `wix env set`, read through Astro's `envField` schema):

| Variable | Used by |
|---|---|
| `PUBLIC_POSTHOG_PROJECT_TOKEN` | Browser snippet and the order-paid backend event |
| `PUBLIC_POSTHOG_HOST` | Same; defaults to `https://us.i.posthog.com` |

Products, prices, categories and content live in Wix, not in this repo.

---

## How it was built

Kix was built feature by feature with an AI coding agent (Claude Code), from page designs supplied as images. Each feature began as a written plan in [`prompts/`](prompts/README.md): goal, scope, decisions, steps and verification checks. Work started only after the plan was approved, and each plan closed with a result section recording what differed and what was learned. [`AGENTS.md`](AGENTS.md) holds the decisions and gotchas still in force, so every new session starts with the project's full context.

| # | Feature |
|---|---|
| 01 | Design system: tokens, primitives and the `/design-system` sheet |
| 02 | Home page from the design |
| 03–04 | Sign in, create account, Wix Members, account menu and page |
| 05 | Store data map, catalog seed, storefront data layer |
| 06 | Home page on live Wix data, with click tracking |
| 07 | Explore pages: filters, search, shareable URLs |
| 08 | Product page: gallery, pickers, add to cart, recommendations |
| 09 | 3D viewer with photo fallback and error tracking |
| 10 | Shoe customizer, design codes and saved designs |
| 11 | Cart, hosted checkout, thank-you page, orders, revenue events |

Every page was compared with its design at 1440 px and 390 px before it was called done.

## Current limitations

- **No payment method is connected**, so Wix's checkout can't place a real order. The thank-you page, account orders and `order_paid` event are built but unverified with a live order.
- **No reviews, wishlist or newsletter.** These appear in the designs but have no data source yet, so they're left out rather than faked.
- Custom designs cost the same as their base colorway, and the cart shows the base colorway's photo.

## License

Built as a demonstration project. All rights reserved.

