// reCAPTCHA Enterprise for create account (plan 04). Loaded on demand, only on /create-account,
// with Wix's site keys (src/wix/members/captcha.ts). Explicit rendering, so we decide when the
// widgets exist:
//   - invisible: rendered into a hidden container; execute() resolves with a token (Google shows a
//     challenge only to suspected bots);
//   - visible: the checkbox, rendered when Wix answers that a visible challenge is required.
// Tokens are single-use: reset a widget after every answer from Wix.

import { WIX_CAPTCHA_SITE_KEYS } from '../wix/members/captcha';

interface Enterprise {
	render(container: HTMLElement, params: Record<string, unknown>): number;
	execute(widgetId?: number): void;
	reset(widgetId?: number): void;
	getResponse(widgetId?: number): string;
}

declare global {
	interface Window {
		grecaptcha?: { enterprise?: Enterprise };
		kixRecaptchaReady?: () => void;
	}
}

const SCRIPT_URL = 'https://www.google.com/recaptcha/enterprise.js?onload=kixRecaptchaReady&render=explicit';
const LOAD_TIMEOUT_MS = 15000;

let loading: Promise<Enterprise> | null = null;

/** Load Google's script once. Rejects when it can't load (blocked, offline). */
export function loadRecaptcha(): Promise<Enterprise> {
	if (loading) return loading;
	loading = new Promise<Enterprise>((resolve, reject) => {
		const ready = window.grecaptcha?.enterprise;
		if (ready?.render) return resolve(ready);
		const timer = window.setTimeout(() => fail(new Error('reCAPTCHA timed out')), LOAD_TIMEOUT_MS);
		const fail = (error: Error) => {
			window.clearTimeout(timer);
			loading = null; // a later submit may retry
			reject(error);
		};
		window.kixRecaptchaReady = () => {
			window.clearTimeout(timer);
			const api = window.grecaptcha?.enterprise;
			if (api) resolve(api);
			else fail(new Error('reCAPTCHA loaded without its API'));
		};
		const script = document.createElement('script');
		script.src = SCRIPT_URL;
		script.async = true;
		script.onerror = () => {
			script.remove();
			fail(new Error('reCAPTCHA failed to load'));
		};
		document.head.append(script);
	});
	return loading;
}

/** The invisible widget: one per page, reused for every submit. */
export class InvisibleCaptcha {
	#id: number | null = null;
	#pending: { resolve: (token: string) => void; reject: (error: Error) => void } | null = null;

	constructor(private container: HTMLElement) {}

	async token(): Promise<string> {
		const api = await loadRecaptcha();
		if (this.#id === null) {
			this.#id = api.render(this.container, {
				sitekey: WIX_CAPTCHA_SITE_KEYS.invisible,
				size: 'invisible',
				callback: (token: string) => this.#settle(token),
				'error-callback': () => this.#settle(null),
				'expired-callback': () => this.#settle(null),
			});
		} else {
			api.reset(this.#id);
		}
		return new Promise<string>((resolve, reject) => {
			this.#pending = { resolve, reject };
			api.execute(this.#id ?? undefined);
		});
	}

	#settle(token: string | null) {
		const pending = this.#pending;
		this.#pending = null;
		if (!pending) return;
		if (token) pending.resolve(token);
		else pending.reject(new Error('reCAPTCHA did not return a token'));
	}
}

/** The visible checkbox, shown after Wix asks for a user challenge. */
export class VisibleCaptcha {
	#id: number | null = null;
	#api: Enterprise | null = null;
	#wanted = false;

	constructor(
		private container: HTMLElement,
		private onChange: (solved: boolean) => void,
	) {}

	/** True from the moment show() is called, so a submit during loading waits for the checkbox. */
	get shown(): boolean {
		return this.#wanted;
	}

	async show(): Promise<void> {
		this.#wanted = true;
		this.container.hidden = false;
		if (this.#id !== null) return this.reset();
		this.#api = await loadRecaptcha();
		this.#id = this.#api.render(this.container, {
			sitekey: WIX_CAPTCHA_SITE_KEYS.visible,
			callback: () => this.onChange(true),
			'expired-callback': () => this.onChange(false),
			'error-callback': () => this.onChange(false),
		});
	}

	/** The solved token, or '' while unsolved. */
	token(): string {
		return this.#api && this.#id !== null ? this.#api.getResponse(this.#id) : '';
	}

	reset() {
		if (this.#api && this.#id !== null) this.#api.reset(this.#id);
		this.onChange(false);
	}
}
