// POST /api/account/profile — save the signed-in member's own first and last name (plan 04).
// Used by the header script to apply the names typed on create account after the first sign-in.
// The member comes from the caller's session cookie (fetchCurrentMember), never from the body.
import type { APIRoute } from 'astro';
import { fetchCurrentMember } from '../../../wix/members/members';
import { cleanNames, updateMyProfile } from '../../../wix/members/profile';
import { isSameOriginRequest } from '../../../server/auth-page';

const json = (status: number, body: unknown) =>
	new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' } });

export const POST: APIRoute = async ({ request, url }) => {
	if (!isSameOriginRequest(request, url)) return json(403, { error: 'FORBIDDEN' });
	if (request.headers.get('content-type')?.split(';')[0]?.trim() !== 'application/json') return json(415, { error: 'UNSUPPORTED_MEDIA_TYPE' });
	const body = (await request.json().catch(() => null)) as Record<string, unknown> | null;
	const names = body ? cleanNames(body) : null;
	if (!names) return json(400, { error: 'INVALID_NAMES' });

	const member = await fetchCurrentMember();
	if (!member) return json(401, { error: 'NOT_SIGNED_IN' });

	try {
		await updateMyProfile(member.id, names);
	} catch (e) {
		console.error('updateMyProfile failed', e);
		const status = (e as { details?: { applicationError?: unknown }; response?: { status?: number } })?.response?.status;
		return json(status === 403 ? 403 : 502, { error: status === 403 ? 'NOT_PERMITTED' : 'UPDATE_FAILED' });
	}
	return json(200, names);
};
