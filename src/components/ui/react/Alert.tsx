// React twin of ../Alert.astro — same classes; keep them in step. Shown when rendered (no hidden state).
import { Icon } from './Icon';

interface Props {
	variant: 'error' | 'info';
	message: string;
	className?: string;
}

export function Alert({ variant, message, className }: Props) {
	return (
		<div
			className={['alert', `alert-${variant}`, className].filter(Boolean).join(' ')}
			data-alert={variant}
			role={variant === 'error' ? 'alert' : 'status'}
		>
			<Icon name={variant === 'error' ? 'circle-exclamation-point' : 'info'} size={20} className="alert-icon" />
			<p className="alert-text">{message}</p>
		</div>
	);
}
