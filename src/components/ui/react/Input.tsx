// React twin of ../Input.astro — same classes; keep them in step. Plan 11 (promo code).
// The password reveal toggle stays Astro-only: no island needs a password field yet.
import type { InputHTMLAttributes } from 'react';
import type { IconName } from '../icon-config';
import { Icon } from './Icon';

interface Props extends Omit<InputHTMLAttributes<HTMLInputElement>, 'className'> {
	/** Accessible name. Shown as placeholder only when no visible label exists. */
	label: string;
	/** Leading icon, e.g. "search". */
	icon?: IconName;
	/** A visible <label htmlFor> names the input: skip aria-label. */
	labelled?: boolean;
	/** Error state: sets aria-invalid (red border). */
	invalid?: boolean;
	/** Layout classes only (applied to the field wrapper). */
	className?: string;
}

export function Input({ label, icon, type = 'text', placeholder, labelled = false, invalid = false, className, ...rest }: Props) {
	return (
		<div className={['field', className].filter(Boolean).join(' ')}>
			{icon && <Icon name={icon} className="field-icon" />}
			<input
				className="field-input"
				type={type}
				aria-label={labelled ? undefined : label}
				aria-invalid={invalid ? 'true' : undefined}
				placeholder={placeholder ?? label}
				{...rest}
			/>
		</div>
	);
}
