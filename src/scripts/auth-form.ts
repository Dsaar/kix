// Sign-in and create-account forms: validation, busy state, results (plan 03).
// Markup comes from FormField / Checkbox / Alert / Button / GoogleButton; this script only
// toggles attributes and text on it. Talks to Wix only through auth-client.ts.

import { googleSignInUrl, signIn, signUp, type AuthErrorCode, type AuthResult } from './auth-client';

type FormKind = 'sign-in' | 'create-account';
type Control = HTMLInputElement;
/** Returns an error message, or '' when valid. */
type Rule = (control: Control, form: HTMLFormElement) => string;

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const PASSWORD_MIN = 8;
const PASSWORD_MAX = 100;
const NAME_MAX = 50;

const PREVIEW_NOTICE = "Preview only: sign-in isn't connected yet, so nothing was sent.";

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

const RULES: Record<FormKind, Record<string, Rule>> = {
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
};

const ERRORS: Record<AuthErrorCode, string> = {
	invalidCredentials: 'Email or password is incorrect.',
	emailAlreadyExists: 'An account with this email already exists.',
	// Not returned by the preview mock; the wiring plan builds their flows.
	emailVerificationRequired: 'Check your email to verify your account, then sign in.',
	ownerApprovalRequired: 'Your account is waiting for approval.',
	captchaRequired: "We couldn't verify you're not a robot. Try again.",
	serviceError: "We couldn't reach Kix. Check your connection and try again.",
	networkError: "We couldn't reach Kix. Check your connection and try again.",
};

/** Only same-site paths, as @wix/astro's isSafeReturnUrl requires. */
function returnToUrl(): string {
	const target = new URLSearchParams(location.search).get('returnTo') ?? '/';
	return target.startsWith('/') && !target.startsWith('//') ? target : '/';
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

function initForm(form: HTMLFormElement) {
	const kind = form.dataset.authForm as FormKind;
	const rules = RULES[kind];
	if (!rules) return;
	const card = form.closest<HTMLElement>('.auth-card') ?? document.body;
	const errorAlert = form.querySelector<HTMLElement>('[data-auth-error]');
	const notice = card.querySelector<HTMLElement>('[data-auth-notice]');
	const submit = form.querySelector<HTMLButtonElement>('button[type="submit"]');
	const google = card.querySelector<HTMLElement>('[data-google]');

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

	form.addEventListener('submit', async (event) => {
		event.preventDefault();
		if (form.hasAttribute('data-busy')) return;
		hideAlert(errorAlert);
		hideAlert(notice);

		for (const control of controls) shown.add(control);
		const invalid = controls.filter((control) => !validate(control));
		if (invalid.length) {
			invalid[0].focus();
			return;
		}

		const credentials = { email: value(form, 'email').trim(), password: value(form, 'password'), returnToUrl: returnToUrl() };
		setBusy(form, submit, true);
		let result: AuthResult;
		try {
			result = await (kind === 'sign-in' ? signIn(credentials) : signUp(credentials));
		} catch {
			result = { ok: false, code: 'networkError' };
		}
		setBusy(form, submit, false);

		if (result.ok) {
			if (result.redirectUrl) location.assign(result.redirectUrl);
			else showAlert(notice, PREVIEW_NOTICE);
			return;
		}
		const link = result.code === 'emailAlreadyExists' ? { href: '/sign-in', label: 'Sign in instead.' } : undefined;
		showAlert(errorAlert, ERRORS[result.code], link);
		errorAlert?.focus();
	});

	google?.addEventListener('click', (event) => {
		if (form.hasAttribute('data-busy')) {
			event.preventDefault();
			return;
		}
		const url = googleSignInUrl(returnToUrl());
		if (url) return; // Wired: GoogleButton renders a link to this URL.
		event.preventDefault();
		hideAlert(errorAlert);
		// Clear, then fill on the next frame, so the status region re-announces a repeated click.
		hideAlert(notice);
		requestAnimationFrame(() => showAlert(notice, PREVIEW_NOTICE));
	});
}

export function initAuthForm() {
	for (const form of document.querySelectorAll<HTMLFormElement>('form[data-auth-form]')) initForm(form);
}
