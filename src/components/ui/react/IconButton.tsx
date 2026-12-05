// React twin of ../IconButton.astro — same classes; keep them in step.
import type { ButtonHTMLAttributes } from 'react';
import type { IconName } from '../icon-config';
import { Icon } from './Icon';

interface Props extends Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'className' | 'children'> {
	icon: IconName;
	label: string;
	variant?: 'outline' | 'solid' | 'bare' | 'round';
	/** Layout classes only. */
	className?: string;
}

export function IconButton({ icon, label, variant = 'outline', type = 'button', className, ...rest }: Props) {
	return (
		<button type={type} className={['icon-btn', `icon-btn-${variant}`, className].filter(Boolean).join(' ')} aria-label={label} {...rest}>
			<Icon name={icon} size={variant === 'round' ? 20 : 24} />
		</button>
	);
}
