// React twin of ../Icon.astro.
import { ICON_STROKE, type IconName } from '../icon-config';
import { icons } from './icons';

interface Props {
	name: IconName;
	size?: number;
	label?: string;
	fill?: 'currentColor' | 'none';
	className?: string;
}

export function Icon({ name, size = 24, label, fill = 'none', className }: Props) {
	const Lucide = icons[name];
	const a11y = label ? { role: 'img' as const, 'aria-label': label } : { 'aria-hidden': true as const };
	return (
		<Lucide
			size={size}
			strokeWidth={ICON_STROKE}
			fill={fill}
			className={['icon', className].filter(Boolean).join(' ')}
			focusable="false"
			{...a11y}
		/>
	);
}
