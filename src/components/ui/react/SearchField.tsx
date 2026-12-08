// React twin of ../SearchField.astro — same classes; keep them in step.
// Submits on Enter or the button, never per keystroke. The × appears once there is text.
import { useEffect, useState } from 'react';
import { Icon } from './Icon';

interface Props {
	label: string;
	placeholder?: string;
	/** The applied search; the box follows it when it changes from outside. */
	value: string;
	onSearch?: (text: string) => void;
	className?: string;
}

export function SearchField({ label, placeholder = 'Search', value, onSearch, className }: Props) {
	const [text, setText] = useState(value);
	useEffect(() => setText(value), [value]);
	return (
		<form
			className={['search-field', className].filter(Boolean).join(' ')}
			role="search"
			onSubmit={(e) => {
				e.preventDefault();
				onSearch?.(text.trim());
			}}
		>
			<div className="field search-field-box">
				<input
					className="field-input search-field-input"
					type="search"
					name="q"
					value={text}
					placeholder={placeholder}
					aria-label={label}
					maxLength={100}
					onChange={(e) => setText(e.target.value)}
				/>
				{text && (
					<button
						type="button"
						className="field-action"
						aria-label="Clear search"
						onClick={() => {
							setText('');
							if (value) onSearch?.('');
						}}
					>
						<Icon name="x" size={20} />
					</button>
				)}
			</div>
			<button className="icon-btn icon-btn-solid search-field-submit" type="submit" aria-label="Search">
				<Icon name="search" size={20} />
			</button>
		</form>
	);
}
