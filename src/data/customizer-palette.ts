// The shoe customizer's palette (plan 10). Shoe color data, like the ProductModels presets, not UI
// styling: these hexes paint the 3D shoe and the design pie, never the interface. Most are the
// catalog colorways' own hexes, so a custom shoe sits next to the real ones.
export interface PaletteColor {
	name: string;
	hex: string;
}

export const CUSTOMIZER_PALETTE: readonly PaletteColor[] = [
	{ name: 'White', hex: '#F4F4F2' },
	{ name: 'Sail', hex: '#EDE6D6' },
	{ name: 'Bone', hex: '#DCD3C2' },
	{ name: 'Stone', hex: '#A39A8B' },
	{ name: 'Graphite', hex: '#4A4D52' },
	{ name: 'Black', hex: '#1F1F1F' },
	{ name: 'Wheat', hex: '#C99242' },
	{ name: 'Gum', hex: '#B5652E' },
	{ name: 'Mocha', hex: '#7A5238' },
	{ name: 'Team Red', hex: '#B3202A' },
	{ name: 'Blaze', hex: '#F2561D' },
	{ name: 'Coral', hex: '#F08A7E' },
	{ name: 'Petal', hex: '#E9B8C2' },
	{ name: 'Berry', hex: '#A3194F' },
	{ name: 'Grape', hex: '#5B2A86' },
	{ name: 'Navy', hex: '#262D52' },
	{ name: 'Ocean', hex: '#4C8BA0' },
	{ name: 'Sky', hex: '#6DB3E3' },
	{ name: 'Sage', hex: '#A9C2A4' },
	{ name: 'Forest', hex: '#4F6B45' },
	{ name: 'Volt', hex: '#D4F03C' },
];
