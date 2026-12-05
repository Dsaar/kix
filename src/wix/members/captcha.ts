// Kix addition to the kit's members layer (plan 04): signup with a reCAPTCHA token.
//
// The kit's registerMember() posts only email, password and returnToUrl, so it can't pass a token.
// @wix/astro's /api/auth/signup accepts `invisibleRecaptchaToken` or `recaptchaToken` as top-level
// fields (node_modules/@wix/astro/.../credentialsRoutes-*.mjs). This posts the same JSON as the kit,
// plus the token, and reads the answer with the kit's own fromAuthRoute().
// docs: https://dev.wix.com/docs/go-headless/authentication/members/custom-login-page/add-custom-login-with-the-astro-integration
//       (sections "Submit forms with JavaScript" and "Add reCAPTCHA protection")
import { fromAuthRoute, type LoginResult, type RawAuth } from './auth-core';

/**
 * Wix's reCAPTCHA Enterprise site keys: a headless site uses Wix's keys, not its own (docs: "Add
 * reCAPTCHA to a Custom Login Page (JS SDK)"). The SDK exposes them as OAuthStrategy properties;
 * ambient auth has no strategy instance, so they're copied from the installed @wix/sdk
 * (build/auth/oauth2/OAuthStrategy.js: captchaInvisibleSiteKey, captchaVisibleSiteKey).
 * Recheck them when @wix/sdk is upgraded.
 */
export const WIX_CAPTCHA_SITE_KEYS = {
	invisible: '6LdoPaUfAAAAAJphvHoUoOob7mx0KDlXyXlgrx5v',
	visible: '6Ld0J8IcAAAAANyrnxzrRlX1xrrdXsOmsepUYosy',
} as const;

/**
 * Which challenge this site's signup asks for. Set in the dashboard: Settings › Site Member
 * Settings › Signup & Login Security › "Add reCAPTCHA to signup": Always = 'visible' (the
 * checkbox), For suspected bots = 'invisible'. Plan 04's probe found Always: an invisible token was
 * answered with missingCaptchaToken. Change this if the setting changes. Either way, a visible
 * checkbox appears whenever Wix asks for one.
 */
export const SIGNUP_CAPTCHA_MODE: 'visible' | 'invisible' = 'visible';

export type CaptchaToken = { mode: 'invisible' | 'visible'; token: string };

export interface SignupResult extends LoginResult {
	/** Wix asked for a challenge the token didn't satisfy: `user` means show the visible checkbox. */
	captcha?: 'silent' | 'user';
}

/** Register a member through the built-in route with a reCAPTCHA token. Doesn't navigate. */
export async function registerMemberWithCaptcha(
	email: string,
	password: string,
	captcha: CaptchaToken | null,
	returnToUrl: string,
): Promise<SignupResult> {
	const body: Record<string, string> = { email, password, returnToUrl };
	if (captcha) body[captcha.mode === 'visible' ? 'recaptchaToken' : 'invisibleRecaptchaToken'] = captcha.token;
	const res = await fetch('/api/auth/signup', {
		method: 'POST',
		headers: { Accept: 'application/json', 'Content-Type': 'application/json' },
		body: JSON.stringify(body),
		credentials: 'same-origin',
	});
	const json = (await res.json().catch(() => null)) as RawAuth | null;
	const state = json?.loginState as string | undefined;
	const result: SignupResult = fromAuthRoute(res.status, json);
	if (state === 'USER_CAPTCHA_REQUIRED') result.captcha = 'user';
	else if (state === 'SILENT_CAPTCHA_REQUIRED') result.captcha = 'silent';
	return result;
}
