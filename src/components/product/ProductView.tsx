// Product page island (plan 08; 3D view, plan 09): gallery, buy column, About This Product and Product Details, on
// the kit's useProductDetail. Selection, variant resolution, canAdd and the add itself all go
// through the hook; this file only decides how they look. Rendered on the server too (client:load
// SSRs), so nothing in the render path may throw.
import { Suspense, lazy, useEffect, useMemo, useRef, useState } from 'react';
import { useProductDetail } from '../../hooks/storefront/useProductDetail';
import type { Viewer3dFailure } from '../../scripts/analytics';
import type { ProductPageView } from '../../server/product-data';
import type { ProductModel } from '../../server/product-model';
import type { ProductDetail } from '../../wix/storefront/types';
import { Alert } from '../ui/react/Alert';
import { Badge } from '../ui/react/Badge';
import { Button } from '../ui/react/Button';
import { ColorSelector } from '../ui/react/ColorSelector';
import { Icon } from '../ui/react/Icon';
import { IconButton } from '../ui/react/IconButton';
import { SizeSelector } from '../ui/react/SizeSelector';
import { ThumbnailStrip, type ThumbItem } from '../ui/react/ThumbnailStrip';
import { useProduct3dTracking } from './useProduct3dTracking';
import { useProductTracking } from './useProductTracking';
import { Viewer3dBoundary } from './Viewer3dBoundary';

interface Props {
	product: ProductDetail;
	view: ProductPageView;
	/** The 3D model row (plan 09); null when the product has none. */
	model: ProductModel | null;
}

const NO_3D = "3D view isn't available for this shoe";

// three.js loads only when a shopper opens the 3D view, and never in the server build.
// Both the import and the lazy component sit behind the SSR flag, so the server build drops the chunk.
type ViewerModule = typeof import('./ShoeViewer');
const loadViewer: () => Promise<ViewerModule> = import.meta.env.SSR
	? () => Promise.reject(new Error('The 3D view is browser-only'))
	: () => import('./ShoeViewer');
const ShoeViewer = import.meta.env.SSR ? null : lazy(loadViewer);

type StageMode = 'photos' | 'loading' | '3d';

/** One plain line per fallback; the photos always come back. */
const FAILURE_COPY: Record<Viewer3dFailure, string> = {
	webgl_unavailable: '3D view needs WebGL, which this browser has turned off. Here are the photos.',
	load_failed: "We couldn't load the 3D view. Here are the photos.",
	context_lost: '3D view stopped. Here are the photos.',
	render_error: "We couldn't load the 3D view. Here are the photos.",
};

let webglChecked: boolean | null = null;
/** A throwaway context, released at once; the answer is cached for the page. */
function hasWebGL(): boolean {
	if (webglChecked !== null) return webglChecked;
	try {
		const canvas = document.createElement('canvas');
		const gl = (canvas.getContext('webgl2') ?? canvas.getContext('webgl')) as WebGLRenderingContext | null;
		gl?.getExtension('WEBGL_lose_context')?.loseContext();
		webglChecked = gl !== null;
	} catch {
		webglChecked = false;
	}
	return webglChecked;
}

/** What a thrown viewer error means: its code chunk failed, WebGL couldn't start, or a render bug. */
function failureOf(error: unknown): Viewer3dFailure {
	const message = error instanceof Error ? error.message : String(error);
	if (/dynamically imported module|importing a module script|module script failed|loading chunk/i.test(message)) return 'load_failed';
	if (/webgl/i.test(message) && /context/i.test(message)) return 'webgl_unavailable';
	return 'render_error';
}

/** Same media file regardless of the size/crop part of a Wix static URL. */
const mediaKey = (url: string) => url.split('/v1/')[0];
const amount = (price: string | null) => (price ? Number(price.replace(/[^0-9.]/g, '')) : NaN);
const shown = (price: string | null) => price?.replace(/\.00(?!\d)/, '') ?? '';
/** The kit's refusals are buyer copy ("This item isn't available right now…"); a transport failure isn't. */
const TECHNICAL_ERROR = /system error|failed to fetch|network|\{\}/i;
const addErrorText = (message: string) =>
	TECHNICAL_ERROR.test(message) ? "We couldn't add this to your bag. Check your connection and try again." : message;

/** The color choice whose photo is the gallery's main image: the colorway the page opens on. */
function mainColorway(product: ProductDetail): string | null {
	const color = product.options.find((o) => o.isColor);
	if (!color) return null;
	const main = product.gallery[0] ? mediaKey(product.gallery[0]) : null;
	return (color.choices.find((c) => c.imageUrl && mediaKey(c.imageUrl) === main) ?? color.choices[0])?.choiceId ?? null;
}

export default function ProductView({ product, view, model }: Props) {
	const d = useProductDetail({ initial: product });
	const p = d.product ?? product;
	const colorGroup = d.optionGroups.find((g) => g.isColor) ?? null;
	const sizeGroups = d.optionGroups.filter((g) => !g.isColor);
	const defaultColorId = useMemo(() => mainColorway(product), [product]);
	const pickedColor = colorGroup?.choices.find((c) => c.selected) ?? colorGroup?.choices.find((c) => c.choiceId === defaultColorId) ?? null;

	// Gallery: null follows the selection (the picked color's photo); a number is a photo the shopper chose.
	const [photoIndex, setPhotoIndex] = useState<number | null>(null);
	const [guide, setGuide] = useState(false);
	const [added, setAdded] = useState(false);
	const dialogRef = useRef<HTMLDialogElement>(null);
	const openerRef = useRef<HTMLElement | null>(null);
	const sizesRef = useRef<HTMLDivElement>(null);
	const tracking = useProductTracking(p, view);
	const tracking3d = useProduct3dTracking(p, view);

	// 3D view (plan 09): shown in the photo tile; the photo stays underneath until the first frame.
	const [mode, setMode] = useState<StageMode>('photos');
	const [failure, setFailure] = useState<Viewer3dFailure | null>(null);
	const [webglOff, setWebglOff] = useState(false);
	const [turn, setTurn] = useState(0);
	/** Remounts the viewer (and its boundary) on each open, so a retry starts clean. */
	const [attempt, setAttempt] = useState(0);
	const can3d = model !== null && !webglOff;

	// The page opens on the colorway in the main photo (rendered checked on the server too).
	useEffect(() => {
		if (colorGroup && defaultColorId && !colorGroup.choices.some((c) => c.selected)) d.selectOption(colorGroup.id, defaultColorId);
		// eslint-disable-next-line react-hooks/exhaustive-deps
	}, []);

	const gallery = p.gallery;
	const followIndex = d.imageUrl ? gallery.findIndex((u) => mediaKey(u) === mediaKey(d.imageUrl!)) : -1;
	const currentIndex = photoIndex ?? (followIndex >= 0 ? followIndex : 0);
	const shownUrl = photoIndex === null && d.imageUrl && followIndex < 0 ? d.imageUrl : gallery[currentIndex] ?? p.imageUrl;
	const colorOf = (url: string) => colorGroup?.choices.find((c) => c.imageUrl && mediaKey(c.imageUrl) === mediaKey(url))?.name ?? null;
	const shownColor = shownUrl ? colorOf(shownUrl) : null;
	const photoAlt = shownColor ? `${p.name} in ${shownColor}` : p.name;

	const note3d = !model ? NO_3D : webglOff ? FAILURE_COPY.webgl_unavailable : undefined;
	const thumbs: ThumbItem[] = [
		...gallery.map((url, i) => ({ key: String(i), label: colorOf(url) ?? `Photo ${i + 1} of ${gallery.length}`, imageUrl: url })),
		{ key: '3d', label: '3D View', icon: 'box' as const, disabled: !can3d, note: note3d },
	];
	const step = (by: number) => setPhotoIndex((currentIndex + by + gallery.length) % gallery.length);
	const pickedName = pickedColor?.name ?? null;

	function open3d(source: 'button' | 'thumbnail') {
		if (!model || mode !== 'photos') return;
		setFailure(null);
		if (!hasWebGL()) {
			setWebglOff(true);
			setFailure('webgl_unavailable');
			tracking3d.failed('webgl_unavailable', pickedName);
			return;
		}
		tracking3d.opened(source, pickedName);
		setTurn(0);
		setAttempt((n) => n + 1);
		setMode('loading');
	}

	function turnShoe(by: number) {
		setTurn((t) => t + by);
		tracking3d.interacted('arrow');
	}

	/** Start fetching the viewer's code (not the model) when the shopper reaches for 3D. */
	function prefetchViewer() {
		if (can3d) loadViewer().catch(() => {});
	}

	function close3d(via: 'button' | 'thumbnail') {
		if (mode === 'photos') return;
		tracking3d.closed(via);
		setMode('photos');
	}

	function fail3d(reason: Viewer3dFailure, error: unknown) {
		tracking3d.failed(reason, pickedName, error);
		if (reason === 'webgl_unavailable') setWebglOff(true);
		setFailure(reason);
		setMode('photos');
	}

	const compare = d.compareAtPrice;
	const ratio = compare ? amount(d.price) / amount(compare) : NaN;
	const percentOff = Number.isFinite(ratio) ? Math.round((1 - ratio) * 100) : 0;

	const details = [
		['Colorway', pickedColor?.name ?? ''],
		['Material', view.material],
		['Product Care', view.care],
		['SKU', d.variant?.sku ?? ''],
	].filter(([, value]) => value);

	function pick(optionId: string, choiceId: string, isColor: boolean) {
		if (isColor) setPhotoIndex(null);
		if (isColor && mode === '3d' && choiceId !== pickedColor?.choiceId)
			tracking3d.colorChanged(colorGroup?.choices.find((c) => c.choiceId === choiceId)?.name ?? null);
		setAdded(false);
		setGuide(false);
		d.selectOption(optionId, choiceId);
	}

	async function addToCart() {
		setAdded(false);
		if (!d.canAdd) {
			setGuide(true);
			if (d.blockedReason?.startsWith('Choose')) sizesRef.current?.querySelector<HTMLInputElement>('input:not(:disabled)')?.focus();
			return;
		}
		setGuide(false);
		try {
			await d.add();
			setAdded(true);
			tracking.added(d, tracking3d.wasShown());
		} catch {
			// The hook recorded d.error; the Alert below shows it.
		}
	}

	function openFullscreen() {
		openerRef.current = document.activeElement instanceof HTMLElement ? document.activeElement : null;
		dialogRef.current?.showModal();
	}

	return (
		<div className="product-view">
			<section className="product-top" aria-label={p.name}>
				<div className="product-gallery">
					<ThumbnailStrip
						name="product-photo"
						label="Product photos"
						items={thumbs}
						value={mode === 'photos' ? String(currentIndex) : '3d'}
						onChange={(key) => {
							if (key === '3d') return open3d('thumbnail');
							close3d('thumbnail');
							setPhotoIndex(Number(key));
						}}
						orientation="vertical"
						className="product-thumbs"
					/>
					<div className="product-stage tile-cream" data-mode={mode}>
						{shownUrl ? (
							<img className="product-stage-photo" src={shownUrl} alt={photoAlt} width={1024} height={1024} fetchPriority="high" />
						) : (
							// PLACEHOLDER: the product has no photo in Wix.
							<div className="photo-placeholder product-stage-photo" role="img" aria-label={p.name} data-placeholder="photo">
								<span>Photo placeholder</span>
							</div>
						)}
						{model && ShoeViewer && mode !== 'photos' && (
							<div
								className="product-stage-viewer"
								role="img"
								aria-label={`3D view of ${p.name}${pickedName ? ` in ${pickedName}` : ''}. Drag to spin, or use the arrows.`}
							>
								<Viewer3dBoundary key={attempt} onError={(error) => fail3d(failureOf(error), error)}>
									<Suspense fallback={null}>
										<ShoeViewer
											model={model}
											choiceId={pickedColor?.choiceId ?? null}
											turn={turn}
											onReady={() => {
												setMode('3d');
												tracking3d.loaded(pickedName);
											}}
											onInteract={(kind) => tracking3d.interacted(kind)}
											onFail={fail3d}
										/>
									</Suspense>
								</Viewer3dBoundary>
							</div>
						)}
						{shownUrl && mode === 'photos' && (
							<IconButton variant="bare" icon="maximize" label="View photo full screen" className="product-stage-fullscreen" onClick={openFullscreen} />
						)}
						{mode === 'photos' && gallery.length > 1 && (
							<>
								<IconButton variant="round" icon="chevron-left" label="Previous photo" className="product-stage-prev" onClick={() => step(-1)} />
								<IconButton variant="round" icon="chevron-right" label="Next photo" className="product-stage-next" onClick={() => step(1)} />
							</>
						)}
						{mode === '3d' && (
							<>
								<IconButton variant="round" icon="chevron-left" label="Turn shoe left" className="product-stage-prev" onClick={() => turnShoe(-1)} />
								<IconButton variant="round" icon="chevron-right" label="Turn shoe right" className="product-stage-next" onClick={() => turnShoe(1)} />
							</>
						)}
						<Button
							variant="secondary"
							size="sm"
							icon={mode === '3d' ? 'image' : 'box'}
							loading={mode === 'loading'}
							pill
							className="product-stage-3d"
							disabled={!can3d}
							title={note3d}
							aria-pressed={can3d ? mode !== 'photos' : undefined}
							aria-describedby={note3d ? 'product-3d-note' : undefined}
							onPointerEnter={prefetchViewer}
							onFocus={prefetchViewer}
							onClick={() => (mode === 'photos' ? open3d('button') : close3d('button'))}
						>
							{mode === 'loading' ? 'Loading 3D…' : mode === '3d' ? 'Photos' : '3D'}
						</Button>
						{note3d && (
							<span id="product-3d-note" className="sr-only">
								{note3d}
							</span>
						)}
						{failure && (
							<p className="product-3d-note text-caption" role="status">
								{FAILURE_COPY[failure]}
							</p>
						)}
					</div>
				</div>

				<div className="product-buy">
					{view.genderLabel && <p className="text-caption font-medium">{view.genderLabel}</p>}
					<h1 className="product-title font-condensed text-h2 font-bold uppercase">{p.name}</h1>
					<p className="product-price">
						<span className="font-condensed text-h3 font-bold">{shown(d.price)}</span>
						{compare && (
							<s className="font-condensed text-price text-muted-foreground">
								<span className="sr-only">Was </span>
								{shown(compare)}
							</s>
						)}
						{compare && percentOff > 0 && <Badge tone="sale">{percentOff}% OFF</Badge>}
					</p>
					{view.summaryHtml && (
						<div className="product-summary text-small text-muted-foreground" dangerouslySetInnerHTML={{ __html: view.summaryHtml }} />
					)}

					{colorGroup && (
						<div className="product-option">
							<p className="text-small" id="product-color-label">
								<span className="font-medium">{colorGroup.name}:</span>{' '}
								<span className="text-muted-foreground">{pickedColor?.name}</span>
							</p>
							<ColorSelector
								name="product-color"
								option={colorGroup}
								value={pickedColor?.choiceId}
								onChange={(id) => pick(colorGroup.id, id, true)}
							/>
						</div>
					)}

					{sizeGroups.map((group, i) => (
						<div className="product-option" key={group.id} ref={i === 0 ? sizesRef : undefined}>
							<p className="text-small font-medium">{group.name}</p>
							{guide && i === 0 && d.blockedReason && (
								<p className="product-guidance text-small" role="status">
									{d.blockedReason}
								</p>
							)}
							<SizeSelector
								name={`product-${group.key || group.id}`}
								option={group}
								value={group.choices.find((c) => c.selected)?.choiceId}
								onChange={(id) => pick(group.id, id, false)}
							/>
						</div>
					))}
					{guide && sizeGroups.length === 0 && d.blockedReason && (
						<p className="product-guidance text-small" role="status">
							{d.blockedReason}
						</p>
					)}

					<Button icon="shopping-bag" block className="product-add" onClick={addToCart} disabled={d.adding}>
						{d.adding ? 'Adding…' : d.isPreorder ? 'Pre-order' : 'Add to Cart'}
					</Button>
					{d.isPreorder && d.preorderMessage && <p className="text-small text-muted-foreground">{d.preorderMessage}</p>}
					{added && (
						<p className="product-added text-small font-medium" role="status">
							<Icon name="check" size={16} />
							Added to your bag.
						</p>
					)}
					{d.error && <Alert variant="error" message={addErrorText(d.error)} />}
				</div>
			</section>

			{(view.aboutHtml || view.features.length > 0) && (
				<section className="product-band product-about" aria-labelledby="product-about-title">
					<div className="product-band-main">
						<h2 id="product-about-title" className="font-condensed text-h3 font-bold">
							About This Product
						</h2>
						{view.aboutHtml && (
							<div className="product-prose text-small text-muted-foreground" dangerouslySetInnerHTML={{ __html: view.aboutHtml }} />
						)}
					</div>
					{view.features.length > 0 && (
						<ul className="product-band-side product-features text-small text-muted-foreground" aria-label="Features">
							{view.features.map((feature) => (
								<li key={feature}>
									<Icon name="check" size={20} className="product-feature-icon" />
									{feature}
								</li>
							))}
						</ul>
					)}
				</section>
			)}

			{details.length > 0 && (
				<section className="product-band product-details" aria-labelledby="product-details-title">
					<div className="product-band-main">
						<h2 id="product-details-title" className="font-condensed text-h3 font-bold">
							Product Details
						</h2>
						<dl className="product-details-table text-small">
							{details.map(([label, value]) => (
								<div key={label}>
									<dt>{label}</dt>
									<dd className="text-muted-foreground">{value}</dd>
								</div>
							))}
						</dl>
					</div>
				</section>
			)}

			<dialog
				ref={dialogRef}
				className="product-lightbox"
				aria-label={photoAlt}
				onClose={() => openerRef.current?.focus()}
				onClick={(e) => {
					if (e.target === e.currentTarget) dialogRef.current?.close();
				}}
			>
				{shownUrl && <img className="product-lightbox-photo" src={shownUrl} alt={photoAlt} width={1024} height={1024} />}
				<IconButton variant="round" icon="x" label="Close full screen" className="product-lightbox-close" onClick={() => dialogRef.current?.close()} />
			</dialog>
		</div>
	);
}
