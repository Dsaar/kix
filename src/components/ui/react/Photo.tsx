// React twin of ../Photo.astro — same classes; keep them in step.
// Plan 11: one retry after a failed load. Wix's image service can fail the first request for an image
// size it hasn't made yet (Chrome then blocks it as ERR_BLOCKED_BY_ORB); a second request, a moment
// later and with a fresh URL so the failed response isn't reused, gets the made image.
import { useEffect, useState } from 'react';

interface Props {
	src: string;
	alt: string;
	width?: number;
	height?: number;
	loading?: 'lazy' | 'eager';
	className?: string;
}

const RETRY_MS = 1500;

export function Photo({ src, alt, width, height, loading = 'lazy', className }: Props) {
	const [attempt, setAttempt] = useState(0);
	useEffect(() => setAttempt(0), [src]);
	if (!src) {
		// PLACEHOLDER: no photo yet (see src/data/image-credits.ts).
		return (
			<div className={['photo-placeholder', className].filter(Boolean).join(' ')} role="img" aria-label={alt} data-placeholder="photo">
				<span>Photo placeholder</span>
			</div>
		);
	}
	const url = attempt === 0 ? src : `${src}${src.includes('?') ? '&' : '?'}retry=${attempt}`;
	return (
		<img
			src={url}
			alt={alt}
			width={width}
			height={height}
			loading={loading}
			decoding="async"
			className={className}
			onError={() => {
				if (attempt === 0) setTimeout(() => setAttempt(1), RETRY_MS);
			}}
		/>
	);
}
