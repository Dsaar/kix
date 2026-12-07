// React twin of ../RangeSlider.astro — same classes; keep them in step.
// The handles move freely while dragged (local state); onCommit fires once per pick, on the
// native `change` event (pointer released, or a key press), never per step (AGENTS.md gotcha).
import { useEffect, useRef, useState, type CSSProperties } from 'react';

interface Props {
	label: string;
	min: number;
	max: number;
	step?: number;
	/** The committed selection; the handles follow it when it changes from outside. */
	value: [number, number];
	prefix?: string;
	onCommit?: (value: [number, number]) => void;
	disabled?: boolean;
	className?: string;
}

export function RangeSlider({ label, min, max, step = 1, value, prefix = '', onCommit, disabled, className }: Props) {
	const [draft, setDraft] = useState<[number, number]>(value);
	const draftRef = useRef(draft);
	draftRef.current = draft;
	const commitRef = useRef(onCommit);
	commitRef.current = onCommit;
	const loRef = useRef<HTMLInputElement>(null);
	const hiRef = useRef<HTMLInputElement>(null);

	// A new committed value (URL, clear filters, a new category's bounds) resets the handles.
	useEffect(() => setDraft(value), [value[0], value[1]]);

	useEffect(() => {
		const commit = () => commitRef.current?.(draftRef.current);
		const inputs = [loRef.current, hiRef.current];
		inputs.forEach((input) => input?.addEventListener('change', commit));
		return () => inputs.forEach((input) => input?.removeEventListener('change', commit));
	}, []);

	const span = max - min || 1;
	const pct = (n: number) => `${((n - min) / span) * 100}%`;
	const style = { '--range-lo': pct(draft[0]), '--range-hi': pct(draft[1]) } as CSSProperties;
	const move = (which: 0 | 1, raw: string) => {
		const n = Number(raw);
		setDraft(([lo, hi]) => {
			const next: [number, number] = which === 0 ? [Math.min(n, hi), hi] : [lo, Math.max(n, lo)];
			draftRef.current = next;
			return next;
		});
	};

	return (
		<div className={['range', className].filter(Boolean).join(' ')} role="group" aria-label={label} style={style} data-range>
			<div className="range-values" aria-hidden="true">
				<span className="range-value">{prefix}{draft[0]}</span>
				<span className="range-value">{prefix}{draft[1]}</span>
			</div>
			<div className="range-track">
				<input
					ref={loRef}
					className="range-input"
					type="range"
					min={min}
					max={max}
					step={step}
					value={draft[0]}
					disabled={disabled}
					style={{ zIndex: draft[0] > min + span / 2 ? 2 : undefined }}
					aria-label={`Minimum ${label.toLowerCase()}`}
					aria-valuetext={`${prefix}${draft[0]}`}
					onChange={(e) => move(0, e.target.value)}
				/>
				<input
					ref={hiRef}
					className="range-input"
					type="range"
					min={min}
					max={max}
					step={step}
					value={draft[1]}
					disabled={disabled}
					aria-label={`Maximum ${label.toLowerCase()}`}
					aria-valuetext={`${prefix}${draft[1]}`}
					onChange={(e) => move(1, e.target.value)}
				/>
			</div>
		</div>
	);
}
