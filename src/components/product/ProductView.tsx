// Product page island (plan 08; 3D view, plan 09; customizer, plan 10): gallery, buy column, About This Product and Product Details, on
// the kit's useProductDetail. Selection, variant resolution, canAdd and the add itself all go
// through the hook; this file only decides how they look. Rendered on the server too (client:load
// SSRs), so nothing in the render path may throw.
import { Suspense, lazy, useEffect, useMemo, useRef, useState } from 'react';
import { CUSTOMIZER_PALETTE, type PaletteColor } from '../../data/customizer-palette';
import { useProductDetail } from '../../hooks/storefront/useProductDetail';
import {
	DESIGN_FIELD,
	designCode,
	designParts,
	equalShares,
	fitDesign,
	isChanged,
	lineText,
	partGroups,
	pieGradient,
	pieStops,
	readDraft,
	startColors,
	type Design,
	type DesignColors,
	type PartInfo,
	type SavedDesign,
} from '../../lib/design';
import type { MemberState } from '../../wix/members/member-store';
import type { Viewer3dFailure } from '../../scripts/analytics';
import type { ProductPageView } from '../../server/product-data';
import type { ProductModel } from '../../server/product-model';
import type { ProductDetail } from '../../wix/storefront/types';
import { Alert } from '../ui/react/Alert';
import { Badge } from '../ui/react/Badge';
import { Button } from '../ui/react/Button';
import { CUSTOM_SWATCH, ColorSelector } from '../ui/react/ColorSelector';
import { Icon } from '../ui/react/Icon';
import { IconButton } from '../ui/react/IconButton';
import { SizeSelector } from '../ui/react/SizeSelector';
import { ThumbnailStrip, type ThumbItem } from '../ui/react/ThumbnailStrip';
import { TextLink } from '../ui/react/TextLink';
import { CUSTOMIZE_PANEL_ID, CustomizePanel } from './CustomizePanel';
import { SavedDesignsList } from './SavedDesignsList';
import { designCounts, useCustomizeTracking } from './useCustomizeTracking';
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

// Saved designs and the member session load only when needed (the panel opens, a design link
// arrives), so @wix/data and @wix/members stay out of the page's first load.
const loadSaved = () => import('../../lib/saved-designs');
const loadMembers = () => import('../../wix/members/member-store');

/** The guest's draft design, kept through sign-in (per tab). */
const draftKey = (productId: string) => `kix-design:${productId}`;
function saveDraft(productId: string, design: Design | null) {
	try {
		if (design) sessionStorage.setItem(draftKey(productId), JSON.stringify(design));
		else sessionStorage.removeItem(draftKey(productId));
	} catch {
		// Storage off (private mode): the design just isn't kept.
	}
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
	const [added, setAdded] = useState(false);
	const dialogRef = useRef<HTMLDialogElement>(null);
	const openerRef = useRef<HTMLElement | null>(null);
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

	// Customizer (plan 10): a design is one color per named part, started from a colorway.
	const groups = useMemo(() => (model ? partGroups(model) : []), [model]);
	/** Measured by the viewer on its first load: surface shares and the model's own colors. */
	const [parts, setParts] = useState<PartInfo[] | null>(null);
	const [design, setDesign] = useState<Design | null>(null);
	/** Shares from a saved design, until the viewer measures the model. */
	const [savedShares, setSavedShares] = useState<Record<string, number> | null>(null);
	/** The custom circle is checked (the design shows and goes in the bag). */
	const [customOn, setCustomOn] = useState(false);
	const [panelOpen, setPanelOpen] = useState(false);
	const [activePart, setActivePart] = useState(groups[0]?.label ?? '');
	const [preview, setPreview] = useState<{ label: string; hex: string } | null>(null);
	const [designNote, setDesignNote] = useState<string | null>(null);
	const originals = useMemo(() => Object.fromEntries((parts ?? []).map((part) => [part.label, part.originalHex])), [parts]);
	const shares = useMemo(
		() => (parts ? Object.fromEntries(parts.map((part) => [part.label, part.share])) : savedShares ?? equalShares(groups)),
		[parts, savedShares, groups],
	);
	const customActive = customOn && design !== null;
	const colorOption = product.options.find((o) => o.isColor) ?? null;
	/** This shoe's colorway hexes first, then the palette. */
	const swatches = useMemo<PaletteColor[]>(() => {
		if (!model) return [];
		const list: PaletteColor[] = [];
		const seen = new Set<string>();
		for (const preset of model.presets) {
			const colorway = colorOption?.choices.find((c) => c.choiceId === preset.choiceId)?.name ?? '';
			for (const [zone, value] of Object.entries(preset.zones)) {
				const hex = value.toUpperCase();
				if (seen.has(hex)) continue;
				seen.add(hex);
				list.push({ hex, name: CUSTOMIZER_PALETTE.find((c) => c.hex === hex)?.name ?? `${colorway} ${zone}`.trim() });
			}
		}
		for (const color of CUSTOMIZER_PALETTE) if (!seen.has(color.hex)) list.push(color);
		return list;
	}, [model, colorOption]);
	const designModifier = p.modifiers.find((m) => m.type === 'text' && (m.name === DESIGN_FIELD || m.title === DESIGN_FIELD)) ?? null;
	const code = customActive ? designCode(p.id, groups, design.colors) : null;
	const customizeTracking = useCustomizeTracking(p, view);

	// Saved designs (plan 10): the member is read only when the panel opens or a design link arrives.
	const designParam = useMemo(() => (typeof window === 'undefined' ? null : new URLSearchParams(window.location.search).get('design')), []);
	const [memberState, setMemberState] = useState<MemberState | null>(null);
	const needMember = panelOpen || designParam !== null;
	useEffect(() => {
		if (!needMember) return;
		let live = true;
		let unsubscribe = () => {};
		loadMembers()
			.then((store) => {
				if (!live) return;
				setMemberState(store.getMemberState());
				unsubscribe = store.subscribeMember(setMemberState);
			})
			.catch(() => {
				// The chunk failed (offline): treat as signed out; Save shows the sign-in link.
				if (live) setMemberState({ member: null, loggedIn: false, loading: false, error: null });
			});
		return () => {
			live = false;
			unsubscribe();
		};
	}, [needMember]);
	const memberLoading = !memberState || memberState.loading;
	const memberId = memberState?.member?.id ?? null;
	const [savedList, setSavedList] = useState<SavedDesign[]>([]);
	const [saving, setSaving] = useState(false);
	const [saveStatus, setSaveStatus] = useState<string | null>(null);
	const [saveError, setSaveError] = useState<string | null>(null);
	const [deleting, setDeleting] = useState<string | null>(null);
	const [linkNote, setLinkNote] = useState<{ kind: 'signin' | 'error'; returnTo: string } | null>(null);
	const openPanelOnReady = useRef(false);
	const linkHandled = useRef(false);
	const listRev = useRef(0);

	// The page opens on the colorway in the main photo (rendered checked on the server too).
	useEffect(() => {
		if (colorGroup && defaultColorId && !colorGroup.choices.some((c) => c.selected)) d.selectOption(colorGroup.id, defaultColorId);
		// A guest's draft (kept through sign-in) brings the custom circle back, checked.
		if (model && colorGroup) {
			let raw: string | null = null;
			try {
				raw = sessionStorage.getItem(draftKey(p.id));
			} catch {}
			const draft = readDraft(raw, model, colorGroup.choices.map((c) => c.choiceId));
			if (draft) restoreDesign({ baseChoiceId: draft.baseChoiceId, colors: { ...startColors(model, draft.baseChoiceId, {}), ...draft.colors } });
		}
		// eslint-disable-next-line react-hooks/exhaustive-deps
	}, []);

	/** Show a design: its colorway picked underneath (the variant), the circle checked. */
	function restoreDesign(next: Design, savedPartShares?: Record<string, number>) {
		setDesign(next);
		setCustomOn(true);
		setPhotoIndex(null);
		if (savedPartShares) setSavedShares(savedPartShares);
		if (colorGroup) d.selectOption(colorGroup.id, next.baseChoiceId);
	}

	/** The viewer measured the model: fill parts a draft or saved design didn't name. */
	function onParts(measured: PartInfo[]) {
		setParts(measured);
		if (!model) return;
		const own = Object.fromEntries(measured.map((part) => [part.label, part.originalHex]));
		setDesign((prev) => (prev ? { ...prev, colors: { ...startColors(model, prev.baseChoiceId, own), ...prev.colors } } : prev));
	}

	/** Each part's color right now: the design's, or the picked colorway's. */
	const currentColors: DesignColors = customActive ? design.colors : model ? startColors(model, pickedColor?.choiceId ?? null, originals) : {};
	const viewerColors: DesignColors | null =
		customActive || preview ? { ...currentColors, ...(preview ? { [preview.label]: preview.hex } : {}) } : null;

	/** A color picked for a part: start (or continue) the design; back to the colorway drops it. */
	function colorPart(label: string, hex: string) {
		setPreview(null);
		if (!model) return;
		const from = customActive ? design.baseChoiceId : pickedColor?.choiceId ?? null;
		if (!from) return;
		const start = startColors(model, from, originals);
		const colors = { ...(customActive ? design.colors : start), [label]: hex.toUpperCase() };
		setAdded(false);
		if (!isChanged(colors, start)) {
			if (customActive) {
				setDesign(null);
				setCustomOn(false);
				saveDraft(p.id, null);
			}
			return;
		}
		if (!customActive && design) setDesignNote(`Started a new design from ${pickedColor?.name ?? 'this colorway'}.`);
		else setDesignNote(null);
setSaveStatus(null);
const next = { baseChoiceId: from, colors };
		setDesign(next);
		setCustomOn(true);
		saveDraft(p.id, next);
	}

	function resetDesign() {
		setDesign(null);
		setCustomOn(false);
		setPreview(null);
		setDesignNote(null);
		setSavedShares(null);
		saveDraft(p.id, null);
	}

	function openCustomize() {
		if (!model) return;
		if (!groups.some((g) => g.label === activePart)) setActivePart(groups[0]?.label ?? '');
		setSaveStatus(null);
		setSaveError(null);
		setPanelOpen(true);
		customizeTracking.opened(customActive ? colorOption?.choices.find((c) => c.choiceId === design.baseChoiceId)?.name ?? null : pickedName);
	}

	/** The design's counts against its colorway (analytics: never the colors). */
	function counts() {
		if (!model) return { parts_changed: 0, colors_used: 0 };
		const from = design?.baseChoiceId ?? pickedColor?.choiceId ?? null;
		return designCounts(design?.colors ?? null, startColors(model, from, originals));
	}

	function closeCustomize() {
		if (!panelOpen) return;
		setPanelOpen(false);
		setPreview(null);
		customizeTracking.closed(counts());
	}

	// "Your designs": this shoe's, when the panel opens for a member.
	useEffect(() => {
		if (!panelOpen || !memberId) return;
		const rev = ++listRev.current;
		loadSaved()
			.then((api) => api.listMyDesigns(memberId, { productId: p.id, limit: 12 }))
			.then((list) => {
				if (rev === listRev.current) setSavedList(list);
			})
			.catch((error) => {
				if (rev !== listRev.current) return;
				setSaveError("We couldn't load your designs. Close and open Customize to try again.");
				customizeTracking.failed('list_failed', error);
			});
		// eslint-disable-next-line react-hooks/exhaustive-deps
	}, [panelOpen, memberId]);

	async function saveCurrent() {
		if (!design || !memberId || !model) return;
		setSaving(true);
		setSaveStatus(null);
		setSaveError(null);
		try {
			const api = await loadSaved();
			const result = await api.saveMyDesign(memberId, {
				productId: p.id,
				productSlug: p.slug,
				productName: p.name,
				baseChoiceId: design.baseChoiceId,
				baseColorName: colorOption?.choices.find((c) => c.choiceId === design.baseChoiceId)?.name ?? '',
				code: designCode(p.id, groups, design.colors),
				parts: designParts(groups, design.colors, shares),
			});
			if (result.status === 'saved') {
				listRev.current++;
				setSavedList((list) => [result.design, ...list.filter((d) => d.id !== result.design.id)].slice(0, 12));
				setSaveStatus('Saved to your account.');
				customizeTracking.saved(counts());
			} else if (result.status === 'duplicate') setSaveStatus('Already in your designs.');
			else setSaveStatus("You've saved 50 designs. Delete one to save another.");
		} catch (error) {
			setSaveError("We couldn't save your design. Try again.");
			customizeTracking.failed('save_failed', error);
		} finally {
			setSaving(false);
		}
	}

	async function deleteSaved(saved: SavedDesign) {
		if (!memberId) return;
		setDeleting(saved.id);
		setSaveError(null);
		try {
			const removed = await (await loadSaved()).deleteMyDesign(memberId, saved.id);
			listRev.current++;
			setSavedList((list) => list.filter((d) => d.id !== saved.id));
			if (removed) customizeTracking.deleted();
		} catch (error) {
			setSaveError("We couldn't delete that design. Try again.");
			customizeTracking.failed('delete_failed', error);
		} finally {
			setDeleting(null);
		}
	}

	/** A saved design fitted to this model; false when it doesn't fit any more. */
	function showSaved(saved: SavedDesign): boolean {
		if (!model || !colorGroup) return false;
		const fit = fitDesign(saved, model, colorGroup.choices.map((c) => c.choiceId), originals);
		if (!fit) return false;
		restoreDesign(fit.design, fit.shares);
		saveDraft(p.id, fit.design);
		setSaveStatus(null);
		setDesignNote(fit.dropped.length ? 'Some parts of this design changed. Check the colors.' : null);
		return true;
	}

	function openSaved(saved: SavedDesign) {
		if (showSaved(saved)) customizeTracking.designOpened('panel');
		else setSaveError("We couldn't open that design.");
	}

	// A saved design's link (?design=<id>): as the member, restore it, open 3D, then the panel.
	useEffect(() => {
		if (!designParam || linkHandled.current || memberLoading || !model || !colorGroup) return;
		linkHandled.current = true;
		const returnTo = window.location.pathname + window.location.search;
		if (!memberId) {
			setLinkNote({ kind: 'signin', returnTo });
			return;
		}
		loadSaved()
			.then((api) => api.getMyDesign(memberId, designParam))
			.then((saved) => {
				if (!saved || !showSaved(saved)) {
					setLinkNote({ kind: 'error', returnTo });
					return;
				}
				customizeTracking.designOpened('link');
				openPanelOnReady.current = true;
				open3d('design_link');
			})
			.catch((error) => {
				setLinkNote({ kind: 'error', returnTo });
				customizeTracking.failed('open_failed', error);
			});
		// eslint-disable-next-line react-hooks/exhaustive-deps
	}, [designParam, memberLoading, memberId, model, colorGroup]);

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

	function open3d(source: 'button' | 'thumbnail' | 'design_link') {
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
		closeCustomize();
		tracking3d.closed(via);
		setMode('photos');
	}

	function fail3d(reason: Viewer3dFailure, error: unknown) {
		closeCustomize();
		tracking3d.failed(reason, pickedName, error);
		if (reason === 'webgl_unavailable') setWebglOff(true);
		setFailure(reason);
		setMode('photos');
	}

	const compare = d.compareAtPrice;
	const ratio = compare ? amount(d.price) / amount(compare) : NaN;
	const percentOff = Number.isFinite(ratio) ? Math.round((1 - ratio) * 100) : 0;

	const details = [
		['Colorway', customActive ? `Custom design ${code} (from ${pickedColor?.name ?? ''})` : pickedColor?.name ?? ''],
		['Material', view.material],
		['Product Care', view.care],
		['SKU', d.variant?.sku ?? ''],
	].filter(([, value]) => value);

	/** The color row: a colorway, or the custom circle (the design over its colorway). */
	function pickColor(choiceId: string) {
		if (!colorGroup) return;
		if (choiceId === CUSTOM_SWATCH) {
			if (!design) return;
			setAdded(false);
			restoreDesign(design);
			return;
		}
		setCustomOn(false);
		setPreview(null);
		pick(colorGroup.id, choiceId, true);
	}

	function pick(optionId: string, choiceId: string, isColor: boolean) {
		if (isColor) setPhotoIndex(null);
		if (isColor && mode === '3d' && choiceId !== pickedColor?.choiceId)
			tracking3d.colorChanged(colorGroup?.choices.find((c) => c.choiceId === choiceId)?.name ?? null);
		setAdded(false);
		d.selectOption(optionId, choiceId);
	}

	const customBlocked = customActive && !designModifier;
	/** Add to Cart is pressable only when the add can go through: a buyable variant, an orderable design, no add running. */
	const canAddNow = d.canAdd && !customBlocked && !d.adding;
	// Why the button is off. Sizes are named from our groups, not the hook's reason, so the server HTML
	// (before the main colorway is picked on hydration) doesn't flash "Choose Color and Size".
	const missingSizes = sizeGroups.filter((g) => !g.choices.some((c) => c.selected)).map((g) => g.name);
	const addHint = d.adding
		? null
		: customBlocked
			? "Custom designs can't be ordered for this shoe yet."
			: missingSizes.length > 0
				? `Choose ${missingSizes.join(' and ')}`
				: d.canAdd
					? null
					: d.blockedReason;

	async function addToCart() {
		if (!canAddNow) return;
		setAdded(false);
		// The design rides on the line as the "Design code" text; a colorway clears it.
		if (designModifier) d.setModifier(designModifier.key, customActive ? lineText(code!, groups, design.colors) : '');
		try {
			await d.add();
			setAdded(true);
			tracking.added(d, tracking3d.wasShown(), customActive);
		} catch {
			// The hook recorded d.error; the Alert below shows it.
		}
	}

	function openFullscreen() {
		openerRef.current = document.activeElement instanceof HTMLElement ? document.activeElement : null;
		dialogRef.current?.showModal();
	}

	return (
		<div className="product-view" data-customizing={panelOpen && mode === '3d' ? '' : undefined}>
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
								aria-label={`3D view of ${p.name}${customActive ? ' in your custom design' : pickedName ? ` in ${pickedName}` : ''}. Drag to spin, or use the arrows.`}
							>
								<Viewer3dBoundary key={attempt} onError={(error) => fail3d(failureOf(error), error)}>
									<Suspense fallback={null}>
										<ShoeViewer
											model={model}
											choiceId={pickedColor?.choiceId ?? null}
											colors={viewerColors}
											onParts={onParts}
											turn={turn}
											onReady={() => {
												setMode('3d');
												tracking3d.loaded(pickedName);
												if (openPanelOnReady.current) {
													openPanelOnReady.current = false;
													openCustomize();
												}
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
						<div className="product-stage-pills">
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
							{mode === '3d' && groups.length > 0 && (
								<Button
									variant="secondary"
									size="sm"
									icon="palette"
									pill
									className="product-stage-customize"
									aria-pressed={panelOpen}
									aria-controls={panelOpen ? CUSTOMIZE_PANEL_ID : undefined}
									onClick={() => (panelOpen ? closeCustomize() : openCustomize())}
								>
									Customize
								</Button>
							)}
						</div>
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
								<span className="text-muted-foreground">{customActive ? `Custom design (from ${pickedColor?.name})` : pickedColor?.name}</span>
							</p>
							<ColorSelector
								name="product-color"
								option={colorGroup}
								value={customActive ? CUSTOM_SWATCH : pickedColor?.choiceId}
								onChange={pickColor}
								custom={design ? { label: 'Custom design', background: pieGradient(pieStops(design.colors, shares)) } : undefined}
							/>
						</div>
						)}

						{panelOpen && mode === '3d' && (
							<CustomizePanel
								groups={groups}
								colors={currentColors}
								activePart={activePart}
								onActivePart={(label) => {
									setPreview(null);
									setActivePart(label);
								}}
								swatches={swatches}
								onPreview={(hex) => {
			if (hex) customizeTracking.usedPicker();
			setPreview(hex ? { label: activePart, hex } : null);
		}}
								onCommit={(hex) => colorPart(activePart, hex)}
								canReset={design !== null}
								onReset={resetDesign}
								onClose={closeCustomize}
								note={designNote}
								action={
									memberLoading ? null : memberId ? (
										<Button size="sm" icon="bookmark" onClick={saveCurrent} disabled={!design || saving} loading={saving}>
											Save design
										</Button>
									) : (
										<TextLink href={`/sign-in?returnTo=${encodeURIComponent(`/products/${p.slug}`)}`} className="text-small">
											Sign in to save
										</TextLink>
									)
								}
							>
								{saveStatus && (
									<p className="text-small font-medium" role="status">
										{saveStatus}
									</p>
								)}
								{saveError && <Alert variant="error" message={saveError} />}
								{memberId && <SavedDesignsList designs={savedList} onOpen={openSaved} onDelete={deleteSaved} deleting={deleting} />}
							</CustomizePanel>
						)}
						{linkNote?.kind === 'signin' && (
							<p className="product-guidance text-small" role="status">
								<TextLink href={`/sign-in?returnTo=${encodeURIComponent(linkNote.returnTo)}`}>Sign in</TextLink> to open your saved design.
							</p>
						)}
						{linkNote?.kind === 'error' && <Alert variant="error" message="We couldn't open that design." />}

					{sizeGroups.map((group) => (
						<div className="product-option" key={group.id}>
							<p className="text-small font-medium">{group.name}</p>
							<SizeSelector
								name={`product-${group.key || group.id}`}
								option={group}
								value={group.choices.find((c) => c.selected)?.choiceId}
								onChange={(id) => pick(group.id, id, false)}
							/>
						</div>
					))}
					<Button
						icon="shopping-bag"
						block
						className="product-add"
						onClick={addToCart}
						disabled={!canAddNow}
						loading={d.adding}
						aria-describedby={addHint ? 'product-add-hint' : undefined}
					>
						{d.adding ? 'Adding…' : d.isPreorder ? 'Pre-order' : 'Add to Cart'}
					</Button>
					<p id="product-add-hint" className="product-guidance text-small text-muted-foreground" role="status" hidden={!addHint}>
						{addHint}
					</p>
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
