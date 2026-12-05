// What each auth outcome says to the shopper (plan 04). One table for both paths:
//   - auth-form.ts, after a JavaScript submission;
//   - the page frontmatter, after a no-JS submission that @wix/astro redirected back to
//     `failureUrl` with ?loginState=&errorCode=&error= (session-*.mjs › failureRedirect).
// Outcome names follow the docs' table: https://dev.wix.com/docs/go-headless/authentication/members/custom-login-page/add-custom-login-with-the-astro-integration

export type AuthForm = 'sign-in' | 'create-account';

export type AuthErrorCode =
	| 'invalidCredentials'
	| 'invalidSignup'
	| 'emailAlreadyExists'
	| 'resetPassword'
	| 'captchaRequired'
	| 'captchaFailed'
	| 'captchaUnavailable'
	| 'jsRequired'
	| 'verificationFailed'
	| 'verificationExpired'
	| 'alreadySignedIn'
	| 'serviceError'
	| 'networkError';

export interface AuthMessage {
	variant: 'error' | 'info';
	text: string;
	link?: { href: string; label: string };
}

const SERVICE = "We couldn't reach Kix. Check your connection and try again.";

export function errorMessage(code: AuthErrorCode, form: AuthForm): AuthMessage {
	switch (code) {
		case 'invalidCredentials':
			return { variant: 'error', text: 'Email or password is incorrect.' };
		case 'invalidSignup':
			return { variant: 'error', text: "We couldn't create an account with those details. Check your email and password, then try again." };
		case 'emailAlreadyExists':
			return { variant: 'error', text: 'An account with this email already exists.', link: { href: '/sign-in', label: 'Sign in instead.' } };
		case 'resetPassword':
			return { variant: 'error', text: 'Reset your password to sign in.', link: { href: '/forgot-password', label: 'Reset password.' } };
		case 'captchaRequired':
			return { variant: 'error', text: 'Complete the security check, then select Create account.' };
		case 'captchaFailed':
			return { variant: 'error', text: "The security check didn't go through. Try again." };
		case 'captchaUnavailable':
			return { variant: 'error', text: "We couldn't load the security check. Check your connection and try again." };
		case 'jsRequired':
			return { variant: 'error', text: 'Creating an account needs a security check that runs with JavaScript. Turn on JavaScript and try again.' };
		case 'verificationFailed':
			return { variant: 'error', text: "That code didn't work. Check it and try again." };
		case 'verificationExpired':
			return { variant: 'error', text: 'Your code expired. Start again.' };
		case 'alreadySignedIn':
			return { variant: 'error', text: "You're already signed in.", link: { href: '/account', label: 'Go to your account.' } };
		case 'serviceError':
		case 'networkError':
			// After a signup error the account may exist already (docs: don't repeat signup).
			return form === 'create-account'
				? { variant: 'error', text: `${SERVICE} If you already created your account, sign in instead.`, link: { href: '/sign-in', label: 'Sign in.' } }
				: { variant: 'error', text: SERVICE };
	}
}

export const APPROVAL_MESSAGE: AuthMessage = {
	variant: 'info',
	text: "Your account is waiting for approval. You can sign in once it's approved.",
};

export const RESET_DONE_MESSAGE: AuthMessage = {
	variant: 'info',
	text: 'Password updated. Sign in with your new password.',
};

/** A route's FAILURE errorCode or request-level error → our code. */
export function codeFromWix(form: AuthForm, errorCode: string | undefined): AuthErrorCode {
	switch (errorCode) {
		case 'invalidCredentials':
			return 'invalidCredentials';
		case 'invalidEmail':
		case 'invalidPassword':
		case 'unknown':
			return form === 'sign-in' ? 'invalidCredentials' : 'invalidSignup';
		case 'emailAlreadyExists':
			return 'emailAlreadyExists';
		case 'resetPassword':
			return 'resetPassword';
		case 'missingCaptchaToken':
		case 'captchaRequired':
			return 'captchaRequired';
		case 'invalidCaptchaToken':
			return 'captchaFailed';
		case 'VERIFICATION_FAILED':
			return 'verificationFailed';
		case 'VERIFICATION_STATE_EXPIRED':
			return 'verificationExpired';
		case 'ALREADY_LOGGED_IN':
			return 'alreadySignedIn';
		default:
			return 'serviceError';
	}
}

export type QueryOutcome = { kind: 'verify' } | { kind: 'message'; message: AuthMessage };

/** The outcome a no-JS failure redirect put in the URL, or null. */
export function outcomeFromQuery(form: AuthForm, params: URLSearchParams): QueryOutcome | null {
	const loginState = params.get('loginState');
	const errorCode = params.get('errorCode') ?? undefined;
	const error = params.get('error') ?? undefined;
	if (!loginState && !error) return null;
	if (loginState === 'EMAIL_VERIFICATION_REQUIRED') return { kind: 'verify' };
	if (loginState === 'OWNER_APPROVAL_REQUIRED') return { kind: 'message', message: APPROVAL_MESSAGE };
	// Without JavaScript, the signup page can't run reCAPTCHA (plan 04).
	if (form === 'create-account' && (loginState?.endsWith('CAPTCHA_REQUIRED') || errorCode === 'missingCaptchaToken'))
		return { kind: 'message', message: errorMessage('jsRequired', form) };
	return { kind: 'message', message: errorMessage(codeFromWix(form, errorCode ?? error), form) };
}
