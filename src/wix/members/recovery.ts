// Kix addition to the kit's members layer (plan 04): password recovery.
//
// @wix/astro 2.75 has no reset-password route (it arrives in @wix/astro 3), so forgot password calls
// Send Recovery Email directly. It needs no permission, so it runs as the visitor through the kit's
// wixFetch seam (ambient auth on managed Astro).
// docs: https://dev.wix.com/docs/api-reference/business-management/headless/recovery/send-recovery-email
//   POST https://www.wixapis.com/_api/iam/recovery/v1/send-email
//   { email, redirect: { url, clientId } } → {}
// Wix emails a link to its hosted reset page (valid 3 hours, single use), which returns the member
// to `redirect.url`. That URL must be in the OAuth app's allowed authorization redirect URIs.
import { WIX_MEMBERS_CLIENT_ID } from '../config';
import { wixFetch } from '../sdk';

export class RecoveryError extends Error {
	constructor(
		readonly status: number,
		detail: string,
	) {
		super(`Send Recovery Email failed (${status}): ${detail}`);
	}
}

/** Ask Wix to email `email` a password reset link that returns to `redirectUrl` (absolute). */
export async function sendPasswordResetEmail(email: string, redirectUrl: string): Promise<void> {
	const redirect: Record<string, string> = { url: redirectUrl };
	// The public OAuth client id (deploy.mjs writes it; not a secret).
	if (WIX_MEMBERS_CLIENT_ID) redirect.clientId = WIX_MEMBERS_CLIENT_ID;
	const res = await wixFetch('/_api/iam/recovery/v1/send-email', {
		method: 'POST',
		headers: { 'Content-Type': 'application/json' },
		body: JSON.stringify({ email, redirect }),
	});
	if (!res.ok) throw new RecoveryError(res.status, (await res.text().catch(() => '')).slice(0, 300));
}
