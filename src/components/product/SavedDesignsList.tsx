// The Customize panel's "Your designs" (plan 10): this shoe's saved designs, newest first. Open
// restores one in place (its link reopens it from anywhere); Delete asks once, in the row.
import { useState } from 'react';
import { pieGradient, pieStops, type SavedDesign } from '../../lib/design';
import { Button } from '../ui/react/Button';
import { DesignSwatch } from '../ui/react/DesignSwatch';
import { IconButton } from '../ui/react/IconButton';
import { TextLink } from '../ui/react/TextLink';

interface Props {
	designs: SavedDesign[];
	onOpen: (design: SavedDesign) => void;
	onDelete: (design: SavedDesign) => void;
	/** The design being deleted (its row is busy). */
	deleting: string | null;
}

export const designHref = (design: SavedDesign) => `/products/${design.productSlug}?design=${encodeURIComponent(design.id)}`;
export const designDate = (iso: string) =>
	iso ? new Date(iso).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }) : '';
export const designPie = (design: SavedDesign) =>
	pieGradient(pieStops(Object.fromEntries(design.parts.map((p) => [p.label, p.hex])), Object.fromEntries(design.parts.map((p) => [p.label, p.share || 1]))));

export function SavedDesignsList({ designs, onOpen, onDelete, deleting }: Props) {
	const [confirming, setConfirming] = useState<string | null>(null);
	if (designs.length === 0) return null;
	return (
		<div className="customize-field">
			<h3 className="text-small font-medium">Your designs</h3>
			<ul className="saved-designs">
				{designs.map((design) => (
					<li key={design.id} className="saved-design">
						<DesignSwatch background={designPie(design)} />
						<div className="saved-design-text">
							<p className="text-small font-medium">Design {design.code}</p>
							<p className="text-caption text-muted-foreground">
								{design.baseColorName ? `From ${design.baseColorName} · ` : ''}
								{designDate(design.createdAt)}
							</p>
						</div>
						{confirming === design.id ? (
							<div className="saved-design-actions">
								<Button variant="outline" size="sm" loading={deleting === design.id} onClick={() => onDelete(design)}>
									Delete
								</Button>
								<Button variant="secondary" size="sm" onClick={() => setConfirming(null)}>
									Keep
								</Button>
							</div>
						) : (
							<div className="saved-design-actions">
								<TextLink
									href={designHref(design)}
									className="text-small"
									onClick={(e) => {
										e.preventDefault();
										onOpen(design);
									}}
								>
									Open
								</TextLink>
								<IconButton variant="bare" icon="trash" label={`Delete design ${design.code}`} onClick={() => setConfirming(design.id)} />
							</div>
						)}
					</li>
				))}
			</ul>
		</div>
	);
}
