// React twin of ../SwatchFilter.astro — same classes; keep them in step.
import type { CSSProperties } from 'react';
import type { FacetChoice } from '../../../wix/storefront/types';

interface Props {
	label: string;
	choices: Pick<FacetChoice, 'id' | 'name' | 'colorCode' | 'count'>[];
	selected: string[];
	onToggle?: (choiceId: string) => void;
	disabled?: boolean;
	className?: string;
}

export function SwatchFilter({ label, choices, selected, onToggle, disabled, className }: Props) {
	return (
		<div className={['swatch-filter', className].filter(Boolean).join(' ')} role="group" aria-label={label}>
			{choices.map((choice) => (
				<label className="swatch swatch-filter-item" title={choice.name} key={choice.id}>
					<input
						className="sr-only-input"
						type="checkbox"
						value={choice.id}
						checked={selected.includes(choice.id)}
						disabled={disabled}
						aria-label={`${choice.name} (${choice.count})`}
						onChange={() => onToggle?.(choice.id)}
					/>
					<span className="swatch-dot" style={{ '--swatch': choice.colorCode ?? 'transparent' } as CSSProperties} />
				</label>
			))}
		</div>
	);
}
