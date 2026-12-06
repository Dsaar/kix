// React twin of ../ColorSelector.astro — same classes; keep them in step.
import type { CSSProperties } from 'react';
import type { ProductOption } from '../../../wix/storefront/types';

interface Props {
	name: string;
	option: ProductOption;
	value?: string;
	onChange?: (choiceId: string) => void;
	className?: string;
}

export function ColorSelector({ name, option, value, onChange, className }: Props) {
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
		</div>
	);
}
