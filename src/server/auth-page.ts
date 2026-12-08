// Server helpers for pages whose HTML depends on who is signed in (plan 04).
// One Wix call per request (the kit's fetchCurrentMember, ambient auth from the session cookie).
import type { AstroGlobal } from 'astro';
import { fetchCurrentMember } from '../wix/members/members';
import type { CurrentMember } from '../wix/members/types';
import { returnToFrom } from '../scripts/return-to';

/**
 * The origin shoppers see. Behind Wix hosting, the request URL can be internal; Wix passes the public
 * URL in x-wix-forwarded-url. Same rule as @wix/astro's own routes (astro-auth session-*.mjs › getPublicOrigin).
 */
export function publicOriginOf(request: Request, url: URL): string {
	const forwarded = request.headers.get('x-wix-forwarded-url');
	if (forwarded && URL.canParse(forwarded)) {
		const parsed = new URL(forwarded);
		if (parsed.protocol === 'https:' || parsed.protocol === 'http:') return parsed.origin;
	}
	return url.origin;
}

export function publicOrigin(astro: AstroGlobal): string {
	return publicOriginOf(astro.request, astro.url);
}

/**
 * Our own POSTs (forgot password, account, /api/account/*) come from our pages only. astro.config.mjs
 * turns Astro's checkOrigin off, so check here, with the same rule as @wix/astro's validateOrigin.
 */
export function isSameOriginRequest(request: Request, url: URL): boolean {
	const origin = request.headers.get('origin');
	if (origin !== null && origin !== publicOriginOf(request, url)) return false;
	return request.headers.get('sec-fetch-site') !== 'cross-site';
}

export function isSameOriginPost(astro: AstroGlobal): boolean {
	return astro.request.method === 'POST' && isSameOriginRequest(astro.request, astro.url);
}

const NO_STORE = 'private, no-store';

/** AGENTS.md › Rules: HTML that differs per visitor is never cached by a shared cache. */
export function noStore(astro: AstroGlobal): void {
	astro.response.headers.set('Cache-Control', NO_STORE);
}

/** A redirect that depends on who is asking. Astro.redirect() drops Astro.response's headers. */
export function redirectNoStore(location: string, status: 302 | 303 = 302): Response {
	return new Response(null, { status, headers: { Location: location, 'Cache-Control': NO_STORE } });
}

/**
 * Sign-in, create-account and forgot-password: a signed-in member goes to ?returnTo= or /account,
 * because @wix/astro's credential routes reject a member session (ALREADY_LOGGED_IN).
 */
export async function redirectSignedIn(astro: AstroGlobal): Promise<Response | null> {
	noStore(astro);
	const member = await fetchCurrentMember();
	return member ? redirectNoStore(returnToFrom(astro.url, '/account')) : null;
}

/** /account: the member, or a redirect to sign in that comes back here. */
export async function requireMember(astro: AstroGlobal): Promise<CurrentMember | Response> {
	noStore(astro);
	const member = await fetchCurrentMember();
	if (member) return member;
	const here = astro.url.pathname + astro.url.search;
	return redirectNoStore(`/sign-in?returnTo=${encodeURIComponent(here)}`);
}
