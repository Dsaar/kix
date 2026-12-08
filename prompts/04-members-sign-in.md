# 04 · Members sign-in, account menu and account page

Status: done

<!-- review → approved → done, or dropped. Only the user approves. -->

**Request:** "Help me build a Wix Headless site. If you don't have the Wix plugin, install it first. Then fetch and follow these instructions exactly: https://wix.com/headless/skill.md. Start with Wix Members for the sign in and create account pages we built, with email and password, Google, email verification and forgot password, plus an account menu in the header and a simple account page."

## Goal

A shopper can create a Kix account with email and password or with Google, confirm their email with a code when Wix asks for one, sign in, reset a forgotten password by email, and sign out. Once signed in, the header's person icon opens a small menu with their name and email, an Account link and Sign out. `/account` shows their profile (editable first and last name, login email, member since), emails them a password reset link, and signs them out. Signed-out visitors who open `/account` land on `/sign-in` and come back after signing in. The owner sees members in the Wix dashboard.

## Out of scope

- Upgrading to `@wix/astro` 3 / Astro 7 (it adds a built-in `/api/auth/reset-password` route). That's its own plan. Until then, forgot password calls Send Recovery Email directly.
- Remember me (plan 03 left it out: the `wixSession` cookie has no `maxAge`, so it needs a custom route).
- reCAPTCHA on sign in: the step 2 probe showed login doesn't require it. If Wix later asks for it there, sign in shows the captcha error and the code reuses the signup widget in a follow-up.
- `/terms` and `/privacy` pages (still 404, linked from create account).
- Orders, saved designs, addresses or any other account data (no store or CMS wired yet).
- Analytics events: `src/scripts/analytics.ts` doesn't exist yet.
- Releasing. The build ends on local checks, and the release is a separate question for you.

## Decisions

- **Install the Wix Members Area app.** *(user chose)* It's needed to read a member's name and email. It's installed with the kit's shipped seed `templates/members/seed/seed-members.mjs`, which installs only that app.
- **Signup probe with a throwaway member, deleted afterwards.** *(user chose)* Step 2 signs up `kix-probe-<timestamp>@example.com` once through `/api/auth/signup` and records the answer: SUCCESS, EMAIL_VERIFICATION_REQUIRED, OWNER_APPROVAL_REQUIRED or a captcha state. If it succeeds, the same member is the test account for Verification. At the end it is deleted through the Members API (owner call via the Wix MCP). You test the emailed verification code yourself.
  - *(amended after step 2)* The probe answered `422 {"errorCode":"missingCaptchaToken","loginState":"FAILURE"}`: the site requires reCAPTCHA for signup, and no member was created. Login with an unknown email answered `invalidCredentials`, so sign in needs none. The test member can now only be created by passing a real reCAPTCHA check in headless Chrome. If that fails, the signed-in checks (cases 3, 4, 8–11) move to **Test it yourself**, and nothing is deleted because nothing was created.
- **reCAPTCHA on create account.** *(user chose, after the step 2 probe)* The Astro signup route takes `invisibleRecaptchaToken` or `recaptchaToken` as top-level fields (docs: https://dev.wix.com/docs/go-headless/authentication/members/custom-login-page/add-custom-login-with-the-astro-integration, "Add reCAPTCHA protection"). Our page renders the challenge with Google's reCAPTCHA Enterprise script (`https://www.google.com/recaptcha/enterprise.js`, loaded on `/create-account` only, the first time the form is submitted), using Wix's site keys, which are constants in the installed `@wix/sdk` (`build/auth/oauth2/OAuthStrategy.js`: `captchaInvisibleSiteKey`, `captchaVisibleSiteKey`). The flow: submit runs the invisible check and sends `invisibleRecaptchaToken`. If Wix answers `USER_CAPTCHA_REQUIRED` or `invalidCaptchaToken`, a visible checkbox renders above the Create account button, and the next submit sends `recaptchaToken`. A token is used once and reset after every answer. The kit's `registerMember()` posts only email, password and `returnToUrl`, so a new data-layer function `registerMemberWithCaptcha()` in `src/wix/members/captcha.ts` posts the same JSON plus the token and reuses `auth-core.ts`'s `fromAuthRoute`. On SUCCESS, `auth-client.ts` navigates to `redirectUrl`, as the store does. No new npm package. A failed script load shows "We couldn't load the security check. Check your connection and try again." Google's reCAPTCHA badge stays at its default (visible), so no extra notice text is needed.
  - *(amended in step 4b)* An invisible token (2,425 characters, confirmed in the request) was still answered with `missingCaptchaToken`, so this site's signup setting is **Always** (visible checkbox). The checkbox now renders with the form on load (`SIGNUP_CAPTCHA_MODE = 'visible'` in `captcha.ts`), and an unsolved submit is stopped before any request. Headless Chrome can't tick it, so the test member needs a person to tick the checkbox once.
- **Account page: profile, password, sign out.** *(user chose)*
- **Account menu: a small dropdown on the person icon.** *(user chose)*
- **Kit path: `wix-project`, add the `members` vertical.** *(Wix Headless skill)* `context.mjs` reports shape `wix-project`, so: `deploy.mjs members --stack astro`, one `install.mjs`, file edits. No scaffold, no `init`, no reseed. The deploy copies with `force: false` (our files are never overwritten), adds only missing deps (`@wix/members`), leaves the lockfile's Astro 5 and `@wix/astro` 2.75.5 alone (we aren't the blank starter), and Tailwind is already wired.
- **Auth goes through the kit's store; our pages keep their markup.** The kit's `src/wix/members/member-store.ts` (`login`, `register`, `verifyEmail`, `logout`, `subscribeMember`, `getMemberState`) is framework-free, so our vanilla `auth-form.ts` calls it through `auth-client.ts`. No React login form. The kit's shipped presentation files (`components/members/*`, `layouts/SiteLayout.astro`, `pages/login.astro`) are deleted after the deploy: we have `/sign-in`, and a second login route would confuse shoppers. `hooks/members/useMember.ts` stays for future React islands. `fromWixResponse()` is removed, because the kit's `auth-core.ts` already maps the route answers.
- **Forgot password = Send Recovery Email, from the browser.** `POST https://www.wixapis.com/_api/iam/recovery/v1/send-email` with `{ email, redirect: { url, clientId } }` (docs: https://dev.wix.com/docs/api-reference/business-management/headless/recovery/send-recovery-email). It needs no permission, so it's a caller-permitted data-layer function (`src/wix/members/recovery.ts`) sent through the kit's `wixFetch` seam. No new package (`@wix/identity` isn't needed). `clientId` is the public OAuth app id (`appId` in `wix.config.json`). `redirect.url` is `<origin>/sign-in?reset=done`. The answer is the same whether or not the account exists ("If there's a Kix account for that email…"), so the page can't be used to discover who has an account.
  - *(amended in step 5)* The call runs on the server, not in the browser: `/forgot-password` posts to itself, the page frontmatter calls `sendPasswordResetEmail()` (the same `wixFetch` seam, ambient as the visitor), then redirects `303` to `?sent=1`. It works without JavaScript, like plan 03's forms, and keeps one code path for `/account`'s reset button. POSTs are checked with `isSameOriginPost()`, the same rule as `@wix/astro`'s `validateOrigin` (Astro's own `checkOrigin` is off in `astro.config.mjs`). Wix answers `404 Identity not found` for an unknown address, which the page treats as sent. Allow-list: added `/sign-in?reset=done` for localhost, the live origin and its `*-` preview origins (11 of 20 URIs).
- **Saving names after signup.** The `@wix/astro` 2.75.5 signup route takes only email and password. Create account stores `{ firstName, lastName }` in `sessionStorage` (`kix:pending-profile`) before submitting. The header script, which runs on every page, saves them once a member is signed in and their names are empty, then clears the key. It sets `contact.firstName`, `contact.lastName` and `profile.nickname` (so `displayName` reads as their name). Data-layer function `updateMyProfile()` in `src/wix/members/profile.ts`.
  - Update Member lists the Manage Members permission, and the docs don't say whether a member may update their own record. Step 6 tries it as the member first. **Pre-approved fallback** if Wix answers 403: a narrow `POST /api/account/profile` route that reads the caller's own member from their session (401 if none), validates both names (strings, trimmed, 1–50 characters), and elevates only `members.updateMember` for that member's own id, following the kit's `CUSTOM_OPERATIONS.md` and AGENTS.md's `auth.elevate()` rule.
  - *(result of step 6)* Update Member works with the member's own session: the header's save after signup answered `200`, and `/account` saves return `303 ?saved=profile`. The elevated fallback was **not** built. Both callers are server code that reads the member from the session cookie: `POST /api/account/profile` (JSON, used by the header) and `/account`'s own form POST.
  - *(fix, reported by you after step 7)* A signup that returned straight to `/account` showed empty name fields: `/account` rendered on the server at 22:24:22 and the header saved the names at 22:24:24. The names now wait in a first-party cookie (`kix_pending_profile`, 30 minutes, `SameSite=Lax`) instead of `sessionStorage`. `/account`'s frontmatter saves them before rendering (`src/server/pending-profile.ts`), and the header saves them on any other landing page. Whichever runs first clears the cookie, and both use one match rule (`pendingAppliesTo`: same login email, member has no names yet).
- **Account page gated on the server.** `/account` reads the member in its frontmatter (`fetchCurrentMember()`, one sub-request). No member → `302` to `/sign-in?returnTo=/account`. Signed in → render. It sends `Cache-Control: private, no-store`. The kit's `RequireAuth.tsx` says to gate on the server on Astro: a client gate flashes.
- **Signed-in members skip the auth pages.** `/sign-in`, `/create-account` and `/forgot-password` read the member in frontmatter and redirect a signed-in member to `returnTo` (same-site only) or `/account`, because the auth routes reject a logged-in caller (`assertLoggedOut`). These pages also send `private, no-store`, and drop `noindex` (they're real now).
- **Header menu reads the session in the browser.** Reading the member in every page's frontmatter would make every page per-visitor and uncacheable. The person icon renders as today's link to `/sign-in` (it works without JS and for visitors). A script subscribes to the store. For a member, it swaps the link for a menu button that looks the same, so there's no "Log in" flash.
- **Menu pattern: disclosure, not `popover`.** A `<button aria-expanded aria-controls>` toggles a positioned panel. It closes on Escape (focus returns to the button), on outside click and when focus leaves. Items: a header with name and email, then "Account" (link) and "Sign out" (button). Anchor positioning isn't in every Safari we support, so the panel is absolutely positioned in a relative wrapper.
- **Email verification step.** When signup or login returns `EMAIL_VERIFICATION_REQUIRED`, the card swaps to a code step: title "Check your email", "Enter the code we sent to {email}.", a "Verification code" field (`inputmode="numeric"`, `autocomplete="one-time-code"`), "Verify" (loading "Verifying…"), and "Use a different email", which goes back to the form. A wrong code: "That code didn't work. Check it and try again." An expired pending state: "Your code expired. Start again." The pending state is the route's server cookie; we keep nothing.
- **Other states:** `OWNER_APPROVAL_REQUIRED` → info alert "Your account is waiting for approval. We'll email you when you can sign in." `resetPassword` (403) → error "Reset your password to sign in." with a link to `/forgot-password`. Captcha states → error and stop (see Out of scope). `?reset=done` on `/sign-in` → info alert "Password updated. Sign in with your new password."
- **Google:** `GoogleButton` becomes a link to `/api/auth/login?idp=google&returnToUrl=<returnTo>` on both pages. You turn Google on in the site's member settings (You need to).
- **No-JS fallback:** sign in posts to `action="/api/auth/login"`, create account to `/api/auth/signup`, each with hidden `returnToUrl` and `failureUrl` (the page itself). On load, a `?errorCode=` from a failure redirect shows the matching form error. The exact query keys come from `failureRedirect()` in `@wix/astro`'s `session-*.mjs`, read in step 4.
- **Copy:** account page title "Account", lead "Signed in as {email}." Profile card "Profile", "Save changes" (loading "Saving…", then "Saved."). Password card "Password", "We'll email you a link to set a new password. It works for 3 hours." (Wix's documented link lifetime), button "Email me a reset link". Sign out: outline button "Sign out". Forgot password: title "Forgot password", "Enter your account email and we'll send you a link to reset your password.", "Send link" (loading "Sending…"), then info "If there's a Kix account for {email}, a reset link is on its way. It works for 3 hours.", and "Back to sign in".

## Context

- Wix Headless entry: fetched https://wix.com/headless/skill.md (= the plugin's `wix-headless-cold-start/headless-kit.md`). It routes an existing site to `wix-headless-kit` (`SKILL.md`, `guides/existing-site.md`).
- Skills loaded: `wix:wix-headless-cold-start`, `wix:wix-headless-kit` (plugin 1.42.1). Read: `templates/members/INSTRUCTIONS.md`, `seed/SEED.md`, `seed/seed-members.mjs`, `app/wix/members/{auth,client,members,member-store}.ts`, `components/members/RequireAuth.tsx`, `app-astro/pages/account.astro`, `shared/app/wix/sdk.ts`, `shared/CUSTOM_OPERATIONS.md`, `install/deploy.mjs`.
- Kit scripts: `context.mjs` → shape `wix-project`, publisher `cli`, npm ok, S3 ok. `check.mjs` → the plugin's kit is **behind** the repo (`install/deploy.mjs` differs, `install/vendor.mjs` missing); templates are the plugin's checkout.
- Installed: `@wix/astro` 2.75.5 (newest 2.x; 3.x exists), `astro` 5.18.2, `@wix/sdk` 1.21.19, React 18.3.1. Its injected routes (`build/integration/index.mjs`): `/api/auth/login` (GET with `idp=google|facebook`, `prompt`, `returnToUrl`; POST credentials), `/signup`, `/verify-email` (POST `verificationCode`, `failureUrl?`), `/logout`, `/callback`, `/logout-callback`. No reset route.
- Wix site `9242af30-01e3-4cd9-9504-6a87fe877f7b` (GetSiteContext): apps Promote SEO, Wix Invoices, Wix Payments. **No Members Area.** Plan: Free.
- Docs read: Send Recovery Email (REST + SDK), Update Member (SDK; permission `MEMBERS.MEMBER_UPDATE`), Register V2 / Login V2 (captcha variants), Verification intro (site member settings: `https://www.wix.com/dashboard/{metaSiteId}/member-permissions/settings`), wix-manage `references/sites/manage-oauth-apps.md` (allow-list), recipe "Find and Manage Site Members" (Update Member `profile.nickname` body, Delete).
- Builds on plan 03 (`src/scripts/auth-client.ts`, `auth-form.ts`, `AuthLayout`, `AuthCard`, `FormField`, `Alert`, `GoogleButton`).

## Approach

```
sign-in / create-account / verify step ── auth-form.ts ── auth-client.ts ──> kit member-store ──> /api/auth/* (@wix/astro)
forgot-password / account "reset link" ── recovery.ts (wixFetch) ──> /_api/iam/recovery/v1/send-email
header AccountMenu (every page) ── account-menu.ts ── subscribeMember ──> members.getCurrentMember (browser, ambient)
                                                └── pending names ── profile.ts updateMyProfile (or /api/account/profile fallback)
/account (SSR gate) ── fetchCurrentMember() in frontmatter ── account-page.ts (save names, reset link, logout)
```

- **Ownership:** auth and sessions belong to `@wix/astro` and the kit's members layer (AGENTS.md › Accounts). UI is our primitives. No secrets added.
- **`auth-client.ts`** keeps its exported shape (`signIn`, `signUp`, `googleSignInUrl`, `AuthResult`), adds `verifyCode(code)`, and maps the kit's `LoginResult` to our codes: `invalidPassword`/`invalidEmail`/`invalidCredentials` → `invalidCredentials`; `emailAlreadyExists`; `resetPassword` (new); `EMAIL_VERIFICATION_REQUIRED` → `emailVerificationRequired`; `OWNER_APPROVAL_REQUIRED` → `ownerApprovalRequired`; captcha codes → `captchaRequired`; anything else → `serviceError`. On SUCCESS the store navigates through Wix and `/api/auth/callback` to `returnTo`. `AUTH_PREVIEW`, the mock and `PREVIEW_NOTICE` go.
- **New primitive `Menu`** (`src/components/ui/Menu.astro`; styles in `global.css`): `.menu` wrapper (relative), `.menu-panel` (`--color-background` fill, `--border-width` `--color-border` border, `--radius-md`, `--shadow-card`, min-width 240px, phones `min(280px, calc(100vw - 32px))`, right-aligned under the trigger, 8px gap), `.menu-header` (name in `--text-body` semibold, email in muted small), `.menu-item` (full-width row, 44px tall, hover and focus-visible use the existing control hover/focus tokens). Shown on `/design-system` in a new row. No React twin until a React island needs it.
- **Proposed new token:** `--z-dropdown: 50` (no z-index tokens exist yet). Every other value maps to an existing token. The build lists any it finds missing.
- **New `AccountMenu.astro`** (`src/components/site/`) replaces the person `IconButton` in `Header.astro`. **New pages:** `src/pages/forgot-password.astro` (on `AuthLayout`, sign-in photo), `src/pages/account.astro` (ours, replacing the kit's). Account layout: `Layout` + `Header layout="page"` + a centered column (max 640px, page gutters from `site.css`), h1 in the condensed headline style, then the Profile and Password cards (`AuthCard`'s card style) and the Sign out button. Phones: one column, full-width buttons.
- **OAuth allow-list:** the reset redirect needs `http://localhost:4321` and the live origin on the OAuth app's allowed redirect domains. Step 5 reads the list (wix-manage `manage-oauth-apps.md`) and adds only what's missing, sending the existing entries with the new ones.
- **Request budget:** `/account` and the auth pages each make one Wix call on the server. The header makes one browser call per page load.

## Steps

- [x] 1. Branch `members-sign-in` from `auth-pages`. Re-run the kit's `check.mjs`. If the plugin's kit is still behind, read the repo's current `install/deploy.mjs` online and confirm its copy rules haven't changed (fill-only, no lock swap for a non-starter). If they have, stop and ask. (check: notes in Result)
- [x] 2. Install the Members Area app (`node <templates>/members/seed/seed-members.mjs` from the project root). Start `wix dev` on 4321 and run the signup probe with `kix-probe-<ts>@example.com` (one JSON POST to `/api/auth/signup`, plus `returnToUrl`). Record the state. A captcha state means stop and ask. (check: GetSiteContext lists Wix Members Area; the probe's status and body are saved in the plan's Result)
- [x] 3. `deploy.mjs members --stack astro`, then one `install.mjs`. Delete `src/components/members/`, `src/layouts/SiteLayout.astro` and `src/pages/login.astro`. Don't commit the kit's `pages/account.astro` (it's replaced in step 7). (check: `git diff package.json` adds only `@wix/members`; the lockfile's `astro` and `@wix/astro` are unchanged; `npm run check` passes)
- [x] 4. Wire `auth-client.ts` to the store, and `auth-form.ts` to the new states: the verify step markup in both cards, owner approval, `resetPassword`, `?reset=done`, `?errorCode=` from a no-JS failure, form `action`s and hidden inputs, the Google link, and the pending-names write. Add server redirects for signed-in members, `no-store`, and remove `noindex`. (check: interaction script cases 1–6 below)
- [x] 4b. reCAPTCHA on create account: `captcha.ts`, the lazy script loader, invisible first, then the visible checkbox, with a token reset after each answer. Then sign up the test member in headless Chrome (`kix-probe-<ts>@example.com`). (check: the signup answer is SUCCESS, EMAIL_VERIFICATION_REQUIRED or OWNER_APPROVAL_REQUIRED, not a captcha failure. If it fails, record that and move the signed-in cases to Test it yourself)
- [x] 5. `recovery.ts` + `/forgot-password`. Read and, if needed, update the OAuth allow-list. (check: case 7; the allow-list read shows both origins)
- [x] 6. `profile.ts` `updateMyProfile()`. Try it as the probe member. If it gets a 403, build the pre-approved `/api/account/profile` fallback instead. (check: the member's first and last name and nickname read back through the Wix MCP)
- [x] 7. `Menu` primitive + sheet row, `AccountMenu`, `/account` with its gate and `account-page.ts`. (check: cases 8–12; the sheet row screenshot)
- [x] 8. Compare loop at 1440px and 390px: `/sign-in` (including the verify step and the `?reset=done` alert), `/create-account`, `/forgot-password` (before and after sending), `/account`, and the header menu open on home. Fix and repeat. (check: screenshots in the report, with differences listed)
- [x] 9. `npm run check` and `npm run build`. Delete the probe member and confirm it's gone. Close out. (check: command output; a Members query by the probe email returns none)

## Files

- Create: `src/wix/**` (kit: `sdk.ts`, `config.ts`, `media.ts`, `money.ts`, `rich-content.ts`, `members/*`), `src/hooks/members/useMember.ts` (kit), `src/wix/members/recovery.ts`, `src/wix/members/profile.ts`, `src/components/ui/Menu.astro`, `src/components/site/AccountMenu.astro`, `src/scripts/account-menu.ts`, `src/scripts/account-page.ts`, `src/pages/forgot-password.astro`, `src/pages/account.astro`; maybe `src/pages/api/account/profile.ts` (fallback only).
- Change: `src/scripts/auth-client.ts`, `src/scripts/auth-form.ts`, `src/pages/sign-in.astro`, `src/pages/create-account.astro`, `src/components/auth/AuthLayout.astro` (drop noindex), `src/components/ui/GoogleButton.astro` (link), `src/components/site/Header.astro`, `src/styles/global.css` (Menu, `--z-dropdown`, verify step), `src/styles/site.css` (account page layout), `src/pages/design-system/*` (Menu row), `package.json` + `package-lock.json` (`@wix/members`), `prompts/README.md`.

## Acceptance criteria

- WHEN a shopper signs in with a correct email and password, THE SITE SHALL land them on `returnTo` (default `/`), signed in.
- WHEN the email or password is wrong, THE SITE SHALL show "Email or password is incorrect." and keep what they typed, except the password.
- WHEN signup or sign in needs email verification, THE SITE SHALL show the code step, and a correct code SHALL finish signing in.
- WHEN a shopper clicks Continue with Google, THE SITE SHALL go to `/api/auth/login?idp=google&returnToUrl=…`.
- WHEN a shopper sends the forgot password form, THE SITE SHALL show the same confirmation whether or not the account exists.
- WHEN a new member signs in for the first time after create account, THE SITE SHALL save the first and last name they entered.
- WHEN a signed-in member clicks the person icon, THE SITE SHALL open a menu with their name, email, Account and Sign out. Escape SHALL close it and return focus to the icon.
- WHEN a signed-out visitor opens `/account`, THE SITE SHALL redirect to `/sign-in?returnTo=/account`.
- WHEN a signed-in member opens `/sign-in`, `/create-account` or `/forgot-password`, THE SITE SHALL redirect them to `returnTo` or `/account`.
- WHEN a member clicks Sign out, THE SITE SHALL end the session and land on the home page with the person icon linking to `/sign-in`.

## Verification

Interaction script (Node 24, Chrome DevTools protocol, `wix dev` on 4321), output in the report:

1. Sign in with an unknown email → the form error appears and the password field is cleared.
2. Sign in with the probe member and a wrong password → "Email or password is incorrect."
3. Sign in with the probe member → the browser ends on `/`, and the header icon becomes a menu button.
4. Signed in, open `/sign-in` → redirected to `/account`.
5. Google button `href` is `/api/auth/login?idp=google&returnToUrl=%2F`.
6. Verify step: render it by forcing the state, check its fields and focus, and that "Use a different email" returns to the form. (The real code is tested by you.)
7. Forgot password with the probe email → 200 from Wix and the confirmation alert. An unknown email shows the same alert.
8. Menu: click opens; Escape closes and focus returns; outside click closes; Tab past the last item closes it.
9. `/account` signed in shows the probe member's email and member-since date. Saving new names shows "Saved.", and a reload shows them.
10. Pending names: sign up a second state with names in `sessionStorage`, then load any page → names saved, and the key is gone.
11. Sign out from the menu → lands on `/`, the icon links to `/sign-in`, and `/account` redirects.
12. `curl -sI http://localhost:4321/account` → `302`, `location: /sign-in?returnTo=%2Faccount`, `cache-control: private, no-store`.

Also: `npm run check`, `npm run build`, screenshots from step 8, GetSiteContext showing Members Area, a Members query for the probe email showing none after cleanup.

## Risks and open questions

- **reCAPTCHA** *(resolved after step 2: signup requires it; the widget is in scope)*. It loads a Google script on `/create-account`, which sends visitor data to Google, so the privacy policy (when written) should mention Google reCAPTCHA. Headless Chrome may not pass the check, which limits automated signed-in tests.
- **Update Member as a member** may be refused. The fallback route is pre-approved above.
- **Recovery email** docs say the Wix site must be published to host the reset page. The site shows "Published", but this is untested until step 5. If the reset page doesn't load, you test it after the next release.
- **Ambient browser calls outside React:** the kit documents ambient auth "in client islands". Our scripts are plain Astro scripts. Step 4 confirms `getCurrentMember` and `wixFetch` work from one. If they don't, the header menu becomes a small `client:only="react"` island on `useMember`.
- **A later `deploy.mjs` run** (for example, storefront) restores the deleted kit files (`login.astro`, `SiteLayout.astro`, `components/members/`). Delete them again after it runs; this goes to AGENTS.md Known gotchas at close-out.
- **Live signup before `/terms` and `/privacy` exist:** create account links to both. Release should wait for them, or you accept dead links for now.
- **Cost:** no Wix AI credits, no paid services. One app install (Members Area, free). The probe sends one signup and up to two reset emails to `example.com` addresses, which never deliver.

## Result

**Shipped (branch `members-sign-in`; released 2026-12-06 with `npm run release -- --version-type minor`, live checks passed: private auth pages, `/account` redirect, login route, forgot password, same-origin check, reCAPTCHA renders on the live domain):** Wix Members on the existing sign-in and create-account pages: email and password, Google (link to the built-in route), the email-code step, owner approval, reset-password and no-JS outcomes, and reCAPTCHA on create account. Also `/forgot-password` (Send Recovery Email), a header account menu (new `Menu` primitive), and a server-gated `/account` (edit names, email a reset link, sign out). Kit data layer deployed (`src/wix/**`, `@wix/members`); Members Area app installed; OAuth allow-list gained `/sign-in?reset=done` for three origins.

**Verification:** `npm run check` 0 errors; `npm run build` exit 0. Interaction scripts: signed-out sign-in states 18/18, reCAPTCHA gating 4/4, forgot password 4/4, signed-in 22/22, names after signup 5/5 (lands on `/account`) and 4/4 (lands on `/`). Screenshots at 1440px and 390px for every surface, with no horizontal scroll. Test member deleted (Members query: 1 member left, the owner's).

**Differences from the plan:**
- **reCAPTCHA is in scope.** The step 2 probe showed this site requires it for signup ("Always"). It's a visible checkbox shown with the form, plus `captcha.ts` (signup with a token) and `recaptcha.ts` (lazy loader, Wix's site keys).
- **Forgot password runs on the server** (form POST to its own page), not from the browser. It works without JS and is checked with a same-origin rule, because `checkOrigin` is off.
- **The name-save fallback wasn't needed.** Update Member works with the member's own session.
- **Pending names live in a cookie, not `sessionStorage`.** You found that a signup returning to `/account` rendered before the header saved them. `/account` now saves them on the server before rendering.
- **`/account` shows the login email as text** under an "Email" label, and drops the "Signed in as" line. A read-only field looked editable.
- **The test member** came from you ticking the checkbox once in a visible window. Sign-in needs no reCAPTCHA, so later runs signed in headlessly.

**Lessons:**
- `@wix/astro` 2.75 routes: no reset-password route (it arrives in 3.x, which needs Astro 7). Signup answers `missingCaptchaToken` when the site requires reCAPTCHA. A no-JS failure redirects to `failureUrl` with `loginState`, `errorCode` and `error`. Logout must be a native form POST.
- Signup reCAPTCHA set to "Always" ignores an invisible token. Wix's site keys are constants in `@wix/sdk` (`OAuthStrategy.js`).
- `Astro.redirect()` drops headers set on `Astro.response`. Per-visitor redirects need their own `Cache-Control`.
- Data a page needs on its first render after an auth redirect must be readable on the server (a cookie), not only in browser storage.
- Send Recovery Email answers `404 Identity not found` for unknown addresses. Treat it as sent, so the page can't be used to discover who has an account.
- Astro 5.18's CLI has no `astro dev stop`/`--background`: those commands start a server instead. Stop a stale dev server by its PID.
- A later `deploy.mjs` run restores the deleted kit UI files (`pages/login.astro`, `layouts/SiteLayout.astro`, `components/members/`).

**One-pass prompt:** "Wire plan 03's sign-in and create-account pages to Wix Members with the kit's members data layer on @wix/astro 2.75: Google link, email-code step, visible reCAPTCHA on signup with Wix's SDK site keys, server-side forgot password via Send Recovery Email (allow-list the return URL), names saved from a pending cookie before /account renders, a disclosure account menu in the header, and a server-gated /account; install Members Area; test with one human-ticked signup, then delete it; don't release."
