// React twin of ../Badge.astro — same classes; keep them in step.
import type { ReactNode } from 'react';

export type BadgeTone = 'new' | 'sale' | 'info' | 'neutral' | 'success' | 'customize' | 'card';

export function Badge({ tone = 'neutral', className, children }: { tone?: BadgeTone; className?: string; children: ReactNode }) {
	return <span className={['badge', `badge-${tone}`, className].filter(Boolean).join(' ')}>{children}</span>;
}
