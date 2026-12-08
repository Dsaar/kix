// Server-only: /account's "Saved designs" (plan 10). Reads and deletes run as the signed-in member
// (@wix/astro's ambient member auth); SavedDesigns' SITE_MEMBER_AUTHOR permissions keep them to the
// member's own rows, and deleteMyDesign checks `_owner` first. Never elevated. One sub-request to
// read, two to delete (read, then remove). Failures are logged without shopper data.
import type { SavedDesign } from '../lib/design';
import { deleteMyDesign, listMyDesigns } from '../lib/saved-designs';

/** The member's designs, newest first; `failed` when the read failed (the page says so). */
export async function loadMyDesigns(memberId: string): Promise<{ designs: SavedDesign[]; failed: boolean }> {
	try {
		return { designs: await listMyDesigns(memberId), failed: false };
	} catch (error) {
		console.error('[account] saved designs read failed:', error instanceof Error ? error.message : String(error));
		return { designs: [], failed: true };
	}
}

/** Delete one of the member's designs. 'gone' when it isn't theirs or doesn't exist. */
export async function deleteDesignForMember(memberId: string, id: string): Promise<'deleted' | 'gone' | 'failed'> {
	if (!/^[\w-]{1,64}$/.test(id)) return 'gone';
	try {
		return (await deleteMyDesign(memberId, id)) ? 'deleted' : 'gone';
	} catch (error) {
		console.error('[account] saved design delete failed:', error instanceof Error ? error.message : String(error));
		return 'failed';
	}
}
