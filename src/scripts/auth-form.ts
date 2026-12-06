// Sign-in and create-account forms: validation, busy state, results (plans 03 and 04).
// Markup comes from FormField / Checkbox / Alert / Button / GoogleButton / VerifyStep; this script
// only toggles attributes and text on it. Talks to Wix only through auth-client.ts.

import { signIn, signUp, verifyCode, type AuthResult } from './auth-client';
import { APPROVAL_MESSAGE, errorMessage, type AuthForm, type AuthMessage } from './auth-messages';
import { log, track } from './analytics';
import { savePendingProfile } from './pending-profile';
import { InvisibleCaptcha, VisibleCaptcha, loadRecaptcha } from './recaptcha';
import { safeReturnTo } from './return-to';
import { SIGNUP_CAPTCHA_MODE, type CaptchaToken } from '../wix/members/captcha';

type Control = HTMLInputElement;
/** Returns an error message, or '' when valid. */
type Rule = (control: Control, form: HTMLFormElement) => string;

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const PASSWORD_MIN = 8;
const PASSWORD_MAX = 100;
const NAME_MAX = 50;

const value = (form: HTMLFormElement, name: string) =>
	(form.elements.namedItem(name) as HTMLInputElement | null)?.value ?? '';

const email: Rule = ({ value: v }) => {
	const address = v.trim();
	if (!address) return 'Enter your email.';
	return EMAIL.test(address) ? '' : 'Enter a valid email, like name@example.com.';
};

const name =
	(missing: string): Rule =>
	({ value: v }) => {
		const text = v.trim();
		if (!text) return missing;
		return text.length > NAME_MAX ? `Use ${NAME_MAX} characters or fewer.` : '';
	};

const RULES: Record<AuthForm | 'verify', Record<string, Rule>> = {
	'sign-in': {
		email,
		// Never check a returning member's password length: older accounts may predate our rules.
		password: ({ value: v }) => (v ? '' : 'Enter your password.'),
	},
	'create-account': {
		firstName: name('Enter your first name.'),
		lastName: name('Enter your last name.'),
		email,
		password: ({ value: v }) => {
			if (v.length < PASSWORD_MIN) return `Use at least ${PASSWORD_MIN} characters.`;
			return v.length > PASSWORD_MAX ? `Use ${PASSWORD_MAX} characters or fewer.` : '';
		},
		confirmPassword: ({ value: v }, form) => {
			if (!v) return 'Enter your password again.';
			return v === value(form, 'password') ? '' : "Passwords don't match.";
		},
		terms: ({ checked }) => (checked ? '' : 'Agree to the Terms of Service and Privacy Policy to continue.'),
	},
	verify: {
		verificationCode: ({ value: v }) => (v.trim() ? '' : 'Enter the code from your email.'),
	},
};

/** Forms that post natively to their own page (the server does the Wix call): rules per form. */
const POST_RULES: Record<string, Record<string, Rule>> = {
	'forgot-password': { email },
	profile: {
		firstName: name('Enter your first name.'),
		lastName: name('Enter your last name.'),
	},
};

/** Only same-site paths, as @wix/astro's isSafeReturnUrl requires. */
function returnToUrl(): string {
	return safeReturnTo(new URLSearchParams(location.search).get('returnTo'));
}

function setFieldError(control: Control, message: string) {
	const line = control.closest('[data-form-field]')?.querySelector<HTMLElement>('[data-error]');
	const text = line?.querySelector<HTMLElement>('[data-error-text]');
	if (!line || !text) return;
	// Empty text while valid: aria-describedby still reads hidden elements.
	text.textContent = message;
	line.hidden = !message;
	if (message) control.setAttribute('aria-invalid', 'true');
	else control.removeAttribute('aria-invalid');
}

function hideAlert(alert: HTMLElement | null) {
	if (!alert) return;
	alert.hidden = true;
	const text = alert.querySelector('[data-alert-text]');
	if (text) text.textContent = '';
}

function showAlert(alert: HTMLElement | null, message: string, link?: { href: string; label: string }) {
	const text = alert?.querySelector('[data-alert-text]');
	if (!alert || !text) return;
	text.textContent = message;
	if (link) {
		const a = document.createElement('a');
		a.href = link.href;
		a.textContent = link.label;
		text.append(' ', a);
	}
	alert.hidden = false;
}

function setBusy(form: HTMLFormElement, submit: HTMLButtonElement | null, busy: boolean) {
	form.toggleAttribute('data-busy', busy);
	for (const control of form.querySelectorAll<Control>('input')) control.readOnly = busy;
	if (!submit) return;
	const label = submit.querySelector<HTMLElement>('[data-btn-label]');
	submit.toggleAttribute('data-loading', busy);
	if (busy) submit.setAttribute('aria-busy', 'true');
	else submit.removeAttribute('aria-busy');
	if (!label) return;
	if (busy) {
		submit.dataset.idleLabel = label.textContent ?? '';
		label.textContent = submit.dataset.loadingLabel ?? label.textContent;
	} else if (submit.dataset.idleLabel !== undefined) {
		label.textContent = submit.dataset.idleLabel;
	}
}

/** Validation wiring shared by the credential form and the verify form. Returns a full check. */
function wireValidation(form: HTMLFormElement, rules: Record<string, Rule>): () => Control[] {
	const controls = Object.keys(rules)
		.map((key) => form.elements.namedItem(key))
		.filter((el): el is Control => el instanceof HTMLInputElement);
	// edited: changed since load · shown: its error may show (left after editing, or after a submit).
	const edited = new Set<Control>();
	const shown = new Set<Control>();

	const validate = (control: Control) => {
		const message = rules[control.name](control, form);
		setFieldError(control, shown.has(control) ? message : '');
		return message === '';
	};

	const onEdit = (control: Control) => {
		edited.add(control);
		if (shown.has(control)) validate(control);
		// The confirmation depends on the password.
		const confirm = form.elements.namedItem('confirmPassword');
		if (control.name === 'password' && confirm instanceof HTMLInputElement && shown.has(confirm)) validate(confirm);
	};

	for (const control of controls) {
		control.addEventListener(control.type === 'checkbox' ? 'change' : 'input', () => onEdit(control));
		control.addEventListener('blur', () => {
			if (!edited.has(control)) return;
			shown.add(control);
			validate(control);
		});
		if (control.type === 'checkbox') {
			// readOnly doesn't stop a checkbox from toggling.
			control.addEventListener('click', (event) => {
				if (form.hasAttribute('data-busy')) event.preventDefault();
			});
		}
	}

	// Without JS the browser validates (required); with it, this script does.
	form.noValidate = true;

	return () => {
		for (const control of controls) shown.add(control);
		return controls.filter((control) => !validate(control));
	};
}

function showMessage(error: HTMLElement | null, status: HTMLElement | null, message: AuthMessage) {
	if (message.variant === 'info') {
		showAlert(status, message.text, message.link);
		return;
	}
	showAlert(error, message.text, message.link);
	error?.focus();
}

/** Swap the card to the verify step (title, address, focus). */
function showVerify(card: HTMLElement, address: string) {
	const main = card.querySelector<HTMLElement>('[data-auth-main]');
	const verify = card.querySelector<HTMLElement>('[data-verify]');
	if (!main || !verify) return;
	main.hidden = true;
	verify.hidden = false;
	const title = card.querySelector<HTMLElement>('.auth-card-title');
	if (title) title.textContent = 'Check your email';
	const slot = verify.querySelector<HTMLElement>('[data-verify-email]');
	if (slot && address) {
		slot.textContent = address;
		slot.dataset.filled = '';
	}
	verify.querySelector<HTMLInputElement>('input[name="verificationCode"]')?.focus();
}

function initVerify(card: HTMLElement, kind: AuthForm) {
	const form = card.querySelector<HTMLFormElement>('form[data-verify-form]');
	if (!form) return;
	const check = wireValidation(form, RULES.verify);
	const errorAlert = form.querySelector<HTMLElement>('[data-auth-error]');
	const statusAlert = form.querySelector<HTMLElement>('[data-auth-status]');
	const submit = form.querySelector<HTMLButtonElement>('button[type="submit"]');

	form.addEventListener('submit', async (event) => {
		event.preventDefault();
		if (form.hasAttribute('data-busy')) return;
		hideAlert(errorAlert);
		hideAlert(statusAlert);
		const invalid = check();
		if (invalid.length) {
			invalid[0].focus();
			return;
		}
		setBusy(form, submit, true);
		const result = await verifyCode(kind, value(form, 'verificationCode').trim());
		if (result.status === 'redirecting') {
			// Navigating through Wix: the code was accepted.
			track(kind === 'create-account' ? 'user_signed_up' : 'user_signed_in', { method: 'email_code' });
			return;
		}
		if (result.status === 'verify' || result.status === 'error') {
			const errorCode = result.status === 'error' ? result.code : 'verificationFailed';
			track('auth_failed', { form: kind, step: 'verify', error_code: errorCode });
			log('warn', 'auth verification failed', { form: kind, error_code: errorCode });
		}
		setBusy(form, submit, false);
		if (result.status === 'approval') showMessage(errorAlert, statusAlert, APPROVAL_MESSAGE);
		// Asked for a code again: the one sent didn't match.
		else if (result.status === 'verify') showMessage(errorAlert, statusAlert, errorMessage('verificationFailed', kind));
		else if (result.status === 'error') {
			const message = errorMessage(result.code, kind);
			// "Start again" goes back to the form, which sends a new code.
			const pageUrl = card.querySelector<HTMLElement>('[data-verify]')?.dataset.pageUrl;
			if (result.code === 'verificationExpired' && pageUrl) message.link = { href: pageUrl, label: 'Start again.' };
			showMessage(errorAlert, statusAlert, message);
		} else showMessage(errorAlert, statusAlert, errorMessage('serviceError', kind));
	});
}

function initForm(form: HTMLFormElement) {
	const kind = form.dataset.authForm as AuthForm;
	const rules = RULES[kind];
	if (!rules) return;
	const card = form.closest<HTMLElement>('.auth-card') ?? document.body;
	const errorAlert = form.querySelector<HTMLElement>('[data-auth-error]');
	const statusAlert = form.querySelector<HTMLElement>('[data-auth-status]');
	const submit = form.querySelector<HTMLButtonElement>('button[type="submit"]');
	const google = card.querySelector<HTMLElement>('[data-google]');
	const check = wireValidation(form, rules);

	// Create account: reCAPTCHA (plan 04). Warm the script up on first focus; render on submit.
	let invisible: InvisibleCaptcha | null = null;
	let visible: VisibleCaptcha | null = null;
	if (kind === 'create-account') {
		const invisibleBox = card.querySelector<HTMLElement>('[data-captcha-invisible]');
		const visibleBox = card.querySelector<HTMLElement>('[data-captcha]');
		if (invisibleBox) invisible = new InvisibleCaptcha(invisibleBox);
		if (visibleBox) visible = new VisibleCaptcha(visibleBox, () => hideAlert(errorAlert));
		if (visible && SIGNUP_CAPTCHA_MODE === 'visible') {
			// This site asks every new member for the checkbox: show it with the form.
			visible.show().catch(() => showMessage(errorAlert, statusAlert, errorMessage('captchaUnavailable', kind)));
		} else {
			form.addEventListener('focusin', () => void loadRecaptcha().catch(() => undefined), { once: true });
		}
	}

	/** A token for this submit, or the error to show instead. */
	const captchaToken = async (): Promise<CaptchaToken | 'unsolved' | 'unavailable'> => {
		if (visible?.shown) {
			const token = visible.token();
			return token ? { mode: 'visible', token } : 'unsolved';
		}
		try {
			return { mode: 'invisible', token: await invisible!.token() };
		} catch {
			return 'unavailable';
		}
	};

	form.addEventListener('submit', async (event) => {
		event.preventDefault();
		if (form.hasAttribute('data-busy')) return;
		hideAlert(errorAlert);
		hideAlert(statusAlert);

		const invalid = check();
		if (invalid.length) {
			invalid[0].focus();
			return;
		}

		const address = value(form, 'email').trim();
		const credentials = { email: address, password: value(form, 'password'), returnToUrl: returnToUrl() };
		setBusy(form, submit, true);
		let result: AuthResult;
		if (kind === 'sign-in') {
			result = await signIn(credentials);
		} else {
			savePendingProfile({ email: address, firstName: value(form, 'firstName').trim(), lastName: value(form, 'lastName').trim() });
			const captcha = invisible ? await captchaToken() : null;
			if (captcha === 'unsolved' || captcha === 'unavailable') {
				result = { status: 'error', code: captcha === 'unsolved' ? 'captchaRequired' : 'captchaUnavailable' };
			} else {
				result = await signUp(credentials, captcha);
				// Tokens are single-use.
				if (visible?.shown) visible.reset();
			}
		}
		if (result.status === 'redirecting') {
			// Navigating through Wix: the credentials were accepted. Stay busy.
			track(kind === 'create-account' ? 'user_signed_up' : 'user_signed_in', { method: 'password' });
			log('info', 'auth credentials accepted', { form: kind, method: 'password' });
			return;
		}
		if (result.status === 'error') {
			track('auth_failed', { form: kind, step: 'credentials', error_code: result.code });
			log('warn', 'auth credentials rejected', { form: kind, error_code: result.code });
		}
		setBusy(form, submit, false);

		switch (result.status) {
			case 'verify':
				showVerify(card, address);
				return;
			case 'approval':
				showMessage(errorAlert, statusAlert, APPROVAL_MESSAGE);
				return;
			case 'captcha':
				try {
					await visible?.show();
					showMessage(errorAlert, statusAlert, errorMessage('captchaRequired', kind));
				} catch {
					showMessage(errorAlert, statusAlert, errorMessage('captchaUnavailable', kind));
				}
				return;
			case 'error': {
				if (result.code === 'invalidCredentials') {
					const password = form.elements.namedItem('password');
					if (password instanceof HTMLInputElement) password.value = '';
				}
				showMessage(errorAlert, statusAlert, errorMessage(result.code, kind));
			}
		}
	});

	// Continue with Google is a plain link to /api/auth/login?idp=google; ignore it mid-submit.
	google?.addEventListener('click', (event) => {
		if (form.hasAttribute('data-busy')) {
			event.preventDefault();
			return;
		}
		track('google_auth_clicked', { form: kind });
	});

	initVerify(card, kind);
}

export function initAuthForm() {
	for (const form of document.querySelectorAll<HTMLFormElement>('form[data-auth-form]')) initForm(form);
}

/**
 * Native-submit forms (`data-post-form="<rules>"`): validate, then let the browser post and show
 * the busy button until the next page loads. Forms without rules only get the busy state.
 */
export function initPostForms() {
	for (const form of document.querySelectorAll<HTMLFormElement>('form[data-post-form]')) {
		const check = wireValidation(form, POST_RULES[form.dataset.postForm ?? ''] ?? {});
		const submit = form.querySelector<HTMLButtonElement>('button[type="submit"]');
		form.addEventListener('submit', (event) => {
			if (form.hasAttribute('data-busy')) {
				event.preventDefault();
				return;
			}
			const invalid = check();
			if (invalid.length) {
				event.preventDefault();
				invalid[0].focus();
				return;
			}
			const postForm = form.dataset.postForm;
			if (postForm === 'forgot-password' || postForm === 'reset') track('password_reset_requested', { source: postForm === 'reset' ? 'account' : 'forgot_password' });
			else if (postForm === 'profile') track('profile_update_submitted');
			else if (postForm === 'signout') track('user_signed_out', { source: 'account_page' });
			setBusy(form, submit, true);
			// readOnly inputs still post. Coming back through the back/forward cache: idle again.
			window.addEventListener('pageshow', () => setBusy(form, submit, false), { once: true });
		});
	}
}
