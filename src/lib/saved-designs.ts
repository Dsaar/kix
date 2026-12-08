// Saved designs (plan 10): the SavedDesigns site collection, member-owned. Read, update and remove
// are SITE_MEMBER_AUTHOR and insert is SITE_MEMBER, so every call runs as the signed-in member (in
// the browser on the product page, on the server for /account) and Wix itself refuses other members'
// rows. Queries still filter on `_owner` = the member's id, as AGENTS.md records. Never elevated.
import { countItems, getItemById, insertItem, queryItems, removeItem } from '../wix/cms/items';
import { SAVED_DESIGNS, readSavedDesign, type DesignPart, type SavedDesign } from './design';

/** Designs one member may keep. */
export const MAX_DESIGNS = 50;

export interface NewDesign {
	productId: string;
	productSlug: string;
	productName: string;
	baseChoiceId: string;
	baseColorName: string;
	code: string;
	parts: DesignPart[];
}

export type SaveResult = { status: 'saved'; design: SavedDesign } | { status: 'duplicate' } | { status: 'full' };

/** The member's designs, newest first; one product's when `productId` is given. Malformed rows are skipped. */
export async function listMyDesigns(memberId: string, { productId, limit = MAX_DESIGNS }: { productId?: string; limit?: number } = {}): Promise<SavedDesign[]> {
	const page = await queryItems(SAVED_DESIGNS, {
		filters: [{ field: '_owner', op: 'eq', value: memberId }, ...(productId ? [{ field: 'productId', op: 'eq' as const, value: productId }] : [])],
		sort: [{ field: '_createdDate', direction: 'desc' }],
		limit,
	});
	return page.items.map((row) => readSavedDesign(row)).filter((d): d is SavedDesign => d !== null);
}

/** Save unless the same design is already saved for this shoe, or the member has MAX_DESIGNS. */
export async function saveMyDesign(memberId: string, design: NewDesign): Promise<SaveResult> {
	const mine = { field: '_owner', op: 'eq' as const, value: memberId };
	const [same, count] = await Promise.all([
		countItems(SAVED_DESIGNS, [mine, { field: 'productId', op: 'eq', value: design.productId }, { field: 'code', op: 'eq', value: design.code }]),
		countItems(SAVED_DESIGNS, [mine]),
	]);
	if (same > 0) return { status: 'duplicate' };
	if (count >= MAX_DESIGNS) return { status: 'full' };
	const row = await insertItem(SAVED_DESIGNS, { ...design });
	const saved = readSavedDesign(row);
	if (!saved) throw new Error('Saved design came back malformed');
	return { status: 'saved', design: saved };
}

/** One of the member's designs by id; null when missing, someone else's or malformed. */
export async function getMyDesign(memberId: string, id: string): Promise<SavedDesign | null> {
	const row = await getItemById(SAVED_DESIGNS, id).catch((error: unknown) => {
		// Not found (or not readable as this member) is a normal answer, not a failure.
		if (/not.?found|WDE0073|404|permission|403/i.test(error instanceof Error ? error.message : String(error))) return null;
		throw error;
	});
	if (!row || row._owner !== memberId) return null;
	return readSavedDesign(row);
}

/** Delete one of the member's designs; false when it isn't theirs. */
export async function deleteMyDesign(memberId: string, id: string): Promise<boolean> {
	const design = await getMyDesign(memberId, id);
	if (!design) return false;
	await removeItem(SAVED_DESIGNS, id);
	return true;
}
