// Shoe customizer logic (plan 10), framework-free: shared by the product island, the browser's
// saved-design calls and the account page. A design is one #RRGGBB per named part (the model's part
// labels), started from a catalog colorway (its preset). No React, no three, no Wix calls here.
import type { ProductModel } from '../server/product-model';

/** label → #RRGGBB (uppercase). */
export type DesignColors = Record<string, string>;

export interface PartGroup {
	label: string;
	zone: string;
}

/** What the viewer measures once a model loads. */
export interface PartInfo {
	label: string;
	/** Share of the shoe's surface area, 0–1; the shares of a model sum to 1. */
	share: number;
	/** The model's own material color, for a zone the preset doesn't color. */
	originalHex: string;
}

/** A design in the island: the colorway it started from and every part's color. */
export interface Design {
	baseChoiceId: string;
	colors: DesignColors;
}

/** A saved design part, as the SavedDesigns `parts` array holds it. */
export interface DesignPart {
	label: string;
	hex: string;
	share: number;
}

/** A SavedDesigns row, checked. */
export interface SavedDesign {
	id: string;
	productId: string;
	productSlug: string;
	productName: string;
	baseChoiceId: string;
	baseColorName: string;
	code: string;
	parts: DesignPart[];
	/** ISO date the row was created. */
	createdAt: string;
}

export interface PieStop {
	hex: string;
	share: number;
}

const HEX = /^#[0-9a-f]{6}$/i;
/** Wix's free-text modifier limit (the "Design code" field). */
export const LINE_TEXT_MAX = 500;
export const SAVED_DESIGNS = 'SavedDesigns';
/** The cart field's name; the island finds the product's text modifier by it. */
export const DESIGN_FIELD = 'Design code';

export const isHex = (value: unknown): value is string => typeof value === 'string' && HEX.test(value);
export const normalHex = (hex: string) => hex.toUpperCase();

/** The customizer's parts: one per distinct label, in model order. */
export function partGroups(model: ProductModel): PartGroup[] {
	const seen = new Map<string, PartGroup>();
	for (const part of model.parts) if (!seen.has(part.label)) seen.set(part.label, { label: part.label, zone: part.zone });
	return [...seen.values()];
}

/** Each part's color in a catalog colorway: its zone's preset hex, else the model's own color. */
export function startColors(model: ProductModel, choiceId: string | null, originals: Record<string, string>): DesignColors {
	const preset = model.presets.find((p) => p.choiceId === choiceId);
	const colors: DesignColors = {};
	for (const group of partGroups(model)) {
		const hex = preset?.zones[group.zone] ?? originals[group.label];
		if (hex && isHex(hex)) colors[group.label] = normalHex(hex);
	}
	return colors;
}

/** True when any part's color differs from the colorway's. */
export function isChanged(colors: DesignColors, start: DesignColors): boolean {
	return Object.entries(colors).some(([label, hex]) => start[label] !== undefined && normalHex(start[label]) !== normalHex(hex));
}

/** Every hex this product's colorways use, deduplicated, in preset order. */
export function shoeColors(model: ProductModel): string[] {
	const hexes = new Set<string>();
	for (const preset of model.presets) for (const hex of Object.values(preset.zones)) hexes.add(normalHex(hex));
	return [...hexes];
}

/** FNV-1a, 32 bit. */
function fnv1a(text: string): number {
	let hash = 0x811c9dc5;
	for (let i = 0; i < text.length; i++) {
		hash ^= text.charCodeAt(i);
		hash = Math.imul(hash, 0x01000193) >>> 0;
	}
	return hash >>> 0;
}

/** "KX-3F9A2C": the same product and part colors always give the same code. */
export function designCode(productId: string, groups: PartGroup[], colors: DesignColors): string {
	const recipe = [productId, ...groups.map((g) => `${g.label}:${normalHex(colors[g.label] ?? '')}`)].join('|');
	return `KX-${fnv1a(recipe).toString(36).toUpperCase().padStart(6, '0').slice(-6)}`;
}

/** The cart line's Design code text: the code, then each part's color, within Wix's 500 characters. */
export function lineText(code: string, groups: PartGroup[], colors: DesignColors): string {
	const build = (name: (label: string) => string) =>
		[code, ...groups.filter((g) => colors[g.label]).map((g) => `${name(g.label)} ${normalHex(colors[g.label])}`)].join(' · ');
	const full = build((label) => label);
	if (full.length <= LINE_TEXT_MAX) return full;
	const short = build((label) => label.split(/\s+/)[0]);
	return short.length <= LINE_TEXT_MAX ? short : short.slice(0, LINE_TEXT_MAX);
}

/** Equal shares, for a design shown before its model has been measured. */
export function equalShares(groups: PartGroup[]): Record<string, number> {
	return Object.fromEntries(groups.map((g) => [g.label, 1 / Math.max(groups.length, 1)]));
}

/** Pie slices: parts with the same color merged, largest first, shares summing to 1. */
export function pieStops(colors: DesignColors, shares: Record<string, number>): PieStop[] {
	const byHex = new Map<string, number>();
	for (const [label, hex] of Object.entries(colors)) {
		const share = shares[label];
		if (!isHex(hex) || !(share > 0)) continue;
		byHex.set(normalHex(hex), (byHex.get(normalHex(hex)) ?? 0) + share);
	}
	const total = [...byHex.values()].reduce((a, b) => a + b, 0);
	if (!total) return [];
	return [...byHex.entries()].map(([hex, share]) => ({ hex, share: share / total })).sort((a, b) => b.share - a.share);
}

/** The pie as a CSS background: a conic gradient from 12 o'clock. */
export function pieGradient(stops: PieStop[]): string {
	if (stops.length === 0) return 'none';
	if (stops.length === 1) return `conic-gradient(${stops[0].hex} 0 100%)`;
	let at = 0;
	const parts = stops.map((stop, i) => {
		const from = at;
		at = i === stops.length - 1 ? 100 : at + stop.share * 100;
		return `${stop.hex} ${round(from)}% ${round(at)}%`;
	});
	return `conic-gradient(${parts.join(', ')})`;
}
const round = (n: number) => Math.round(n * 100) / 100;

/** A saved design's parts, from the island's design and the measured shares. */
export function designParts(groups: PartGroup[], colors: DesignColors, shares: Record<string, number>): DesignPart[] {
	return groups.filter((g) => colors[g.label]).map((g) => ({ label: g.label, hex: normalHex(colors[g.label]), share: round4(shares[g.label] ?? 0) }));
}
const round4 = (n: number) => Math.round(n * 10000) / 10000;

const text = (v: unknown) => (typeof v === 'string' ? v.trim() : '');

/**
 * A SavedDesigns row → SavedDesign, or null when any field is missing or malformed. Server and
 * browser both read rows through this; the row may come back with extra Wix fields.
 */
export function readSavedDesign(row: Record<string, unknown> | null | undefined): SavedDesign | null {
	if (!row) return null;
	const id = text(row._id);
	const productId = text(row.productId);
	const baseChoiceId = text(row.baseChoiceId);
	const code = text(row.code);
	if (!id || !productId || !baseChoiceId || !/^KX-[0-9A-Z]{6}$/.test(code) || !Array.isArray(row.parts)) return null;
	const parts: DesignPart[] = [];
	for (const p of row.parts) {
		if (!p || typeof p !== 'object') return null;
		const part = p as Record<string, unknown>;
		const label = text(part.label);
		const share = typeof part.share === 'number' && Number.isFinite(part.share) && part.share >= 0 ? part.share : 0;
		if (!label || !isHex(part.hex)) return null;
		parts.push({ label, hex: normalHex(part.hex), share });
	}
	if (parts.length === 0) return null;
	return {
		id,
		productId,
		productSlug: text(row.productSlug),
		productName: text(row.productName),
		baseChoiceId,
		baseColorName: text(row.baseColorName),
		code,
		parts,
		createdAt: text(row._createdDate),
	};
}

export interface DesignFit {
	design: Design;
	shares: Record<string, number>;
	/** Labels the saved design had that the model no longer has. */
	dropped: string[];
}

/**
 * Fit a saved design to the current product and model: same product, a current color choice, at
 * least one label the model still has. Parts the model has but the design lacks keep the colorway.
 */
export function fitDesign(saved: SavedDesign, model: ProductModel, colorChoiceIds: string[], originals: Record<string, string> = {}): DesignFit | null {
	if (saved.productId !== model.productId || !colorChoiceIds.includes(saved.baseChoiceId)) return null;
	const groups = partGroups(model);
	const labels = new Set(groups.map((g) => g.label));
	const known = saved.parts.filter((p) => labels.has(p.label));
	if (known.length === 0) return null;
	const colors = startColors(model, saved.baseChoiceId, originals);
	for (const part of known) colors[part.label] = part.hex;
	const shares: Record<string, number> = {};
	for (const part of known) shares[part.label] = part.share;
	const hasShares = known.some((p) => p.share > 0);
	return {
		design: { baseChoiceId: saved.baseChoiceId, colors },
		shares: hasShares ? shares : equalShares(groups),
		dropped: saved.parts.filter((p) => !labels.has(p.label)).map((p) => p.label),
	};
}

/** The guest draft in sessionStorage (`kix-design:<productId>`): same shape as Design, checked. */
export function readDraft(raw: string | null, model: ProductModel, colorChoiceIds: string[]): Design | null {
	if (!raw) return null;
	try {
		const value = JSON.parse(raw) as { baseChoiceId?: unknown; colors?: unknown };
		const baseChoiceId = text(value.baseChoiceId);
		if (!colorChoiceIds.includes(baseChoiceId) || !value.colors || typeof value.colors !== 'object') return null;
		const labels = new Set(partGroups(model).map((g) => g.label));
		const colors: DesignColors = {};
		for (const [label, hex] of Object.entries(value.colors as Record<string, unknown>)) if (labels.has(label) && isHex(hex)) colors[label] = normalHex(hex);
		return Object.keys(colors).length ? { baseChoiceId, colors } : null;
	} catch {
		return null;
	}
}
