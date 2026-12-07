// React twin of ../SideNav.astro — same classes; keep them in step.
import type { MouseEventHandler } from 'react';

export interface SideNavItem {
	label: string;
	href: string;
	count?: number | null;
}

interface Props {
	label: string;
	items: SideNavItem[];
	current?: string;
	onNavigate?: MouseEventHandler<HTMLAnchorElement>;
	className?: string;
}

export function SideNav({ label, items, current, onNavigate, className }: Props) {
	return (
		<nav className={['side-nav', className].filter(Boolean).join(' ')} aria-label={label}>
			<ul className="side-nav-list">
				{items.map((item) => (
					<li key={item.href}>
						<a className="side-nav-link" href={item.href} aria-current={item.href === current ? 'page' : undefined} onClick={onNavigate}>
							{item.label}
							{typeof item.count === 'number' && <span className="side-nav-count">({item.count})</span>}
						</a>
					</li>
				))}
			</ul>
		</nav>
	);
}
