// Server half of the pending names (src/scripts/pending-profile.ts, plan 04): /account saves them
// before it renders, so a signup that returns straight to /account shows the names.
import type { AstroGlobal } from 'astro';
import { PENDING_PROFILE_COOKIE, parsePendingProfile, pendingAppliesTo } from '../scripts/pending-profile';
import { cleanNames, updateMyProfile } from '../wix/members/profile';
import type { CurrentMember } from '../wix/members/types';

/**
 * Save the names from create account to `member` when they're theirs and they have none yet.
 * Returns the member as it now is. Clears the cookie unless Wix failed (the header retries).
 */
export async function applyPendingProfile(astro: AstroGlobal, member: CurrentMember): Promise<CurrentMember> {
	const pending = parsePendingProfile(astro.cookies.get(PENDING_PROFILE_COOKIE)?.value);
	if (!pending) return member;
	const names = cleanNames(pending);
	if (!names || !pendingAppliesTo(pending, member)) {
		astro.cookies.delete(PENDING_PROFILE_COOKIE, { path: '/' });
		return member;
	}
	try {
		await updateMyProfile(member.id, names);
	} catch (e) {
		console.error('applyPendingProfile: updateMyProfile failed', e);
		return member;
	}
	astro.cookies.delete(PENDING_PROFILE_COOKIE, { path: '/' });
	return { ...member, ...names, nickname: `${names.firstName} ${names.lastName}`, displayName: `${names.firstName} ${names.lastName}` };
}
