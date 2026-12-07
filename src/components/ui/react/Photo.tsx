// React twin of ../Photo.astro — same classes; keep them in step.

interface Props {
	src: string;
	alt: string;
	width?: number;
	height?: number;
	loading?: 'lazy' | 'eager';
	className?: string;
}

export function Photo({ src, alt, width, height, loading = 'lazy', className }: Props) {
	if (!src) {
		// PLACEHOLDER: no photo yet (see src/data/image-credits.ts).
		return (
			<div className={['photo-placeholder', className].filter(Boolean).join(' ')} role="img" aria-label={alt} data-placeholder="photo">
				<span>Photo placeholder</span>
			</div>
		);
	}
	return <img src={src} alt={alt} width={width} height={height} loading={loading} decoding="async" className={className} />;
}
