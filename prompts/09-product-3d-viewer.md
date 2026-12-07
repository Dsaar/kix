# 09 · Product 3D viewer: spin the shoe in the picked color, with photo fallback and tracking

Status: done

<!-- review → approved → done, or dropped. Only the user approves. -->

**Request:** "Turn on the 3D view on the product page, using the attached design. The 3D button and the 3D View thumbnail should open a React Three Fiber viewer that loads the shoe's model from Wix in the color the shopper picked, and show the photos if 3D can't load. Track viewer use with the PostHog instrument product analytics skill and report 3D errors with instrument error tracking skill." (image: the product design, as `prompts/prompt-assets/wix-details.png`, 866 × 1815)

## Goal

On `/products/<slug>`, a shopper presses the "3D" pill on the photo or the "3D View" thumbnail, and the photo tile turns into a live 3D shoe, in the color they picked. They can drag it to spin, scroll or pinch to zoom, and use the tile's arrows to turn it. Picking another swatch recolors it in place. "Photos" or any photo thumbnail goes back. If 3D can't run (no WebGL, the model fails to load, the GPU drops the context), the shopper sees the photos with one plain line saying why, and the page keeps working. PostHog receives viewer events with no personal data, and `$exception` events for real 3D failures.

## Out of scope

- The customizer (recoloring zones one by one, design codes): its own plan. This viewer shows only the catalog color presets.
- 3D anywhere but the product page (cards, explore). Full-screen 3D. AR.
- New or replaced models (Nightshift High and Drill TR photos still need replacing; their models are fine). Any Wix write.
- PostHog insights or dashboards. The PostHog MCP isn't authorized, and the named skills aren't installed. *(You chose to follow PostHog's docs.)*
- Upgrading React. Releasing.

## Decisions

- **Packages: `three` and `@react-three/fiber@8`, plus `@types/three` for TypeScript.** *(You chose; no drei.)* React is 18.3.1, and R3F 8.18.0's peers are `react >=18 <19` and `three >=0.133`. Orbit controls, the GLB loader, the meshopt decoder and the room environment come from three's own `three/examples/jsm/` addons. Nothing loads from a CDN. `three` takes the latest (0.187). If R3F 8 misbehaves with it in step 2 (console errors, black render), I'll stop and ask before pinning an older `three`.
- **The viewer opens inside the photo tile.** *(You chose.)* The color swatches beside it stay usable, so the 3D shoe recolors live.
  - The pill reads "3D" (Lucide `box`) on photos and "Photos" (Lucide `image`) in 3D.
  - The "3D View" thumbnail is checked while 3D shows; checking a photo thumbnail goes back to that photo.
  - In 3D, the prev/next arrows turn the shoe 45° ("Turn shoe left" / "Turn shoe right"), so keyboard and switch users can spin it too.
  - The full-screen button is hidden in 3D.
- **The model row is read on the server, in parallel with the product.** `getItemBy('ProductModels', 'productSlug', slug)` runs in wave 1 beside `fetchProductBySlug`, `fetchCategories` and the SEO config: 1 more sub-request, at most 11 per page. Reading by slug avoids a second wave; the row is kept only if its `productId` equals the product's id. The island receives `model: ProductModel | null`, so the server HTML already knows whether 3D exists.
  - The row is validated: `modelUrl` must start with `https://static.wixstatic.com/3d/`, every preset color must be `#RRGGBB`, and parts need a node and a zone. Anything else → `null`, logged without shopper data.
  - No row, a bad row or a failed read → the 3D pill and thumbnail render disabled with "3D view isn't available for this shoe" (today's markup and note), and the page is otherwise unchanged.
- **three.js loads only when a shopper asks for it.**
  - The viewer is `src/components/product/ShoeViewer.tsx`, reached through `import.meta.env.SSR ? null : lazy(() => import('./ShoeViewer'))`, so the server build drops it. It stays out of the page's first load.
  - Hovering or focusing the 3D pill or thumbnail starts fetching the viewer's code (not the model) so it's ready on press.
  - The three and R3F entry points and the four addon modules go in `vite.optimizeDeps.include` (Known gotcha: lazy 3D imports reload the dev server).
- **The photo stays until the shoe is ready.**
  - On press, the current photo stays in the tile with a status pill, "Loading 3D…", until the model's first frame renders. Then the canvas fades in over it (`--motion` tokens; no fade under `prefers-reduced-motion`).
  - The model fetch has a 20 s timeout; past that it counts as a load failure.
- **Color comes from the CMS presets, by `choiceId`.**
  - On load, each mesh named in `parts` gets its own material clone. Applying a preset sets each part's `material.color` to its zone's hex.
  - The GLB's own `baseColorFactor` already equals its `madeFromColor` preset in linear space (checked on Court 1 Retro), so this matches how the model was authored. Neutral shading is baked into the textures.
  - The preset follows the island's picked color (the main photo's colorway on first paint). A color with no preset shows the model's own colors.
  - Known limit kept: Black / Crimson, Graphite / Volt and Grape / Teal show without their accent in 3D (their accent is fused into other parts).
- **Scene.**
  - The canvas is transparent over the tile's cream (`tile-cream`).
  - Lighting: three's `RoomEnvironment` through `PMREMGenerator` (built locally, no HDR download) plus one soft key light.
  - `frameloop="demand"`, `dpr={[1, 2]}`.
  - The model is turned by `rotateYDegrees`, set on the floor (box bottom at y = 0) and framed by our own fit from its bounding box and the camera's field of view. drei's `Bounds` misframes it (Known gotcha).
  - `OrbitControls` rotate, with damping and zoom between 0.6× and 1.6× of the fit distance. Pan is off, and the polar angle is kept above the floor.
  - A slow turntable spin plays until the first touch, then stops for good; there is no spin under `prefers-reduced-motion`.
- **Phones.** The viewer fills the 38vh photo band. The canvas takes touch (`touch-action: none`) so a drag spins the shoe. The page still scrolls from everywhere outside the band. That trade-off is listed in Risks.
- **Accessibility.** The canvas wrapper is `role="img"` with `aria-label="3D view of {name} in {color}. Drag to spin, or use the arrows."`, updated on color change. The loading pill and failure line are `role="status"`. The 3D pill keeps `aria-pressed` while 3D shows.
- **Fallback: always the photos, with one line saying why.** Each failure returns the tile to the current color's photo and shows the line under the tile.

  | Reason | When | Pill after | Copy |
  |---|---|---|---|
  | `webgl_unavailable` | On press, a test canvas gets neither `webgl2` nor `webgl` | Disabled | "3D view needs WebGL, which this browser has turned off. Here are the photos." |
  | `load_failed` | Code chunk or model fetch fails, parse error, or 20 s timeout | Enabled (a retry clears the loader cache) | "We couldn't load the 3D view. Here are the photos." |
  | `context_lost` | `webglcontextlost` on the canvas | Enabled | "3D view stopped. Here are the photos." |
  | `render_error` | Anything else thrown inside the canvas, caught by our error boundary | Enabled | as `load_failed` |

  R3F 8's `Canvas` re-throws any error from inside the scene (loader errors included) to the nearest outer boundary, and its renderer creation throws there too (read in the 8.18.0 source). Its `fallback` prop only fills the `<canvas>` element, so it can't be our fallback.
- **Viewer events** (`EventMap` first; catalog data only, no personal data, nothing typed). `Product3dBase` = `product_id`, `product_slug`, `product_name`, `category_slug`.

  | Event | When | Properties |
  |---|---|---|
  | `product_3d_opened` | Shopper presses 3D or the thumbnail | base + `source: 'button' \| 'thumbnail'`, `color` |
  | `product_3d_loaded` | First frame of the model rendered, once per open | base + `color`, `load_ms` (press to first frame, rounded) |
  | `product_3d_interacted` | First drag, zoom or arrow turn of each open | base + `interaction: 'drag' \| 'zoom' \| 'arrow'` |
  | `product_3d_color_changed` | A swatch picked while 3D shows | base + `color` |
  | `product_3d_closed` | Back to photos by the pill or a photo thumbnail | base + `seconds_open` (rounded), `via: 'button' \| 'thumbnail'` |
  | `product_3d_failed` | Any fallback in the table above | base + `reason`, `color` |
  | `product_added_to_cart` (existing) | Unchanged, plus one property | + `viewed_3d: boolean` (3D was shown on this page load) |

  `viewed_3d` lets a funnel compare add-to-cart rates with and without the viewer. Colors are catalog choice names.
- **Error tracking: `reportError()` in `analytics.ts`, calling `posthog.captureException(error, properties)`** (PostHog docs, error tracking, web).
  - Our snippet's stub is older than the docs' one and has no `captureException`, so the helper waits for the loaded SDK, as `log()` already does. The snippet stays as it is.
  - It's called for `load_failed`, `context_lost` and `render_error` with `{ feature: 'product_3d', reason, product_slug, color }`.
  - It's not called for `webgl_unavailable` (the browser's setting, not a bug): that one is only the `product_3d_failed` event.
  - Errors are default-grouped (no custom fingerprint); PostHog's burst limit caps repeats.
  - A model URL has no query, and `before_send` already strips queries from URL-shaped values.
  - `capture_exceptions: true` (unhandled errors and rejections) stays on, so a bug outside our boundary is still reported.
- **Event plumbing.** A `useProduct3dTracking` hook beside `useProductTracking`. All calls go through `track()` / `reportError()`, which never throw.
- **Commits stage named paths only.** `prompts/prompt-assets/` and the uncommitted `AGENTS.md` edit from plan 08's close-out stay out unless you say otherwise.

## Context

- Request decisions from the question panel: three + R3F 8 only; viewer in the photo tile; PostHog from docs.
- Code read:
  - `ProductView.tsx`: gallery state, the disabled 3D pill and thumb, the `NO_3D` note;
  - `useProductTracking.ts`, `scripts/analytics.ts` (`track`, `log` waits for the SDK, `EventMap`);
  - `components/posthog.astro`: stub list without `captureException`, `capture_exceptions: true`, `defaults: '2026-08-30'`;
  - `server/product-data.ts` (wave 1 and 2, 10 sub-requests);
  - `pages/products/[slug].astro`, `react/ThumbnailStrip.tsx` (icon and disabled items);
  - `wix/cms/items.ts` (`getItemBy` = `queryItems` with `eq`, limit 1; throws on failure);
  - `global.css` button and thumb styles, `site.css` `.product-stage*`.
- Data:
  - `ProductModels` schema in `AGENTS.md` and `.seed/scripts/save-product-models.mjs` (row `_id` = product ID; presets checked against live Color choice ids at save time).
  - Court 1 Retro's GLB: `ROOT` with 6 `tripo_part_N` mesh nodes, one material each, `baseColorTexture` + `baseColorFactor` = its preset's linear color.
  - Extensions required: `EXT_meshopt_compression`, `EXT_texture_webp`, `KHR_mesh_quantization`; `KHR_materials_volume` is used but not required.
  - Every model is under 5 MB (Pacer 2 is the largest at 4.53 MB).
- Versions: `react` 18.3.1, `astro` 5.18.2; npm `@react-three/fiber` 8.18.0 (peers above), `three` 0.187.0. R3F 8.18.0 source read (`Canvas`: `if (error) throw error`, `fallback` rendered inside `<canvas>`; `useLoader(Proto, url, extensions, onProgress)`; ColorManagement on, sRGB output).
- Docs read:
  - https://posthog.com/docs/error-tracking/installation/web and https://posthog.com/docs/error-tracking/capture (`captureException(error, additionalProperties)`, autocapture options, `$exception_fingerprint`, burst limits);
  - https://posthog.com/docs/error-tracking/installation/react.
  - R3F's v8 doc pages are gone (404); the current site documents v9 only, so the 8.18.0 package source stands in.
- Builds on plan 08 (gallery, events) and plan 05's `ProductModels` data. The design adds nothing for 3D beyond the white "3D" pill centered near the photo's bottom edge.

## Approach

1. **Server.**
   - `src/server/product-model.ts`: `loadProductModel(slug)` → validated `ProductModel | null`, with failures logged.
   - `product-data.ts` runs it in wave 1 and adds `model` to `ProductPageData`; the page passes it to the island.
2. **Island** (`ProductView.tsx`).
   - A `mode: 'photos' | 'loading' | '3d'` state plus `failure: Reason | null`.
   - The pill, the thumbnail (`3d` key enabled when `model`), and arrows that photo-step or turn depending on the mode.
   - It renders `<Viewer3d>` inside an error boundary (`Viewer3dBoundary`, a small class component) and passes it `model`, the picked `choiceId`, a `turn` counter and callbacks: `onReady(ms)`, `onInteract(kind)`, `onFail(reason, error)`.
3. **Viewer** (`ShoeViewer.tsx`, lazy).
   - `Canvas` → `Suspense` → `Shoe`: `useLoader(GLTFLoader, url, (l) => l.setMeshoptDecoder(MeshoptDecoder))`, scene clone, materials cloned per part, the fit, presets applied in an effect followed by `invalidate()`.
   - `Controls`: `OrbitControls` built in `useEffect` from `useThree`, with `change` → `invalidate`, damping stepped in `useFrame`, and the turntable until the first `start` event.
   - `Environment`: `RoomEnvironment` → PMREM.
   - It listens for `webglcontextlost` on `gl.domElement` and calls `onReady` on the first frame after the model is mounted.
4. **Analytics.** `EventMap` gains the six events and `viewed_3d`; `reportError()` joins `track()` and `log()`; `useProduct3dTracking.ts` holds open time and once-per-open flags.
5. **Styles.**
   - `site.css`: the canvas wrapper fills `.product-stage`, the loading pill sits where the 3D pill is, and the failure line goes under the stage.
   - `global.css`: one new token, `--duration-viewer-fade` (proposed 200ms, estimated), only if the existing motion tokens don't fit.
   - No new colors: the canvas is transparent over `tile-cream`, and the pills use `Button` variants.

## Steps

- [x] 1. Add this plan to `prompts/README.md`; on approval, set `approved`. (check: the index lists 09)
- [x] 2. Install `three`, `@react-three/fiber@^8.18.0`, `@types/three`; add `vite.optimizeDeps.include`. (check: `npm ls three @react-three/fiber react` shows one copy of each, R3F 8.18.x, no peer warnings; `npm run check` passes)
  - *(result)* `npm ls`: react 18.3.1, @react-three/fiber 8.18.0, three 0.187.0, @types/three 0.187.0, each deduped to one copy; no peer warnings. npm re-sorted `package.json`'s dependency keys. `npm run check` 0 errors (137 files).
- [x] 3. `product-model.ts` and wave-1 read; `model` reaches the island. (check: `npm run check`; `curl` dev: `/products/kix-court-1-retro` HTML has the island prop with a `static.wixstatic.com/3d/` URL and 2 presets; a slug whose row I fake as invalid in a unit run of `validateModel` → null; sub-request count in the file's header comment updated)
  - *(result)* `npm run check` 0 errors (138 files). On dev, all 12 product pages answer 200 and each island receives a model whose presets cover exactly the product's Color choice ids (parts 3–9; Nightshift High upper/sole only; laces on Circuit Trainer, Court 1 Retro, Meridian Premium). `validateModel` (bundled with esbuild, CMS read stubbed): a good row passes; null row, foreign host, URL with a query, a non-hex color, a preset zone no part has, a part without a zone and no parts all give null; a non-number rotation falls back to 0. Wave 1 is now 4 reads; the header says at most 11.
- [x] 4. Analytics: `EventMap` events, `viewed_3d`, `reportError()`, `useProduct3dTracking`. (check: `npm run check`)
  - *(result)* `npm run check` 0 errors. `reportError()` waits for the loaded SDK: the snippet's stub is an array until `array.js` replaces `window.posthog`, and has no `captureException`. Until step 5, the island passes `viewed_3d: false`.
- [x] 5. `ShoeViewer.tsx` and the island wiring (pill, thumbnail, arrows, loading, boundary, fallbacks, aria). (check on CDP, Chrome with `--use-angle=swiftshader --enable-unsafe-swiftshader`:
  - before any press, no `three` chunk and no `/3d/` request has loaded;
  - the pill and the thumbnail each open 3D; one GLB request returns 200 `model/gltf-binary` under 5 MB; a canvas renders non-blank pixels; the "3D View" thumb is checked and the pill says "Photos";
  - picking the other swatch changes the shoe's sampled upper/accent pixels toward that preset's hex, with no new GLB request;
  - drag, wheel and both arrows change the rendered pixels; "Photos" and a photo thumbnail go back;
  - with `static.wixstatic.com/3d/*` blocked → photos, the `load_failed` line, the pill enabled; with `--disable-webgl` → the `webgl_unavailable` line, the pill disabled; `WEBGL_lose_context.loseContext()` → photos, the `context_lost` line;
  - on Court 1 Retro, Meridian Premium (laces), Nightshift High (2 zones) and Mini Court; no console errors)
  - *(result)* CDP, Chrome on SwiftShader, Court 1 Retro:
    - before the press, 0 viewer or three requests and 0 `/3d/` requests;
    - the press shows "Loading 3D…" (`aria-pressed` true, 3D thumb checked, photo arrows and full-screen hidden), then 3D after 1.8–2.7 s;
    - one GLB: 200, `model/gltf-binary`, 2.28 MB; only then do the viewer chunks load (`ShoeViewer`, R3F, three, the four addons);
    - Team Red / White: 26% of shoe pixels are red, 0.2% dark. Black / Sail: 0% red, 15% dark, with no new GLB request;
    - the shoe holds still after a drag (0% change between still frames). A wheel changes 27% of pixels, the right arrow 40%, and the left arrow returns to within 3.6%;
    - the "Photos" pill and a photo thumbnail go back; the 3D thumbnail opens it again.
    - Fallbacks: `loseContext()` → photos plus "3D view stopped. Here are the photos."; the model blocked → photos plus "We couldn't load the 3D view…", pill still enabled, and a retry after unblocking opens 3D. In a separate run with `--disable-webgl`, the press shows the WebGL line, disables the pill and thumbnail, and makes 0 `/3d/` requests.
    - Meridian Premium (Sail / Black → White / Sage), Nightshift High (2 zones) and Mini Court (Royal Purple → Sky Blue) open, recolor with no new request, settle and respond to wheel and arrows. Nightshift's Black / Crimson shows without crimson (known limit: the accent is fused).
    - The console shows two errors on every run, even with WebGL off and 3D never opened, so both were there before this plan: React's `fetchPriority` prop warning (plan 08) and Wix's "AppId 196175ca… Client 404".

    Fixed on the way:
    - R3F forces a context loss when it disposes the canvas on close, and the listener read that as a failure. Context loss is now ignored once the viewer has unmounted.
    - The fit factor went from 0.92 to 0.78, because the shoe filled only 15% of the tile.
    - The GLB loads with `GLTFLoader.loadAsync` in an effect, not `useLoader`, which makes the timeout, the retry and the load-versus-render split explicit.
    - The failure line sits on the tile (top left) instead of under it, so the phone layout doesn't shift.
    - The React `Button` twin gained `loading` (the Astro twin's `data-loading` spinner).
    - Lucide `image` was added to the three icon registries.
- [x] 6. Events and errors on CDP (UA override, `sendBeacon` wrapper, and request bodies for PostHog's fetch posts): open → `product_3d_opened`, `product_3d_loaded` with `load_ms`; first drag → one `product_3d_interacted`; swatch → `product_3d_color_changed`; back → `product_3d_closed`; an add after 3D → `product_added_to_cart` with `viewed_3d: true`, and without 3D `false`; each forced failure → `product_3d_failed` with its reason, plus `$exception` for `load_failed` and `context_lost` and none for `webgl_unavailable`. No URL query or personal data in any payload. (check: decoded payloads)
  - *(result)* The test decoded PostHog's `sendBeacon`, `fetch` and XHR bodies (gzip), with the UA overridden. On Court 1 Retro, in order:
    - load: `product_viewed`;
    - pill: `product_3d_opened` {source button, color "Team Red / White"}, then `product_3d_loaded` {load_ms 502};
    - two drags and a wheel: one `product_3d_interacted` {drag};
    - the other swatch: `product_3d_color_changed` {"Black / Sail"};
    - the Photos pill: `product_3d_closed` {via button, seconds_open 12};
    - an add: `product_added_to_cart` {size 9, Black / Sail, viewed_3d true};
    - after a reload, an add: `viewed_3d` false;
    - the thumbnail: `opened` {source thumbnail}, `loaded` {368 ms}; two arrow turns: one `interacted` {arrow};
    - a photo thumbnail: `closed` {via thumbnail};
    - `loseContext()`: `product_3d_failed` {context_lost} plus `$exception` "Error: WebGL context lost" with `feature`, `reason`, `product_slug`, `color`;
    - the model blocked: `failed` {load_failed} plus `$exception` "TypeError: Failed to fetch".

    With WebGL off: only `product_3d_failed` {webgl_unavailable}, and no `$exception`. No email-like strings anywhere.

    Fixed on the way: the first run found 9 URLs with a query in `$exception` stack frames (Vite's dev cache-busters). `before_send` cleaned only 4 levels deep, and frames sit at level 6. `components/posthog.astro` now cleans to depth 10, and the rerun found 0.
- [x] 7. Design check at 1440 and 390: screenshots of photos mode (pill as drawn), loading, 3D, and a fallback line; compare with the design, list differences, fix, repeat. At 390, Add to Cart still ends in the first 844px screen. (check: remaining differences are listed ones)
  - *(result)* Court 1 Retro at 1440×900 and 390×844, in photos, loading, 3D and fallback modes. The layout doesn't move between modes. At 1440 the stage is 850×704 and Add to Cart ends at y=532. At 390 Add to Cart ends at y=813 of 844 in every mode, with no sideways scroll.

    Pass 1 found two differences, both fixed:
    - **Pill shape.** The drawn pill is fully rounded, white, with a soft shadow, no visible border and a bold label; ours was the secondary button (4px corners, gray border). `Button` gained `pill` in both twins (`.btn-pill`: `--radius-pill`, transparent border, `--shadow-control`, weight 600), with a sample on `/design-system` and the twins page. Both twins measure 70×32 with the same radius, weight and shadow.
    - **Blown-out whites.** White parts lost detail in 3D, so the lights went down: environment 0.7 → 0.6, ambient 0.35 → 0.25, key light 1.1 → 0.9.

    Remaining differences:
    - The design shows only the photo state. The "Photos" label, the loading pill and the fallback line are ours.
    - In 3D the tile is `tile-cream`, where each catalog photo has its own tan backdrop. The canvas is transparent over the tile.
    - The pill is 60×32 ("3D") and 79×32 ("Photos"), estimated against the drawn ≈70×32.
    - Plan 08's listed differences still apply.
- [x] 8. `npm run build`. (check: passes; the 3D chunk's size gzip is reported; `ProductView`'s chunk grows by under 5 kB gzip; no `WebGLRenderer` in the server output: `grep -r WebGLRenderer dist/server` finds nothing)
  - *(result)* Exit 0; `astro check` 141 files, 0 errors, 0 warnings.
    - `ProductView` is 59.07 kB (14.04 kB gzip), up 2 kB gzip from plan 08's 12 kB.
    - The lazy `ShoeViewer` chunk is 988.96 kB (265.34 kB gzip). Vite warns above 500 kB; R3F 8 imports all of three (`* as THREE`), so tree-shaking can't trim it. It loads only on a press or hover, never with the page.
    - The first build still had a `ShoeViewer` chunk with `WebGLRenderer` in `dist/_worker.js`: the prefetch `import()` sat outside the `import.meta.env.SSR` guard. With both the import and `lazy()` behind it, the server bundle has `const ShoeViewer = null`. No server file contains `WebGLRenderer`; the only other mention is the manifest's client asset name.
- [x] 9. Close-out: Result, status, index, proposed `AGENTS.md` edits.

## Files

- Create: `prompts/09-product-3d-viewer.md`; `src/server/product-model.ts`; `src/components/product/ShoeViewer.tsx`, `Viewer3dBoundary.tsx`, `useProduct3dTracking.ts`
- Change: `package.json`, `package-lock.json`, `astro.config.mjs` (`optimizeDeps`), `src/server/product-data.ts`, `src/pages/products/[slug].astro` (prop), `src/components/product/ProductView.tsx`, `useProductTracking.ts` (`viewed_3d`), `src/scripts/analytics.ts`, `src/styles/site.css`, maybe `src/styles/global.css` (fade token), the three icon registries if `image` or `rotate-*` icons are new (names checked in `node_modules/@lucide/*` first), `prompts/README.md`
- Wix: nothing written; reads `ProductModels` and the GLBs only.

## Acceptance criteria

- WHEN a product has a valid model row, THE SITE SHALL enable the 3D pill and the "3D View" thumbnail; WHEN it has none, THE SITE SHALL render them disabled with a note.
- WHEN a shopper presses either, THE SITE SHALL load three.js and the model only then, keep the photo until the first frame, and show the shoe in the picked color.
- WHEN the shopper picks another color in 3D, THE SITE SHALL recolor the shoe without reloading the model.
- WHEN WebGL is off, the model fails, times out or the context is lost, THE SITE SHALL show the photos and a one-line reason, and report it.
- THE SITE SHALL send the viewer events in Decisions once each as described, `$exception` events for real 3D failures, and no personal data or URL query.
- three.js SHALL NOT be in the server build or the page's first load.

## Verification

- `npm ls` output; `npm run check` and `npm run build` output with chunk sizes; the `grep` on the server build.
- CDP logs from steps 5 and 6 (requests, sampled pixels per color, fallback lines, decoded events, trimmed).
- Screenshots at 1440 and 390 in each mode, with the difference list.

## Risks and open questions

- **R3F 8 with three 0.187** isn't documented as tested (R3F 8 docs are offline; v10 needs three ≥ 0.185). Step 2 and 5 surface it; I'll ask before pinning an older three.
- **Headless WebGL** runs on SwiftShader, slower than a GPU: `load_ms` in tests isn't representative, and the 20 s timeout must not trip there.
- **Touch:** in 3D, the 38vh band takes drags for spinning, so a phone user scrolls by touching outside it. Acceptable for a viewer the shopper opened; revisit if PostHog shows `product_3d_opened` without `product_3d_interacted` and quick closes.
- **Dev duplicates:** in dev, React 18 re-dispatches errors caught by a boundary to `window.onerror`, so autocapture may send a second `$exception` locally. Production builds don't.
- **Slug drift:** the row is matched by `productSlug` and confirmed by `productId`; if an owner renames a slug, 3D turns off until the row is updated (logged).
- Adds 3 packages (you approved three + R3F 8; `@types/three` is its types). No Wix AI credits, no service, no Wix writes.

## Result

**Shipped.** On `/products/<slug>`, the "3D" pill on the photo and the "3D View" thumbnail open a React Three Fiber viewer inside the photo tile.
- **Loading.** The server reads the product's `ProductModels` row beside the product (by slug, confirmed by product id, validated) and hands it to the island. three.js and the model load only on the press; hovering the pill prefetches the code (7 chunks), never the model.
- **Color.** The shoe shows in the picked color from the CMS presets, and recolors in place when a swatch changes, with no new download.
- **Controls.** Drag spins it, scroll or pinch zooms, and the tile's arrows turn it 45°. "Photos" or a photo thumbnail goes back.
- **Fallbacks.** WebGL off, a failed or slow model (20 s), a lost GPU context or a render error each bring back the photos with one plain line.
- **Tracking.** PostHog receives `product_3d_opened`, `product_3d_loaded` (with `load_ms`), `product_3d_interacted`, `product_3d_color_changed`, `product_3d_closed` and `product_3d_failed`, and `product_added_to_cart` gains `viewed_3d`. Real failures also send `$exception` through a new `reportError()`.
- **Packages:** `three` 0.187, `@react-three/fiber` 8.18 and `@types/three`. Nothing was released.

**Differed from the plan:**
- **Model loading.** The GLB loads with `GLTFLoader.loadAsync` in an effect, not `useLoader`. That makes the 20 s timeout, the retry and the load-versus-render split explicit.
- **Failure line placement.** It sits on the tile (top left), not under it, so the phone layout doesn't move.
- **Pill design.** It needed a design-system change: `Button` gained `pill` (both twins, on the sheet and the twins page). The React `Button` also gained `loading`, mirroring the Astro twin's spinner. Lucide `image` was added to the registries.
- **`before_send` depth.** `components/posthog.astro` now cleans URLs to depth 10, not 4. `$exception` stack frames sit at depth 6, so their query strings were getting through.
- **Unplanned fixes.** R3F forces a context loss when it disposes the canvas on close. The first build left three in the server bundle (the prefetch `import()` sat outside the SSR guard).
- **Tuning.** Framing tighter (0.78 of the fit distance) and lights softer than first written.
- **No new token.** The fade uses `--duration-fast`.
- **Commits.** Steps were committed one by one; step 8 changed `ProductView` after steps 5–6 were tested, so the core viewer and hover tests were rerun on a restarted dev server.

**Lessons:**
- R3F 8's `Canvas` re-throws any error from inside the scene to the nearest outer error boundary. Its `fallback` prop only fills the `<canvas>` element, so it isn't a WebGL fallback. Disposing it fires `webglcontextlost`: ignore that event once the viewer has unmounted.
- `import.meta.env.SSR` must guard every `import()` of a browser-only module, prefetch helpers included, or the server bundle keeps it.
- R3F 8 imports all of three, so the viewer chunk is ~265 kB gzip whatever we import. Keep it lazy.
- Headless Chrome renders WebGL only with `--use-angle=swiftshader --enable-unsafe-swiftshader`. OrbitControls' damping decays per frame, and SwiftShader frames are slow, so a test must wait ~9 s before treating the frame as still.
- PostHog's `captureException` posts through fetch or XHR (gzip), not `sendBeacon`, so tests must wrap those too. Our snippet's stub predates `captureException`: calls must wait for the loaded SDK, which replaces the stub array.
- The `ProductModels` presets were saved against live choice ids, so `choiceId` matches the island's color choices directly on all 12 products.

**One-pass prompt:** "Turn on the product page's 3D button and 3D View thumbnail. Read the ProductModels row on the server by slug (check productId, validate URL and hex). Lazily import an R3F 8 viewer (three addons only: GLTFLoader with MeshoptDecoder, OrbitControls, RoomEnvironment; `flat`, `frameloop="demand"`), with both the `import()` and `lazy()` behind `import.meta.env.SSR`. Show it in the photo tile with the photo underneath until the first frame. Recolor part materials from presets by choiceId; drag, zoom, 45° arrow turns. Make the pill a rounded `Button pill`. Fall back to photos with one line for no WebGL, a load failure or a 20 s timeout, context loss (ignored after unmount) and render errors. Track opened, loaded, interacted, color_changed, closed and failed, plus `viewed_3d` on add to cart; send `$exception` via a `reportError()` that waits for the SDK, and clean `before_send` deep enough for stack frames."
