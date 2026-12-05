// Server helpers for pages whose HTML depends on who is signed in (plan 04).
// One Wix call per request (the kit's fetchCurrentMember, ambient auth from the session cookie).
import type { AstroGlobal } from 'astro';
import { fetchCurrentMember } from '../wix/members/members';
import type { CurrentMember } from '../wix/members/types';
import { returnToFrom } from '../scripts/return-to';

/**
 * The origin shoppers see. Behind Wix hosting, Astro.url can be internal; Wix passes the public URL
 * in x-wix-forwarded-url. Same rule as @wix/astro's own routes (astro-auth session-*.mjs › getPublicOrigin).
 */
export function publicOrigin(astro: AstroGlobal): string {
	const forwarded = astro.request.headers.get('x-wix-forwarded-url');
	if (forwarded && URL.canParse(forwarded)) {
		const url = new URL(forwarded);
		if (url.protocol === 'https:' || url.protocol === 'http:') return url.origin;
	}
	return astro.url.origin;
}

/**
 * Our own form POSTs (forgot password, account) come from our pages only. astro.config.mjs turns
 * Astro's checkOrigin off, so check here, with the same rule as @wix/astro's validateOrigin.
 */
export function isSameOriginPost(astro: AstroGlobal): boolean {
	if (astro.request.method !== 'POST') return false;
	const origin = astro.request.headers.get('origin');
	if (origin !== null && origin !== publicOrigin(astro)) return false;
	return astro.request.headers.get('sec-fetch-site') !== 'cross-site';
}

/** AGENTS.md › Rules: HTML that differs per visitor is never cached by a shared cache. */
export function noStore(astro: AstroGlobal): void {
	astro.response.headers.set('Cache-Control', 'private, no-store');
}

/**
 * Sign-in, create-account and forgot-password: a signed-in member goes to ?returnTo= or /account,
 * because @wix/astro's credential routes reject a member session (ALREADY_LOGGED_IN).
 */
export async function redirectSignedIn(astro: AstroGlobal): Promise<Response | null> {
	noStore(astro);
	const member = await fetchCurrentMember();
	return member ? astro.redirect(returnToFrom(astro.url, '/account'), 302) : null;
}

/** /account: the member, or a redirect to sign in that comes back here. */
export async function requireMember(astro: AstroGlobal): Promise<CurrentMember | Response> {
	noStore(astro);
	const member = await fetchCurrentMember();
	if (member) return member;
	const here = astro.url.pathname + astro.url.search;
	return astro.redirect(`/sign-in?returnTo=${encodeURIComponent(here)}`, 302);
}
