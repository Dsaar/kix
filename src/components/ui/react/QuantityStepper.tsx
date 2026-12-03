// React twin of ../QuantityStepper.astro — same classes; keep them in step.
import { useState } from 'react';
import { Icon } from './Icon';

interface Props {
	name?: string;
	value?: number;
	min?: number;
	max?: number;
	onChange?: (value: number) => void;
	className?: string;
}

export function QuantityStepper({ name = 'quantity', value: initial = 1, min = 1, max = 10, onChange, className }: Props) {
	const [value, setValue] = useState(initial);
	const step = (delta: number) => {
		const next = Math.min(max, Math.max(min, value + delta));
		setValue(next);
		onChange?.(next);
	};
	return (
		<div className={['stepper', className].filter(Boolean).join(' ')} role="group" aria-label="Quantity">
			<button type="button" className="stepper-btn" aria-label="Decrease quantity" disabled={value <= min} onClick={() => step(-1)}>
				<Icon name="minus" size={20} />
			</button>
			<output className="stepper-value" aria-live="polite">
				{value}
			</output>
			<button type="button" className="stepper-btn" aria-label="Increase quantity" disabled={value >= max} onClick={() => step(1)}>
				<Icon name="plus" size={20} />
			</button>
			<input type="hidden" name={name} value={value} />
		</div>
	);
}
