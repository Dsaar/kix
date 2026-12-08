// Sign-in client: the one place the auth pages talk to Wix Members (AGENTS.md › Accounts).
//
// Sign in and the email code go through the kit's session store (src/wix/members/member-store.ts),
// which posts to @wix/astro's built-in /api/auth routes. Create account goes through
// registerMemberWithCaptcha() (src/wix/members/captcha.ts), because this site requires reCAPTCHA
// for signup and the kit's register() can't carry a token.
//
// A SUCCESS is not a session yet: the browser must follow `redirectUrl` (Wix's authorization step),
// which returns through /api/auth/callback to returnTo. The store navigates on its own for login and
// verify; signup navigates here.

import type { LoginResult } from '../wix/members/auth';
import { registerMemberWithCaptcha, type CaptchaToken } from '../wix/members/captcha';
import { login, verifyEmail } from '../wix/members/member-store';
import { codeFromWix, type AuthErrorCode, type AuthForm } from './auth-messages';

export type AuthResult =
	/** The page is navigating through Wix: keep the busy state. */
	| { status: 'redirecting' }
	/** Wix emailed a code: show the verify step. */
	| { status: 'verify' }
	/** The owner must approve the account. */
	| { status: 'approval' }
	/** Signup needs a (fresh) reCAPTCHA token: show the visible checkbox. */
	| { status: 'captcha' }
	| { status: 'error'; code: AuthErrorCode };

export interface Credentials {
	email: string;
	password: string;
	/** Local path to land on after signing in. */
	returnToUrl: string;
}

function fromLoginResult(form: AuthForm, result: LoginResult): AuthResult {
	switch (result.state) {
		case 'SUCCESS':
			return { status: 'redirecting' };
		case 'EMAIL_VERIFICATION_REQUIRED':
			return { status: 'verify' };
		case 'OWNER_APPROVAL_REQUIRED':
			return { status: 'approval' };
		default:
			return { status: 'error', code: codeFromWix(form, result.errorCode) };
	}
}

export async function signIn({ email, password, returnToUrl }: Credentials): Promise<AuthResult> {
	try {
		return fromLoginResult('sign-in', await login(email, password, { returnTo: returnToUrl }));
	} catch {
		return { status: 'error', code: 'networkError' };
	}
}

/** Wix's signup takes only email and password; names are saved after the first sign-in (profile.ts). */
export async function signUp({ email, password, returnToUrl }: Credentials, captcha: CaptchaToken | null): Promise<AuthResult> {
	try {
		const result = await registerMemberWithCaptcha(email, password, captcha, returnToUrl);
		if (result.captcha) return { status: 'captcha' };
		const mapped = fromLoginResult('create-account', result);
		if (mapped.status === 'error' && (mapped.code === 'captchaRequired' || mapped.code === 'captchaFailed')) return { status: 'captcha' };
		if (result.state === 'SUCCESS' && result.redirectUrl) window.location.assign(result.redirectUrl);
		return mapped;
	} catch {
		return { status: 'error', code: 'networkError' };
	}
}

/** Finish an EMAIL_VERIFICATION_REQUIRED flow. The pending state is the route's HttpOnly cookie. */
export async function verifyCode(form: AuthForm, code: string): Promise<AuthResult> {
	try {
		return fromLoginResult(form, await verifyEmail(code));
	} catch {
		return { status: 'error', code: 'networkError' };
	}
}
