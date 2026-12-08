// React twin of ../TextLink.astro — same classes; keep them in step.
import type { AnchorHTMLAttributes, ReactNode } from 'react';

interface Props extends Omit<AnchorHTMLAttributes<HTMLAnchorElement>, 'className'> {
	href: string;
	/** ink: links inside body text · soft: secondary links ("Forgot password?"). */
	tone?: 'ink' | 'soft';
	/** Layout classes only. */
	className?: string;
	children: ReactNode;
}

export function TextLink({ tone = 'ink', className, children, ...rest }: Props) {
	return (
		<a className={['text-link', `text-link-${tone}`, className].filter(Boolean).join(' ')} {...rest}>
			{children}
		</a>
	);
}
