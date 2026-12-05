// Same-site return paths for the auth pages (plan 04). Used on the server (page frontmatter) and
// in the browser. @wix/astro's routes accept only local paths (isSafeReturnUrl); anything else
// falls back, so an open redirect can't be built from a ?returnTo= link.

/** A local path ("/account?tab=1"), or `fallback` for anything else (absolute, protocol-relative, empty). */
export function safeReturnTo(value: string | null | undefined, fallback = '/'): string {
	if (!value || !value.startsWith('/') || value.startsWith('//') || value.startsWith('/\\')) return fallback;
	return value;
}

/** The ?returnTo= of a URL, made safe. */
export function returnToFrom(url: URL, fallback = '/'): string {
	return safeReturnTo(url.searchParams.get('returnTo'), fallback);
}

/** Continue with Google through @wix/astro's built-in login route. */
export function googleSignInUrl(returnTo: string): string {
	return `/api/auth/login?idp=google&returnToUrl=${encodeURIComponent(safeReturnTo(returnTo))}`;
}

/** The page's own path with only ?returnTo= kept: the no-JS failureUrl, and "start again" links. */
export function cleanAuthUrl(url: URL): string {
	const returnTo = url.searchParams.get('returnTo');
	return returnTo ? `${url.pathname}?returnTo=${encodeURIComponent(safeReturnTo(returnTo))}` : url.pathname;
}
