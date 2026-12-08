// React twin of ../ThumbnailStrip.astro — same classes; keep them in step.
import type { CSSProperties } from 'react';
import type { IconName } from '../icon-config';
import { Icon } from './Icon';
import { Photo } from './Photo';

export interface ThumbItem {
	key: string;
	label: string;
	/** Photo thumbnail; ignored when `icon` is set. */
	imageUrl?: string;
	/** An icon tile instead of a photo (e.g. the 3D view). */
	icon?: IconName;
	disabled?: boolean;
	/** Extra words for screen readers and the tooltip, e.g. why it is disabled. */
	note?: string;
}

interface Props {
	name: string;
	label: string;
	items: ThumbItem[];
	value?: string;
	onChange?: (key: string) => void;
	orientation?: 'horizontal' | 'vertical';
	className?: string;
}

export function ThumbnailStrip({ name, label, items, value = items[0]?.key, onChange, orientation = 'horizontal', className }: Props) {
	return (
		<div
			className={['thumbs', orientation === 'vertical' && 'thumbs-vertical', className].filter(Boolean).join(' ')}
			role="radiogroup"
			aria-label={label}
			style={{ '--thumb-count': items.length } as CSSProperties}
		>
			{items.map((item) => (
				<label className={['thumb', item.icon && 'thumb-icon'].filter(Boolean).join(' ')} title={item.note} key={item.key}>
					<input
						className="sr-only-input"
						type="radio"
						name={name}
						value={item.key}
						checked={onChange ? item.key === value : undefined}
						defaultChecked={onChange ? undefined : item.key === value}
						disabled={item.disabled}
						onChange={() => onChange?.(item.key)}
					/>
					<span className="thumb-media">
						{item.icon ? (
							<>
								<Icon name={item.icon} size={20} />
								<span className="thumb-icon-label" aria-hidden="true">
									{item.label}
								</span>
							</>
						) : (
							<Photo src={item.imageUrl ?? ''} alt="" width={160} height={180} />
						)}
					</span>
					<span className="thumb-label">
						{item.label}
						{item.note && <span className="sr-only"> ({item.note})</span>}
					</span>
				</label>
			))}
		</div>
	);
}
