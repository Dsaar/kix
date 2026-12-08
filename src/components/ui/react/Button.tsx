// React twin of ../Button.astro — same classes; keep them in step.
import type { ButtonHTMLAttributes, ReactNode } from 'react';
import type { IconName } from '../icon-config';
import { Icon } from './Icon';

interface Props extends Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'className'> {
	variant?: 'primary' | 'secondary' | 'outline';
	size?: 'md' | 'sm';
	icon?: IconName;
	chevron?: boolean;
	block?: boolean;
	/** Uppercase label (the Astro twin's caps). */
	caps?: boolean;
	/** Fully rounded with a soft shadow: a control floating over a photo. */
	pill?: boolean;
	/** Busy: shows the spinner in place of the icon (the Astro twin's data-loading state). */
	loading?: boolean;
	/** Layout classes only. */
	className?: string;
	children: ReactNode;
}

export function Button({
	variant = 'primary',
	size = 'md',
	icon,
	chevron = false,
	block = false,
	caps = false,
	pill = false,
	loading = false,
	type = 'button',
	className,
	children,
	...rest
}: Props) {
	const classes = ['btn', `btn-${variant}`, size === 'sm' && 'btn-sm', chevron && 'btn-has-chevron', block && 'btn-block', caps && 'btn-caps', pill && 'btn-pill', className]
		.filter(Boolean)
		.join(' ');
	const iconSize = size === 'sm' ? 16 : 20;
	return (
		<button type={type} className={classes} data-loading={loading || undefined} aria-busy={loading || undefined} {...rest}>
			{loading && <Icon name="loader-circle" size={iconSize} className="btn-spinner" />}
			{icon && !loading && <Icon name={icon} size={iconSize} />}
			<span>{children}</span>
			{chevron && <Icon name="chevron-right" size={iconSize} className="btn-chevron" />}
		</button>
	);
}
