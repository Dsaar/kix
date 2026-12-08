// Names typed on create account, kept until the new member's first signed-in request (plan 04).
// @wix/astro 2.75's signup route takes only email and password, so the names are saved to the member
// afterwards, by whichever runs first:
//   - /account's frontmatter (server), before it renders, so a signup that returns to /account
//     shows the names at once (src/server/pending-profile.ts);
//   - the header script on any other page (account-menu.ts → POST /api/account/profile).
// A first-party cookie, so the server can read it: 30 minutes, this site only, cleared once saved.
// Parsing has no DOM access, so server code imports it too.

export const PENDING_PROFILE_COOKIE = 'kix_pending_profile';
const MAX_AGE_SECONDS = 30 * 60;

export interface PendingProfile {
	/** The address the account was created with: names apply only to that member. */
	email: string;
	firstName: string;
	lastName: string;
}

/** A cookie value (already URI-decoded) → the profile, or null when it isn't one. */
export function parsePendingProfile(raw: string | undefined | null): PendingProfile | null {
	if (!raw) return null;
	try {
		const value = JSON.parse(raw) as Partial<PendingProfile>;
		if (typeof value.email !== 'string' || typeof value.firstName !== 'string' || typeof value.lastName !== 'string') return null;
		return { email: value.email, firstName: value.firstName, lastName: value.lastName };
	} catch {
		return null;
	}
}

/** True when the pending names belong to this member and the member has no names yet. */
export function pendingAppliesTo(pending: PendingProfile, member: { loginEmail: string; firstName: string; lastName: string }): boolean {
	return pending.email.toLowerCase() === member.loginEmail.toLowerCase() && !member.firstName && !member.lastName;
}

// ---- browser ----------------------------------------------------------------------------------

function write(value: string, maxAge: number) {
	const secure = location.protocol === 'https:' ? '; Secure' : '';
	document.cookie = `${PENDING_PROFILE_COOKIE}=${encodeURIComponent(value)}; Path=/; Max-Age=${maxAge}; SameSite=Lax${secure}`;
}

export function savePendingProfile(profile: PendingProfile): void {
	write(JSON.stringify(profile), MAX_AGE_SECONDS);
}

export function readPendingProfile(): PendingProfile | null {
	const row = document.cookie.split('; ').find((part) => part.startsWith(`${PENDING_PROFILE_COOKIE}=`));
	if (!row) return null;
	try {
		return parsePendingProfile(decodeURIComponent(row.slice(PENDING_PROFILE_COOKIE.length + 1)));
	} catch {
		return null;
	}
}

export function clearPendingProfile(): void {
	write('', 0);
}
