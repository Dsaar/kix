// The "Design code" line text (plan 10's lineText: "KX-B1MSXA · Upper #FFFFFF · Midsole and outsole #E6194B")
// read back for display on the cart, the thank-you page and account orders (plan 11).
// Plain TS: shared by islands and server pages.

/** The modifier's name on every product (plan 05, raised to 500 characters in plan 10). */
export const DESIGN_CODE_LABEL = 'Design code';

export interface DesignCodeView {
	/** "KX-B1MSXA"; the whole text when it doesn't start with a code. */
	code: string;
	/** Each part and its color, in the text's order; [] when the text doesn't parse. */
	parts: { label: string; hex: string }[];
}

const CODE = /^KX-[A-Z0-9]{4,12}$/;
const PART = /^(.+?)\s+(#[0-9A-Fa-f]{6})$/;

/** Parse a design code line. Malformed text keeps only the raw text as the code (no parts). */
export function parseDesignCode(text: string): DesignCodeView {
	const pieces = text.split(' · ').map((s) => s.trim()).filter(Boolean);
	const [first = '', ...rest] = pieces;
	if (!CODE.test(first)) return { code: text.trim(), parts: [] };
	const parts: { label: string; hex: string }[] = [];
	for (const piece of rest) {
		const m = PART.exec(piece);
		if (!m) return { code: first, parts: [] };
		parts.push({ label: m[1], hex: m[2].toUpperCase() });
	}
	return { code: first, parts };
}

/** The design code among a line's free-text fields, parsed; null when the line has none. */
export function designCodeOf(texts: { label: string; value: string }[]): DesignCodeView | null {
	const found = texts.find((t) => t.label === DESIGN_CODE_LABEL) ?? texts.find((t) => /^KX-/.test(t.value));
	return found ? parseDesignCode(found.value) : null;
}
