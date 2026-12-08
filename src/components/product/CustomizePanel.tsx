// The shoe customizer's panel (plan 10), shown in the buy column while the 3D shoe shows. Pick a
// named part, then a color: this shoe's colors and the palette, or any color from the picker. It
// only reports picks; ProductView owns the design, the viewer colors and the cart.
import { useEffect, useRef, type ReactNode } from 'react';
import type { PaletteColor } from '../../data/customizer-palette';
import type { DesignColors, PartGroup } from '../../lib/design';
import { Button } from '../ui/react/Button';
import { ChoiceChips } from '../ui/react/ChoiceChips';
import { ColorSelector } from '../ui/react/ColorSelector';
import { IconButton } from '../ui/react/IconButton';

interface Props {
	groups: PartGroup[];
	/** Every part's current color (the design, or the colorway before any change). */
	colors: DesignColors;
	activePart: string;
	onActivePart: (label: string) => void;
	swatches: PaletteColor[];
	/** Live preview from the color picker; null ends it. */
	onPreview: (hex: string | null) => void;
	onCommit: (hex: string) => void;
	canReset: boolean;
	onReset: () => void;
	onClose: () => void;
	note: string | null;
	/** Beside Reset: Save design (signed in) or the sign-in link. */
	action?: ReactNode;
	/** Under the actions: the saved designs list and save status. */
	children?: ReactNode;
}

export const CUSTOMIZE_PANEL_ID = 'customize-panel';

export function CustomizePanel({ groups, colors, activePart, onActivePart, swatches, onPreview, onCommit, canReset, onReset, onClose, note, action, children }: Props) {
	const ref = useRef<HTMLElement>(null);
	// Opening moves focus to the checked part.
	useEffect(() => {
		ref.current?.querySelector<HTMLInputElement>('.choice-chips input:checked')?.focus();
	}, []);

	const hex = colors[activePart] ?? '#FFFFFF';
	const named = swatches.find((s) => s.hex === hex);
	return (
		<section ref={ref} id={CUSTOMIZE_PANEL_ID} className="customize-panel" aria-labelledby="customize-title">
			<div className="customize-head">
				<h2 id="customize-title" className="font-condensed text-title font-bold uppercase">
					Customize
				</h2>
				<IconButton variant="bare" icon="x" label="Close customize" onClick={onClose} />
			</div>
			<div className="customize-field">
				<p className="text-small font-medium">Part</p>
				<ChoiceChips
					name="customize-part"
					label="Part"
					items={groups.map((g) => ({ value: g.label, label: g.label, dot: colors[g.label] }))}
					value={activePart}
					onChange={onActivePart}
				/>
			</div>
			<div className="customize-field">
				<p className="text-small">
					<span className="font-medium">Color for {activePart}:</span> <span className="text-muted-foreground">{named?.name ?? hex}</span>
				</p>
				<ColorSelector
					name="customize-color"
					option={{
						name: `Color for ${activePart}`,
						choices: swatches.map((s) => ({ choiceId: s.hex, name: s.name, colorCode: s.hex, inStock: true })),
					}}
					value={named ? hex : ''}
					onChange={(picked) => onCommit(picked)}
					anyColor={{ label: 'More colors', value: hex, checked: !named, onInput: onPreview, onCommit }}
				/>
			</div>
			{note && (
				<p className="text-small text-muted-foreground" role="status">
					{note}
				</p>
			)}
			<div className="customize-actions">
				<Button variant="outline" size="sm" icon="rotate-ccw" onClick={onReset} disabled={!canReset}>
					Reset
				</Button>
				{action}
			</div>
			{children}
		</section>
	);
}
