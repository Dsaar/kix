// React twin of ../DesignSwatch.astro — same classes; keep them in step.
// A saved design's pie, not interactive (plan 10). `background` is a CSS conic gradient.
import type { CSSProperties } from 'react';

interface Props {
	background: string;
	/** Accessible name; omit when the row already names the design. */
	label?: string;
	className?: string;
}

export function DesignSwatch({ background, label, className }: Props) {
	const a11y = label ? { role: 'img' as const, 'aria-label': label } : { 'aria-hidden': true as const };
	return (
		<span className={['design-swatch', className].filter(Boolean).join(' ')} {...a11y}>
			<span className="swatch-dot swatch-dot--pie" style={{ '--swatch': background } as CSSProperties} />
		</span>
	);
}
