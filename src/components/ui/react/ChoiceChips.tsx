// React twin of ../ChoiceChips.astro — same classes; keep them in step.
// A single-choice radio group drawn as chips (plan 10: the customizer's parts). An optional `dot`
// shows a color beside the label.
import type { CSSProperties } from 'react';

export interface ChoiceChip {
	value: string;
	label: string;
	/** A CSS color shown as a small dot before the label. */
	dot?: string;
}

interface Props {
	name: string;
	/** Accessible name for the group. */
	label: string;
	items: ChoiceChip[];
	value?: string;
	onChange?: (value: string) => void;
	className?: string;
}

export function ChoiceChips({ name, label, items, value, onChange, className }: Props) {
	return (
		<div className={['choice-chips', className].filter(Boolean).join(' ')} role="radiogroup" aria-label={label}>
			{items.map((item) => (
				<label className="chip choice-chip" key={item.value}>
					<input
						className="sr-only-input"
						type="radio"
						name={name}
						value={item.value}
						checked={onChange ? item.value === value : undefined}
						defaultChecked={onChange ? undefined : item.value === value}
						onChange={() => onChange?.(item.value)}
					/>
					{item.dot && <span className="chip-dot" aria-hidden="true" style={{ '--swatch': item.dot } as CSSProperties} />}
					{item.label}
				</label>
			))}
		</div>
	);
}
