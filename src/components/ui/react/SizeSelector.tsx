// React twin of ../SizeSelector.astro — same classes; keep them in step.
import type { ProductOption } from '../../../wix/storefront/types';

interface Props {
	name: string;
	option: ProductOption;
	value?: string;
	onChange?: (choiceId: string) => void;
	className?: string;
}

export function SizeSelector({ name, option, value, onChange, className }: Props) {
	return (
		<div className={['sizes', className].filter(Boolean).join(' ')} role="radiogroup" aria-label={option.name}>
			{option.choices.map((choice) => (
				<label className="size" key={choice.choiceId}>
					<input
						className="sr-only-input"
						type="radio"
						name={name}
						value={choice.choiceId}
						checked={onChange ? choice.choiceId === value : undefined}
						defaultChecked={onChange ? undefined : choice.choiceId === value}
						disabled={!choice.inStock}
						onChange={() => onChange?.(choice.choiceId)}
					/>
					<span className="size-box">{choice.name}</span>
				</label>
			))}
		</div>
	);
}
