// Server-only: a product's 3D model row from the ProductModels CMS collection (plan 09), validated so
// the island can trust it. One sub-request (a query by productSlug, run beside the product read); the
// row is kept only when its productId matches the product. Anything missing or malformed → null, and
// the page shows the 3D controls disabled. Failures are logged without shopper data.
import { getItemBy } from '../wix/cms/items';
import type { CmsItem } from '../wix/cms/types';

const COLLECTION = 'ProductModels';
/** Wix Media serves the catalog GLBs from here, with CORS * (AGENTS.md, Known gotchas: 3D). */
const MODEL_URL_PREFIX = 'https://static.wixstatic.com/3d/';
const HEX = /^#[0-9a-f]{6}$/i;

export interface ModelPart {
	/** The GLB node (mesh) name, e.g. tripo_part_0. */
	node: string;
	/** upper, sole, laces or accent. */
	zone: string;
	/** The shopper-facing part name ("Heel overlay"); the customizer's unit (plan 10). Meshes may share one. */
	label: string;
}

export interface ModelPreset {
	/** The product's Color choice id. */
	choiceId: string;
	/** Zone → #RRGGBB (shoe color data, not UI styling). */
	zones: Record<string, string>;
}

export interface ProductModel {
	productId: string;
	modelUrl: string;
	/** The colorway the model's own materials show. */
	madeFromColor: string;
	rotateYDegrees: number;
	parts: ModelPart[];
	presets: ModelPreset[];
}

const isObject = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v);
const text = (v: unknown) => (typeof v === 'string' ? v.trim() : '');

/** null when any field the viewer relies on is missing or malformed. */
export function validateModel(row: CmsItem | null | undefined): ProductModel | null {
	if (!row) return null;
	const productId = text(row.productId);
	const modelUrl = text(row.modelUrl);
	if (!productId || !modelUrl.startsWith(MODEL_URL_PREFIX) || /[?#\s]/.test(modelUrl)) return null;
	if (!Array.isArray(row.parts) || !Array.isArray(row.presets)) return null;

	const parts: ModelPart[] = [];
	for (const p of row.parts) {
		if (!isObject(p) || !text(p.node) || !text(p.zone)) return null;
		const zone = text(p.zone);
		// A row without a label still customizes: the zone name, capitalized.
		parts.push({ node: text(p.node), zone, label: text(p.label) || zone.charAt(0).toUpperCase() + zone.slice(1) });
	}
	const zones = new Set(parts.map((p) => p.zone));

	const presets: ModelPreset[] = [];
	for (const p of row.presets) {
		if (!isObject(p) || !text(p.choiceId) || !isObject(p.zones)) return null;
		const colors: Record<string, string> = {};
		for (const [zone, hex] of Object.entries(p.zones)) {
			if (typeof hex !== 'string' || !HEX.test(hex) || !zones.has(zone)) return null;
			colors[zone] = hex;
		}
		presets.push({ choiceId: text(p.choiceId), zones: colors });
	}
	if (parts.length === 0) return null;

	const rotate = typeof row.rotateYDegrees === 'number' && Number.isFinite(row.rotateYDegrees) ? row.rotateYDegrees : 0;
	return { productId, modelUrl, madeFromColor: text(row.madeFromColor), rotateYDegrees: rotate, parts, presets };
}

/** The model row for a slug, or null (none, malformed, or the read failed). Never throws. */
export async function loadProductModel(slug: string): Promise<ProductModel | null> {
	try {
		const row = await getItemBy(COLLECTION, 'productSlug', slug);
		const model = validateModel(row);
		if (row && !model) console.error('[product] 3D model row is malformed:', row._id);
		return model;
	} catch (error) {
		console.error('[product] 3D model read failed:', error instanceof Error ? error.message : String(error));
		return null;
	}
}
