// Header account control (AccountMenu.astro, plan 04).
// Subscribes to the kit's session store (the first subscriber triggers one current-member read).
// Visitor: the person icon stays a link to /sign-in. Member: the icon becomes the menu trigger, and
// the menu shows their name and email. Also saves names typed on create account (pending-profile.ts)
// once that new member is signed in.

import { getMemberState, refreshMember, subscribeMember, type MemberState } from '../wix/members/member-store';
import { clearPendingProfile, pendingAppliesTo, readPendingProfile } from './pending-profile';
import { track } from './analytics';
import { initMenus } from './menu';

let savingNames = false;

// PostHog identity. This is the one place that learns who the member is on every page (login and
// logout are full-page redirects through Wix), so identify/reset live here rather than at call sites.
// The flag remembers who this browser identified so reset runs only on a real member -> visitor
// transition (logout), never on an anonymous page load.
const IDENTIFIED_KEY = 'ph_identified_member_id';

function syncPostHogIdentity({ member, loggedIn, loading }: MemberState) {
	if (loading) return;
	const posthog = (window as any).posthog;
	if (!posthog) return;
	try {
		const previous = localStorage.getItem(IDENTIFIED_KEY);
		if (loggedIn && member?.id) {
			if (previous === member.id) return;
			// Switching straight from one account to another: start clean first.
			if (previous) posthog.reset();
			// Member id only: analytics never sends personal data (no email, no name).
			posthog.identify(member.id);
			localStorage.setItem(IDENTIFIED_KEY, member.id);
		} else if (!loggedIn && previous) {
			posthog.reset();
			localStorage.removeItem(IDENTIFIED_KEY);
		}
	} catch {
		/* analytics must never break the menu */
	}
}

/** Names from create account → the new member (once, and only for the account they belong to). */
async function applyPendingProfile({ member }: MemberState) {
	const pending = readPendingProfile();
	if (!pending || !member || savingNames) return;
	if (!pendingAppliesTo(pending, member)) {
		clearPendingProfile();
		return;
	}
	savingNames = true;
	try {
		const res = await fetch('/api/account/profile', {
			method: 'POST',
			headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
			body: JSON.stringify({ firstName: pending.firstName, lastName: pending.lastName }),
			credentials: 'same-origin',
		});
		// 4xx won't get better on a retry; keep the names only after a 5xx or a network error.
		if (res.ok || res.status < 500) clearPendingProfile();
		if (res.ok) await refreshMember();
	} catch {
		/* offline: try again on the next page */
	} finally {
		savingNames = false;
	}
}

function wire(root: HTMLElement) {
	const link = root.querySelector<HTMLElement>('[data-account-link]');
	const trigger = root.querySelector<HTMLButtonElement>('[data-menu-trigger]');
	const panel = root.querySelector<HTMLElement>('[data-menu-panel]');
	const name = root.querySelector<HTMLElement>('[data-member-name]');
	const email = root.querySelector<HTMLElement>('[data-member-email]');
	if (!link || !trigger || !panel || !name || !email) return;
	initMenus(root.parentElement ?? document);
	root.querySelector('form[action^="/api/auth/logout"]')?.addEventListener('submit', () => track('user_signed_out', { source: 'header_menu' }));

	const render = (state: MemberState) => {
		// While the first read is in flight, keep the link: it already looks like the trigger.
		if (state.loading) return;
		syncPostHogIdentity(state);
		const member = state.loggedIn;
		const hadFocus = document.activeElement === link || document.activeElement === trigger;
		link.hidden = member;
		trigger.hidden = !member;
		if (!member) {
			panel.hidden = true;
			trigger.setAttribute('aria-expanded', 'false');
		} else {
			name.textContent = state.member?.displayName || 'Your account';
			email.textContent = state.member?.loginEmail ?? '';
			email.hidden = !email.textContent;
			void applyPendingProfile(state);
		}
		if (hadFocus) (member ? trigger : link).focus();
	};

	subscribeMember(render);
	render(getMemberState());
}

export function initAccountMenu() {
	for (const root of document.querySelectorAll<HTMLElement>('[data-account-menu]')) wire(root);
}
