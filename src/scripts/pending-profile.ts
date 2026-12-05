// Names typed on create account, kept until the new member's first signed-in page (plan 04).
// @wix/astro 2.75's signup route takes only email and password, so the header script saves these
// to the member afterwards (account-menu.ts → /api/account/profile → profile.ts). sessionStorage:
// this tab only, gone when it closes; sent only to our own /api/account/profile.

const KEY = 'kix:pending-profile';

export interface PendingProfile {
	/** The address the account was created with: names apply only to that member. */
	email: string;
	firstName: string;
	lastName: string;
}

export function savePendingProfile(profile: PendingProfile): void {
	try {
		sessionStorage.setItem(KEY, JSON.stringify(profile));
	} catch {
		/* storage off: the member can add their name on /account */
	}
}

export function readPendingProfile(): PendingProfile | null {
	try {
		const raw = sessionStorage.getItem(KEY);
		if (!raw) return null;
		const value = JSON.parse(raw) as Partial<PendingProfile>;
		if (typeof value.email !== 'string' || typeof value.firstName !== 'string' || typeof value.lastName !== 'string') return null;
		return { email: value.email, firstName: value.firstName, lastName: value.lastName };
	} catch {
		return null;
	}
}

export function clearPendingProfile(): void {
	try {
		sessionStorage.removeItem(KEY);
	} catch {
		/* nothing to clear */
	}
}
