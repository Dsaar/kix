// React twin of ../QuantityStepper.astro — same classes; keep them in step.
// Plan 11: follows a changed `value` prop (the cart's confirmed quantity), takes `disabled` while a
// cart call is in flight, and an accessible `label` per line.
import { useEffect, useRef, useState } from 'react';
import { Icon } from './Icon';

interface Props {
	name?: string;
	value?: number;
	min?: number;
	max?: number;
	/** Group label, e.g. "Quantity of Kix Tempo Run". */
	label?: string;
	disabled?: boolean;
	onChange?: (value: number) => void;
	className?: string;
}

export function QuantityStepper({ name = 'quantity', value: initial = 1, min = 1, max = 10, label = 'Quantity', disabled = false, onChange, className }: Props) {
	const [value, setValue] = useState(initial);
	const downRef = useRef<HTMLButtonElement>(null);
	const upRef = useRef<HTMLButtonElement>(null);
	useEffect(() => setValue(initial), [initial]);
	const step = (delta: number) => {
		const next = Math.min(max, Math.max(min, value + delta));
		setValue(next);
		onChange?.(next);
		// Keep keyboard focus inside the stepper when the pressed button hits its limit.
		if (delta < 0 && next <= min) upRef.current?.focus();
		if (delta > 0 && next >= max) downRef.current?.focus();
	};
	return (
		<div className={['stepper', className].filter(Boolean).join(' ')} role="group" aria-label={label}>
			<button ref={downRef} type="button" className="stepper-btn" aria-label="Decrease quantity" disabled={disabled || value <= min} onClick={() => step(-1)}>
				<Icon name="minus" size={20} />
			</button>
			<output className="stepper-value" aria-live="polite">
				{value}
			</output>
			<button ref={upRef} type="button" className="stepper-btn" aria-label="Increase quantity" disabled={disabled || value >= max} onClick={() => step(1)}>
				<Icon name="plus" size={20} />
			</button>
			<input type="hidden" name={name} value={value} />
		</div>
	);
}
