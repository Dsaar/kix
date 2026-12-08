// Sign-in client: the one place the auth pages talk to Wix Members (AGENTS.md › Accounts).
//
// PREVIEW (plan 03): nothing is sent. signIn/signUp wait ~900 ms, then answer from the email:
//   wrong@kix.test → invalidCredentials (sign in) · taken@kix.test → emailAlreadyExists (sign up)
//   down@kix.test  → serviceError (both)         · anything else  → ok, redirectUrl null (preview)
// `.test` is a reserved TLD, so no real shopper can hit these.
//
// Wiring swaps the mocked bodies for JSON POSTs to @wix/astro's built-in routes and maps the
// answer with fromWixResponse(); the pages don't change:
//   fetch('/api/auth/login' | '/api/auth/signup', { method: 'POST',
//     headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
//     body: JSON.stringify({ email, password, returnToUrl }) })
//   Google: GET /api/auth/login?idp=google&returnToUrl=…

export type AuthErrorCode =
	| 'invalidCredentials'
	| 'emailAlreadyExists'
	| 'emailVerificationRequired'
	| 'ownerApprovalRequired'
	| 'captchaRequired'
	| 'serviceError'
	| 'networkError';

export type AuthResult =
	| { ok: true; /** null = preview: nothing was sent. */ redirectUrl: string | null }
	| { ok: false; code: AuthErrorCode };

export interface Credentials {
	email: string;
	password: string;
	/** Relative URL to land on after signing in. */
	returnToUrl?: string;
}

/** True while sign-in is mocked. */
export const AUTH_PREVIEW = true;

const MOCK_DELAY_MS = 900;

function mock(operation: 'login' | 'signup', email: string): Promise<AuthResult> {
	const address = email.trim().toLowerCase();
	return new Promise((resolve) => {
		setTimeout(() => {
			if (address === 'down@kix.test') resolve({ ok: false, code: 'serviceError' });
			else if (operation === 'login' && address === 'wrong@kix.test') resolve({ ok: false, code: 'invalidCredentials' });
			else if (operation === 'signup' && address === 'taken@kix.test') resolve({ ok: false, code: 'emailAlreadyExists' });
			else resolve({ ok: true, redirectUrl: null });
		}, MOCK_DELAY_MS);
	});
}

export function signIn(input: Credentials): Promise<AuthResult> {
	return mock('login', input.email);
}

/** Wix signup takes only email and password; names are saved afterwards with updateMember. */
export function signUp(input: Credentials): Promise<AuthResult> {
	return mock('signup', input.email);
}

/** Where "Continue with Google" goes. null while mocked. */
export function googleSignInUrl(_returnToUrl = '/'): string | null {
	return null;
}

/**
 * Maps @wix/astro's JSON answer (node_modules/@wix/astro/build/dependencies/astro-auth/
 * backend-runtime/session-*.mjs › loginStateResult / errorResult) to an AuthResult.
 * Unused until wiring; kept here so the contract is written down next to the mock.
 */
export function fromWixResponse(body: {
	loginState?: string;
	errorCode?: string;
	redirectUrl?: string;
	error?: string;
}): AuthResult {
	switch (body.loginState) {
		case 'SUCCESS':
			return { ok: true, redirectUrl: body.redirectUrl ?? '/' };
		case 'FAILURE':
			if (body.errorCode === 'invalidCredentials') return { ok: false, code: 'invalidCredentials' };
			if (body.errorCode === 'emailAlreadyExists') return { ok: false, code: 'emailAlreadyExists' };
			return { ok: false, code: 'serviceError' };
		case 'EMAIL_VERIFICATION_REQUIRED':
			return { ok: false, code: 'emailVerificationRequired' };
		case 'OWNER_APPROVAL_REQUIRED':
			return { ok: false, code: 'ownerApprovalRequired' };
		case 'USER_CAPTCHA_REQUIRED':
		case 'SILENT_CAPTCHA_REQUIRED':
			return { ok: false, code: 'captchaRequired' };
		default:
			return { ok: false, code: 'serviceError' };
	}
}
