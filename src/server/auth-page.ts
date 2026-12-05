// Server helpers for pages whose HTML depends on who is signed in (plan 04).
// One Wix call per request (the kit's fetchCurrentMember, ambient auth from the session cookie).
import type { AstroGlobal } from 'astro';
import { fetchCurrentMember } from '../wix/members/members';
import type { CurrentMember } from '../wix/members/types';
import { returnToFrom } from '../scripts/return-to';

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
