// Kix addition to the kit's members layer (plan 04): the member's own name.
//
// Update Member sets the contact's first and last name and the profile nickname (the kit's
// displayName reads nickname first, so the header shows the real name).
// docs: https://dev.wix.com/docs/api-reference/crm/members-contacts/members/member-management/members/update-member?apiView=SDK
//   members.updateMember(_id, member)  — permission MEMBERS.MEMBER_UPDATE
// Called only from server code that has already read the caller's own member from their session
// (src/pages/api/account/profile.ts, src/pages/account.astro), never with an id from the browser.
import { membersApi } from './client';

export const NAME_MAX = 50;

export interface ProfileNames {
	firstName: string;
	lastName: string;
}

/** Trimmed names, or null when either is empty, too long or not a string. */
export function cleanNames(input: { firstName?: unknown; lastName?: unknown }): ProfileNames | null {
	const firstName = typeof input.firstName === 'string' ? input.firstName.trim() : '';
	const lastName = typeof input.lastName === 'string' ? input.lastName.trim() : '';
	if (!firstName || !lastName || firstName.length > NAME_MAX || lastName.length > NAME_MAX) return null;
	return { firstName, lastName };
}

/** Save the signed-in member's names, as that member. */
export async function updateMyProfile(memberId: string, { firstName, lastName }: ProfileNames): Promise<void> {
	await membersApi.updateMember(memberId, {
		contact: { firstName, lastName },
		profile: { nickname: `${firstName} ${lastName}` },
	});
}
