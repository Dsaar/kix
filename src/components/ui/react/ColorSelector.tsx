// React twin of ../ColorSelector.astro — same classes; keep them in step.
// Plan 10 adds two optional swatches after the choices: `custom` (a design's pie, radio value
// "custom") and `anyColor` (a native color picker drawn as a swatch).
import { useEffect, useRef, useState, type CSSProperties } from 'react';
import type { OptionChoice } from '../../../wix/storefront/types';
import { Icon } from './Icon';

/** A product's color option, or any list of named colors (the customizer's palette). */
export interface SwatchOption {
	name: string;
	choices: Pick<OptionChoice, 'choiceId' | 'name' | 'colorCode' | 'inStock'>[];
}

export const CUSTOM_SWATCH = 'custom';

interface Props {
	name: string;
	option: SwatchOption;
	value?: string;
	onChange?: (choiceId: string) => void;
	/** A design's swatch after the choices: `background` is a CSS background (a conic gradient). */
	custom?: { label: string; background: string };
	/** A color picker swatch: previews on input, commits on the native change event. */
	anyColor?: {
		label: string;
		/** The current color (#RRGGBB). */
		value: string;
		/** True when the current color isn't one of the choices: the swatch shows it, checked. */
		checked: boolean;
		onInput?: (hex: string) => void;
		onCommit: (hex: string) => void;
	};
	className?: string;
}

export function ColorSelector({ name, option, value, onChange, custom, anyColor, className }: Props) {
	const pickerRef = useRef<HTMLInputElement>(null);
	// The picker's own value between input and commit: a controlled value from props would reset the
	// input on each preview render, and the native change would then commit the old color.
	const [pickerDraft, setPickerDraft] = useState<string | null>(null);
	const commitRef = useRef(anyColor?.onCommit);
	commitRef.current = anyColor?.onCommit;
	const hasPicker = Boolean(anyColor);
	// A new committed color (another part, a palette pick) drops any unfinished draft.
	const pickerValue = anyColor?.value;
	useEffect(() => setPickerDraft(null), [pickerValue]);
	// React's onChange fires on every input; the commit is the native change (AGENTS.md, React islands).
	useEffect(() => {
		const input = pickerRef.current;
		if (!input) return;
		const commit = () => {
			commitRef.current?.(input.value.toUpperCase());
			setPickerDraft(null);
		};
		input.addEventListener('change', commit);
		return () => input.removeEventListener('change', commit);
	}, [hasPicker]);

	return (
		<div className={['swatches', className].filter(Boolean).join(' ')} role="radiogroup" aria-label={option.name}>
			{option.choices.map((choice) => (
				<label className="swatch" title={choice.name} key={choice.choiceId}>
					<input
						className="sr-only-input"
						type="radio"
						name={name}
						value={choice.choiceId}
						checked={onChange ? choice.choiceId === value : undefined}
						defaultChecked={onChange ? undefined : choice.choiceId === value}
						disabled={!choice.inStock}
						aria-label={choice.name}
						onChange={() => onChange?.(choice.choiceId)}
					/>
					<span className="swatch-dot" style={{ '--swatch': choice.colorCode } as CSSProperties} />
				</label>
			))}
			{custom && (
				<label className="swatch" title={custom.label}>
					<input
						className="sr-only-input"
						type="radio"
						name={name}
						value={CUSTOM_SWATCH}
						checked={onChange ? value === CUSTOM_SWATCH : undefined}
						defaultChecked={onChange ? undefined : value === CUSTOM_SWATCH}
						aria-label={custom.label}
						onChange={() => onChange?.(CUSTOM_SWATCH)}
					/>
					<span className="swatch-dot swatch-dot--pie" style={{ '--swatch': custom.background } as CSSProperties} />
				</label>
			)}
			{anyColor && (
				<label className="swatch swatch-any" title={anyColor.label} data-checked={anyColor.checked || undefined}>
					<input
						ref={pickerRef}
						className="sr-only-input"
						type="color"
						value={(pickerDraft ?? anyColor.value).toLowerCase()}
						aria-label={anyColor.label}
						onChange={(e) => {
							const hex = e.currentTarget.value.toUpperCase();
							setPickerDraft(hex);
							anyColor.onInput?.(hex);
						}}
					/>
					<span className="swatch-dot" style={anyColor.checked ? ({ '--swatch': anyColor.value } as CSSProperties) : undefined}>
						{!anyColor.checked && <Icon name="pipette" size={16} />}
					</span>
				</label>
			)}
		</div>
	);
}
