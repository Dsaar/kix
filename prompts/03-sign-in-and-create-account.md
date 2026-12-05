# 03 · Sign in and create account

Status: done

<!-- review → approved → done, or dropped. Only the user approves. -->

**Request:** "Build the sign in and create account pages from the two attached designs using our design system components. Include feild validation, loading and error states, the password visibility toggle and the Continue with Google button, and make both pages work on phones. Don't connect real sign in yet." (images: two 1448×1086 designs. Create account: header, a cream left panel with headline and two high-tops on plinths, a right-hand card with the form. Sign in: the same layout with one high-top.)

## Goal

A shopper can open `/sign-in` and `/create-account` and see both pages as drawn, at 1440px and 390px. They can fill in either form, get clear errors on each field, toggle password visibility and submit. Submitting shows a loading state, then either a form error or a "preview only" notice. Nothing is sent to Wix yet. Every call goes through one client module, `src/scripts/auth-client.ts`, whose results copy the JSON that `@wix/astro`'s `/api/auth/login` and `/api/auth/signup` return. Wiring it later means swapping the mocked bodies for `fetch` calls, with no change to the pages.

## Out of scope

- Real sign-in, sign-up, Google sign-in, sign-out and sessions (the wiring plan).
- `/forgot-password`: the link renders, but the page (Send Recovery Email) comes with the wiring plan. It returns 404 until then.
- `/terms` and `/privacy`: the links render and return 404 until those pages exist. Both must exist before real signup goes live.
- Email verification, owner approval and captcha steps. The kit's routes return these states, and the wiring plan handles them.
- Remember me (left out, per your answer).
- Saving first and last names to the member (`updateMember` after signup, in the wiring plan).
- Analytics: PostHog isn't set up yet.
- Release: both pages stay `noindex` and unreleased until they're wired.

## Decisions

- **Scale: design-system sizes, wide layout.** *(user chose)* Fields and buttons are 48px and the header is 60px. Headlines come from the type scale: 56px panel headline, 40px card title. The two-column split and the card fill 1440 as drawn. The designs draw controls about 1.4× larger (68px buttons, 58px fields) on a 1448px canvas, so sizes here use the system, and the layout uses the canvas width.
- **Remember me: left out.** *(user chose)* In production, `@wix/astro` stores the session in a cookie with no `maxAge`, so the session already ends when the browser closes. Its built-in login route has no option to keep it longer. The row keeps only "Forgot password?" on the right.
- **Cross-links added.** *(user chose)* Under the Google button: "New to Kix? Create account" on sign in, and "Already have an account? Sign in" on create account.
- **Create account subtitle rewritten.** *(user chose)* "Create an account to track your orders and check out faster." Favorites and early access have no data source.
- **Headings:** the card title is the page's `h1` ("Sign in" / "Create account", uppercased by CSS). The panel headline is a styled `<p>`, so the page heading names the task.
- **Field labels as drawn.** Sign in has visible labels ("Email", "Password") with placeholders. Create account has placeholder-only fields, named by `aria-label` (the existing `Input` pattern). Each error message is tied to its field with `aria-describedby`, so it stays identified while the shopper types.
- **Password toggle:** the existing `Input` reveal button. It shows `eye` while the password is hidden ("Show password") and `eye-off` while it's shown. The two designs disagree here (sign in draws `eye`, create account draws `eye-off`), so this follows the primitive.
- **Validation** runs in the browser on blur and on submit. An error shows only after the shopper has left a field they edited, or after a submit attempt. From then on it updates as they type, so errors clear as they're fixed. A submit with errors shows them all and focuses the first invalid field.
  - Email: required, plus a `name@domain.tld` shape check.
  - Sign-in password: required only. Never check a returning member's password length.
  - New password: 8 to 100 characters. The wiring plan checks Wix's own policy and aligns the limits if they differ.
  - Confirm password: required and must match. It re-checks when the password changes, once it's been touched.
  - First and last name: required, 50 characters at most, trimmed.
  - Terms checkbox: required.
- **Messages** (each starts with a `circle-exclamation-point` icon):

  | Case | Message |
  |---|---|
  | Missing first name | "Enter your first name." |
  | Missing last name | "Enter your last name." |
  | Missing email | "Enter your email." |
  | Invalid email | "Enter a valid email, like name@example.com." |
  | Missing password | "Enter your password." |
  | New password too short | "Use at least 8 characters." |
  | New password too long | "Use 100 characters or fewer." |
  | Missing confirmation | "Enter your password again." |
  | Passwords differ | "Passwords don't match." |
  | Terms not checked | "Agree to the Terms of Service and Privacy Policy to continue." |

- **Loading:** the submit button keeps its ink fill and shows a spinning `loader-circle`. Its label becomes "Signing in…" or "Creating account…", and it gets `aria-busy="true"`. Fields go `readonly`, and the Google button and repeat submits are ignored until the request settles. With reduced motion, the spinner doesn't spin, and the label alone says it's working.
- **Form errors** use a new `Alert` (error) at the top of the form, in a live region, and focus moves to it:

  | Code | Message |
  |---|---|
  | `invalidCredentials` | "Email or password is incorrect." |
  | `emailAlreadyExists` | "An account with this email already exists. Sign in instead." The last sentence links to `/sign-in`. |
  | `serviceError` / `networkError` | "We couldn't reach Kix. Check your connection and try again." |

- **Mock results.** No credentials leave the browser, and nothing is stored. Each call waits about 900 ms, then:
  - `wrong@kix.test` gets `invalidCredentials` (sign in).
  - `taken@kix.test` gets `emailAlreadyExists` (create account).
  - `down@kix.test` gets `serviceError` (both).
  - Any other address succeeds and shows an `Alert` (info): "Preview only: sign-in isn't connected yet, so nothing was sent." Real wiring redirects instead.

  `.test` is a reserved domain, so these addresses can never belong to a real shopper.
- **Continue with Google:** a `GoogleButton` primitive styled as an outline Button, with Google's official G. That logo is the one brand mark AGENTS.md allows. While mocked, clicking it shows the same preview notice. Wired, it becomes a link to `/api/auth/login?idp=google&returnToUrl=…`, which `@wix/astro` already supports.
- **Google G file:** the logo lives as `public/images/brand/google-g.svg`, unchanged from Google's sign-in branding assets. Its four colors are part of a third-party logo, like a photo, not UI tokens. Before using it, the build reads Google's sign-in branding guidelines to check the button meets them (white fill, gray border, unmodified G, "Continue with Google").
- **No-JS fallback:** forms use `method="post"` with no `action`, so a submit without JS posts back to the same page, and the password never lands in the URL. The wiring plan sets `action` to the `@wix/astro` routes, which also accept plain form posts.
- **Page surface:** white (`surface="card"`). The right column is white, and the card is set apart by a 1px `--color-border` border and a soft shadow, as drawn. The left panel reuses `--color-tile-cream`: sampled #F2E9E0, against the token's #F2E7DD.
- **Header and footer:** `Header layout="page"`, with no nav item current. The design bolds MEN, but these aren't Men pages, the same call as home. The account icon now links to `/sign-in` instead of `/account`, because no account page exists. When the account page ships, it gets the icon back and sends signed-out shoppers to `/sign-in`. The site `Footer` sits below both pages for the legal links. The designs are cropped above any footer.
- **Phones (below 1024):** the page stacks, keeping the hierarchy:
  - a cream text band: headline 40/40, subtitle 16/24, padding 24/16, with no photo, so the form sits near the top;
  - then the card at full width, inside a 16px gutter, with padding 24. The name fields stay two columns at 390.
  - The photo shows from 1024 up.
- **Photos:** free stock per AGENTS.md (Burst first, then Unsplash and Pexels by web search), retried in this plan. Only unbranded high-tops, ideally on a plain light background, credited in `image-credits.ts` as `auth-sign-in` and `auth-create`. If nothing suitable turns up, sign in reuses `strata-high.jpg` and create account reuses `card-torque.jpg`, both already credited. The report says which happened.
- **Branch:** `auth-pages`, cut from `home-page`, which holds plans 01 and 02 (`main` is still the Wix starter).

## Context

- Read: `AGENTS.md`, `prompts/02-home-page.md`, `src/styles/global.css`, `src/styles/site.css`, `src/components/ui/{Input,Button,Photo}.astro`, `icon-config.ts`, `icons.ts`, `src/components/site/{Header,Logo}.astro`, `src/layouts/Layout.astro`, `src/pages/index.astro`, `src/data/image-credits.ts`, `src/pages/design-system/index.astro`, `astro.config.mjs`, `package.json`.
- Installed: astro 5.18.2, @wix/astro 2.39.x, React 18.3.1, @lucide/astro 1.87.0 (it has `check`, `loader-circle`, `circle-exclamation-point` and `info`).
- `@wix/astro` auth source (`node_modules/@wix/astro/build/dependencies/astro-auth/backend-runtime/`):
  - Routes: `/api/auth/login` (GET with `idp=google|facebook`, `returnToUrl` for OAuth; POST for credentials), `/api/auth/signup` (POST), `/api/auth/verify-email`, `/api/auth/logout`, `/api/auth/callback`.
  - Credentials body: `{ email, password, returnToUrl?, failureUrl?, recaptchaToken?, invisibleRecaptchaToken? }`.
  - JSON responses:
    - success `200 { loginState: 'SUCCESS', redirectUrl }`
    - failure `422 { loginState: 'FAILURE', errorCode }`, where `invalidEmail` and `invalidPassword` collapse to `invalidCredentials` on login
    - `403 { loginState: 'EMAIL_VERIFICATION_REQUIRED' | 'OWNER_APPROVAL_REQUIRED' | 'USER_CAPTCHA_REQUIRED' | … }`
    - errors `{ error: 'AUTH_SERVICE_ERROR' | 'ALREADY_LOGGED_IN' | 'INVALID_REQUEST' | … }`.
  - Session cookie `wixSession`: no `maxAge` in production (3 h in dev).
- Designs measured with a headless-Chrome canvas probe. At 1448 wide:
  - sign-in card 508×663, its top 135 below the header;
  - fields 58 tall, buttons 68 tall;
  - left panel 54.4% of the width;
  - panel text inset about 80–90 from the left.
- Builds on plans 01 and 02 (tokens, `Input` with its reveal toggle, `Button`, `Header layout="page"`, `Footer`, `Photo`, `image-credits.ts`).

## Approach

**Who owns what.**
- Primitives and their styles: `src/components/ui/` and `global.css`.
- The two-column auth shell: `src/components/auth/AuthLayout.astro`, with its sizes in `site.css`.
- Behavior: `src/scripts/auth-form.ts` (validation, states, messages), which calls `src/scripts/auth-client.ts` (the mock, later Wix).
- No React island: the forms are plain HTML with one module script, the same pattern as `Input`'s reveal and `Carousel`.

**`auth-client.ts` contract** (stays the same when wired):

```ts
export type AuthErrorCode =
  | 'invalidCredentials' | 'emailAlreadyExists' | 'emailVerificationRequired'
  | 'ownerApprovalRequired' | 'captchaRequired' | 'serviceError' | 'networkError';
export type AuthResult =
  | { ok: true; redirectUrl: string | null } // null = preview: nothing sent
  | { ok: false; code: AuthErrorCode };
export const AUTH_PREVIEW: boolean; // true while mocked
export function signIn(input: { email: string; password: string; returnToUrl?: string }): Promise<AuthResult>;
export function signUp(input: { email: string; password: string; returnToUrl?: string }): Promise<AuthResult>;
export function googleSignInUrl(returnToUrl?: string): string | null; // null while mocked
```

`signUp` takes only email and password, as the Wix route does. The names stay in the form for the wiring plan's `updateMember`.

### New tokens (global.css)

| Token | Value | Used for |
|---|---|---|
| `--shadow-card` | `0 1px 2px rgb(17 17 17 / 0.04), 0 8px 24px rgb(17 17 17 / 0.05)` | auth card *(est.)* |
| `--duration-spin` | 800ms | loading spinner rotation |

Error color is `--color-destructive` (brand #E10600, 6.4:1 on white). Error alert text is `--color-brand-strong` on `--color-sale-tint`, and the info alert is `--color-info-strong` on `--color-info-tint`, the existing badge pairs. Each pair is checked in Verification.

### Primitive changes (all shown on `/design-system` in a new "Forms" row)

- **Icons:** add `check`, `loader-circle`, `circle-exclamation-point` and `info` to `icon-config.ts`, `icons.ts` and `react/icons.ts`.
- **Input:**
  - New `invalid?: boolean` prop: sets `aria-invalid`. `.field:has([aria-invalid='true'])` gets a `--color-destructive` border, and keeps it on hover and focus.
  - New `labelled?: boolean` prop: skip `aria-label` when a visible `<label for>` names the input.
  - `id`, `name`, `autocomplete` and `aria-describedby` already pass through.
- **New `FormField`:** wraps one `Input`.
  - Optional visible label: `--text-small` 14/20, condensed, weight 500, ink, 8 above the field.
  - An error line with a stable id, always in the DOM and empty while valid: `--text-small` 14/20, `--color-destructive`, a 16px `circle-exclamation-point` icon, 8 below the field.
  - It wires `aria-describedby` to the error line.
- **New `Checkbox`:** a label holding a visually hidden native checkbox, a box and slotted text.
  - Box: 20×20, `--radius-sm`, 1.5px `--color-muted-foreground` border. The drawn light gray is 1.2:1 on white, and the box needs 3:1 to be seen.
  - Checked: ink fill and a white 14px `check`.
  - Focus ring as `.size`. Invalid: `--color-destructive` border.
  - Text: 14/20 `--color-foreground-soft`, gap 12, row min-height 24. It has its own error line like `FormField`.
- **New `Alert`:** `variant: 'error' | 'info'`.
  - Padding 12/16, `--radius-control`, 20px icon (`circle-exclamation-point` / `info`), text 14/20.
  - The live wrapper is in the DOM from page load (`role="alert"` for error, `role="status"` for info). The script fills it and toggles `hidden`.
- **New `Divider`:** a 1px `--color-border` rule with an optional centered label ("OR": 14/20, condensed, weight 500, `--color-muted-foreground`, 16 gap each side).
- **New `TextLink`:** an underlined link (`text-decoration` set explicitly, since Tailwind preflight strips it).
  - Tones: `ink` and `soft` (`--color-foreground-soft`). Hover is ink with no underline.
  - Used for "Forgot password?", the Terms and Privacy links, and the cross-links.
- **Button:**
  - New `caps` prop (uppercase, for "SIGN IN" and "CREATE ACCOUNT").
  - New `loadingLabel` prop: renders a hidden `loader-circle` (`.btn-spinner`) and stores the label.
  - `[data-loading]` shows the spinner, swaps in the loading label, keeps the variant's fill and sets `cursor: progress`. It's declared after the variants (CSS order gotcha).
  - The spinner rotates over `--duration-spin` and stops under reduced motion.
- **New `GoogleButton`:** `.btn .btn-outline .btn-block` with the 20px G (`alt=""`) and "Continue with Google". It's a `<button>` while mocked, and gets an `href` once wired.
- **New `AuthCard`:** `--color-card` fill, `--border-width` `--color-border` border, `--radius-md`, `--shadow-card`, padding 40 (24 on phones). The title is an `h1`, `--text-h1` 40/48, condensed bold uppercase, 24 above the form.

### Page layout (1440)

`Layout surface="card" noindex`, `Header layout="page"`, then `<main class="auth">` and `Footer`.

- `.auth`: grid `minmax(0, 6fr) minmax(0, 5fr)` (54.5% / 45.5%, drawn 54.4%), min-height `calc(100svh - 3.75rem)`.
- **Panel** (`tile-cream`): a flex column with padding 88 top and 80 sides.
  - Headline: `<p>` in `--text-display` 56 at the tight 56 line height, condensed bold uppercase. Each drawn line is its own block span, so the breaks match:
    - sign in: "Sneakers / move culture / forward"
    - create account: "Join a bigger / sneaker culture"
  - Subtitle: `--text-title` 20 at line height 28, `--color-foreground-soft` (5.9:1 on cream), max-width 26rem, 16 below.
    - sign in: "Same passion. / A more personal experience."
    - create account: the rewrite.
  - Photo: `flex: 1`, min-height 22rem, 40 below the subtitle, full panel width (negative inline margin), `object-fit: cover`, `object-position: center bottom`.
- **Form column:** card centered on both axes, padding 40 block and 32 inline, card max-width 30rem (480).
- **Sign-in card**, top to bottom:
  1. `h1` "Sign in"
  2. Error alert slot
  3. Email field: label "Email", placeholder "Enter your email", `type=email`, `autocomplete=email`
  4. Password field, 20 below: label "Password", placeholder "Enter your password", `autocomplete=current-password`, reveal toggle
  5. "Forgot password?" `TextLink soft` → `/forgot-password`, right-aligned, 16 below
  6. `Button` primary block caps "Sign in", 24 below
  7. `Divider` "OR", 20 margins
  8. `GoogleButton`
  9. Cross-link line (14/20 soft, centered, 24 below): "New to Kix? Create account" → `/create-account`
  10. Info alert slot, under the submit area, for the preview notice
- **Create-account card**, top to bottom:
  1. `h1` "Create account"
  2. Error alert slot
  3. Two columns (gap 16): "First name" (`autocomplete=given-name`, `maxlength=50`) and "Last name" (`family-name`)
  4. Each 20 below the last: "Email address" (`email`), "Password" (`new-password`, `maxlength=100`, reveal), "Confirm password" (`new-password`, reveal)
  5. `Checkbox`, 20 below: "I agree to the Terms of Service and Privacy Policy." (`TextLink ink` → `/terms`, `/privacy`)
  6. Button caps "Create account", 24 below
  7. Divider "OR"
  8. `GoogleButton`
  9. Cross-link "Already have an account? Sign in" → `/sign-in`
  10. Info alert slot

### Phone (390) and tablet (below 1024)

- `.auth` becomes one column.
- Panel: padding 24/16, headline `--text-h1` 40 at line height 40 (lines may wrap further), subtitle body 16/24. The photo is hidden.
- Card: margin 24/16/40, padding 24, max-width 30rem, centered on tablets.
- Card title: `--text-h2` 32/40 below 1024, so the panel headline (40) stays the larger of the two.
- Header: as on home (logo, bag, user, menu). Footer: as on home.

## Steps

Commit after each step.

- [x] 1. Branch `auth-pages` from `home-page`. Add the tokens and icons. (check: `npm run check` passes; no hex colors outside `global.css`, apart from the Google G file)
- [x] 2. Primitives: Input props, FormField, Checkbox, Alert, Divider, TextLink, the Button `caps`/`loadingLabel` props, GoogleButton and AuthCard, plus the "Forms" row on `/design-system`. (check: the sheet shows each state (field empty, filled, error; checkbox off, on, error, focus; both alerts; button loading); the checkbox toggles with Space inside a real `<form>`; existing sheet rows are unchanged in a before/after screenshot)
- [x] 3. `AuthLayout`, `sign-in.astro` and `create-account.astro`, static, with no script. Header account icon → `/sign-in`. (check: both pages render at 1440 with every element above; one `h1` each)
- [x] 4. `auth-client.ts` (mock) and `auth-form.ts`: validation, loading, form errors, the preview notice and the Google preview. (check: the interaction script in Verification passes every case)
- [x] 5. Read Google's sign-in branding guidelines and add `google-g.svg` unchanged. (check: the button meets the guidelines; the report cites the page)
- [x] 6. Stock photo search and download, with credits, or the fallback reuse. (check: each file has a credit with a license, is under 200 KB, and shows no brand marks at 2×)
- [x] 7. Phone and tablet layouts. (check: no horizontal scroll at 390 or 768; the form starts within the first screen at 390×844)
- [x] 8. Visual compare loop against both designs at 1440 and 390 until no fixable differences remain. (check: the report lists every remaining difference and every estimated value)
- [x] 9. `npm run check` and `npm run build`. (check: both pass, output shown)

## Files

- Create:
  - pages: `src/pages/sign-in.astro`, `src/pages/create-account.astro`
  - shell: `src/components/auth/AuthLayout.astro`
  - primitives (`src/components/ui/`): `FormField.astro`, `Checkbox.astro`, `Alert.astro`, `Divider.astro`, `TextLink.astro`, `GoogleButton.astro`, `AuthCard.astro`
  - scripts: `src/scripts/auth-client.ts`, `src/scripts/auth-form.ts`
  - assets: `public/images/brand/google-g.svg`, and maybe `public/images/stock/auth-*.jpg`
- Change: `src/styles/global.css`, `src/styles/site.css`, `src/components/ui/Input.astro`, `src/components/ui/Button.astro`, `src/components/ui/icon-config.ts`, `src/components/ui/icons.ts`, `src/components/ui/react/icons.ts`, `src/components/site/Header.astro`, `src/data/image-credits.ts`, `src/pages/design-system/index.astro`, `prompts/README.md`

## Acceptance criteria

- WHEN a shopper opens `/sign-in` or `/create-account` at 1440px, THE SITE SHALL show the header, the cream panel with headline, subtitle and photo on the left, and the form card on the right, as drawn, at design-system sizes.
- WHEN either page is opened at 390px, THE SITE SHALL show the text band, then the form card, with no horizontal scroll and no photo.
- WHEN a shopper leaves an edited field invalid, or submits with invalid fields, THE SITE SHALL show that field's message under it, mark it `aria-invalid`, and on submit focus the first invalid field without calling `auth-client`.
- WHEN an invalid field becomes valid while typing, THE SITE SHALL clear its message immediately.
- WHEN the password and confirmation differ, THE SITE SHALL show "Passwords don't match." on the confirmation field.
- WHEN a valid form is submitted, THE SITE SHALL show the loading button (spinner, loading label, `aria-busy`), make the fields read-only, and ignore further submits and Google clicks until the result arrives.
- WHEN the mock returns an error, THE SITE SHALL restore the form and show the matching message in the error alert, with focus moved to it.
- WHEN the mock succeeds, THE SITE SHALL show the preview notice and send no network request.
- WHEN the eye button is pressed, THE SITE SHALL toggle the password between hidden and shown, and update the button's label and `aria-pressed`.
- WHEN "Continue with Google" is pressed while mocked, THE SITE SHALL show the preview notice.
- WHEN either page loads, THE SITE SHALL have one `h1`, a title, `noindex`, labelled inputs with the right `autocomplete` values, and no text below 4.5:1 contrast (3:1 for the checkbox box and the error border).

## Verification

- `npm run check` and `npm run build` (Node 24 prefix), output shown.
- Headless Chrome screenshots of both pages at 1440 and at 390 (in a 390px iframe), each next to its design, with a list of differences.
- `/design-system` screenshot of the new Forms row.
- An interaction script: Node driving headless Chrome over the DevTools protocol, run from the scratchpad with no new dependency. Its output is shown in the report. Cases:
  1. empty submit (every message shown, focus on the first field)
  2. bad email on blur
  3. short password
  4. mismatched confirmation
  5. unchecked terms
  6. errors clearing as the shopper types
  7. the toggle's `type` / `aria-pressed` / label
  8. the loading state during the 900 ms (button `aria-busy`, fields `readonly`, a second submit ignored)
  9. `wrong@`, `taken@` and `down@kix.test` (alert text, then focus)
  10. a valid submit (preview notice)
  11. the Google click
  12. zero network requests to `/api/auth/*` throughout
- A keyboard pass listing the tab order of each card.
- A contrast table from a node script: error red on white; `brand-strong` on `sale-tint`; `info-strong` on `info-tint`; `foreground-soft` on white and on cream; the checkbox border on white.

## Risks and open questions

- **reCAPTCHA:** AGENTS.md says to probe the site's signup policy before planning signup. This plan builds only the UI, and a probe POST could create a real member, so the wiring plan probes first. If Wix requires reCAPTCHA, the create-account card gains a captcha widget then, and the layout leaves room above the button.
- **Google sign-in** needs Google login turned on in the Wix site's member settings. That's a dashboard step for you in the wiring plan. Google's branding rules may need small tweaks to the button (checked in step 5).
- **Dead links until later plans:** `/forgot-password`, `/terms` and `/privacy` return 404. Terms and Privacy must exist before real signup.
- **Contrast deviations:** the checkbox border is darker than drawn, so it's visible at 3:1.
- **Estimated values:** `--shadow-card`, card padding and width, panel insets, field gaps, the panel photo's crop, and Archivo's width against the design's condensed face.
- **Cost:** no Wix AI credits, no paid services, no new dependencies, no release.

## Result

**Shipped** on branch `auth-pages`, not released, as the plan said.
- **Pages:** `/sign-in` and `/create-account` (`noindex`), matching both designs at design-system sizes, stacked on phones.
- **Primitives:** new `FormField`, `Checkbox`, `Alert`, `Divider`, `TextLink`, `GoogleButton` and `AuthCard`. `Input` gets `invalid`/`labelled`, and `Button` gets `caps`/`loadingLabel`. All of them are on `/design-system` in a new Forms row.
- **Behavior:** `src/scripts/auth-form.ts` handles validation, the busy state, form errors and the preview notice. It talks only to `src/scripts/auth-client.ts`. That file is a mock, and holds `fromWixResponse()`, which maps `@wix/astro`'s JSON for the wiring plan.
- **Header:** the account icon goes to `/sign-in`.

**Checks:**
- 21 of 21 interaction checks pass, with zero requests to `/api/auth/*`.
- No horizontal scroll at 390, 768 or 1024. At 390×844 the form starts at 312px (sign in) and 272px (create account).
- Every new color pair passes contrast.
- `npm run check` reports 0 errors, and `npm run build` passes.

**Differences from the plan:**
- **Icon name:** Lucide 1.87 renamed `circle-alert` to `circle-exclamation-point`, so both registries use the new name.
- **Google G:**
  - Google's current bundle (`signin-assets.zip`) holds only the new gradient G. The guidelines call the classic four-color G outdated.
  - The bundle's SVG draws the gradient with `foreignObject`, which Safari renders unreliably in `<img>`. So the file is the bundle's unmodified light, icon-only button PNG (`public/images/brand/google-signin-light-icon@3x.png`), shown through a 20×20 window around its G, not `google-g.svg`.
  - The border uses Google's light-theme stroke #747775 (new token `--color-google-stroke`), not `--color-border`.
  - The text stays Archivo, not Google Sans, to avoid a new font. Its color stays ink, not #1F1F1F.
- **Error alert:** it takes focus but isn't also a live region, which would announce it twice. The info notice is `role="status"`.
- **Preview notice placement:** it sits under the Google button, above the cross-link, next to the button that triggers it.
- **Panel photos:** `mix-blend-mode: multiply` and a top fade mask (not planned) remove the seam between the light stock backdrops and the cream panel.
  - Sign in reuses `strata-high.jpg`.
  - Create account uses a new Burst CC0 photo, `auth-pair.jpg` ("Hightop Lighted Sneakers", Matthew Henry).
- **Rejected photos** (recognizable brand designs or logos): Burst `new-shoes` and `sneakers-on-ladder` (Air Jordan 1 and 4), Burst `womans-sneakers` (Vans checkerboard), Pexels 18155790 (Louis Vuitton) and Pexels 29853661 (Jordan).
- **Empty new password:** it shows "Use at least 8 characters." There's no separate "enter a password" message.
- **Contrast figure:** error red on white is 4.97:1, not the 6.4:1 the plan estimated. It still passes.
- **Commits:** step 3's commit already included the scripts, because the pages import them.
- **Sheet check:** existing sheet rows were checked by eye on a full-page screenshot, with no pixel diff before and after.

**Remaining differences from the design (all decisions or brand swaps):**
- Header 60px (designs: 90 and 120). Headlines 56 and 40 (drawn: about 72 and 52). Controls 48 (drawn: 58–68).
- No nav item marked current.
- KIX wordmark instead of the swoosh.
- No Remember me.
- Cross-links added. The create-account subtitle is rewritten.
- The password toggle shows `eye` while the password is hidden. Create account draws `eye-off`.
- New gradient Google G with a darker border.
- Checkbox border darker than drawn, for 3:1 contrast.
- Footer below both pages.
- Stock photos of red LED high-tops instead of the drawn shoes on plinths.
- Archivo is slightly wider than the design's condensed face.
- The right column is white; the design samples #FDFCFB.

**Still estimated:** `--shadow-card`, card padding (40) and width (480), panel insets (88 top, 80 sides), field gaps (20), the photo crop and fade (30%), and the card's vertical position. The position follows from centering, and lands within about 25px of both designs.

**Lessons:**
- Lucide 1.x renames icons (`circle-alert` became `circle-exclamation-point`). List `node_modules/@lucide/astro/src/icons` before adding a name.
- Google's sign-in bundle now ships only the gradient G, and its SVGs use `foreignObject`. Use the bundle's PNG and crop with CSS, without editing the file.
- `@wix/astro` sets the `wixSession` cookie with no `maxAge` in production, so Remember me needs a custom route.
- Light-backdrop stock photos sit on a tinted panel with `mix-blend-mode: multiply` plus a mask fade.
- Headless Chrome's `--screenshot` ignores a `#hash`. Take a tall window and crop. `npx astro dev logs` streams and never exits, so don't run it in the foreground.
- Form interactions can be tested with no new dependency: Node 24's global `WebSocket` talking to Chrome's DevTools protocol, with focus emulation and real key events.

**One-pass prompt:** "Build plan 03's sign-in and create-account pages at design-system sizes: no Remember me, cross-links, truthful subtitle, mocked auth client shaped like @wix/astro's JSON, Google G from Google's bundle PNG, Burst photos blended into the cream panel; don't release."
