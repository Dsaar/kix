// Island for /design-system/twins: every React twin, interactive, for comparison with the Astro originals.
import { useState } from 'react';
import { anyColorSample, colorFamilySample, colorOption, designPieSample, galleryRail, partChipsSample, products, sideNavSample, sizeOption } from '../../../data/mock';
import { ChoiceChips } from './ChoiceChips';
import { DesignSwatch } from './DesignSwatch';
import { Alert } from './Alert';
import { ProductCard } from './ProductCard';
import { RangeSlider } from './RangeSlider';
import { SearchField } from './SearchField';
import { SideNav } from './SideNav';
import { SwatchFilter } from './SwatchFilter';
import { Badge } from './Badge';
import { Button } from './Button';
import { ColorSelector } from './ColorSelector';
import { IconButton } from './IconButton';
import { QuantityStepper } from './QuantityStepper';
import { SizeSelector } from './SizeSelector';
import { ThumbnailStrip } from './ThumbnailStrip';

export default function TwinsDemo() {
	const [color, setColor] = useState('red');
	const [size, setSize] = useState('8');
	const [price, setPrice] = useState<[number, number]>([89, 199]);
	const [colors, setColors] = useState(['blue']);
	const [search, setSearch] = useState('');
	const [view, setView] = useState('side');
	const [customColor, setCustomColor] = useState('custom');
	const [part, setPart] = useState('upper');
	const [picked, setPicked] = useState<string | null>(null);
	return (
		<div className="ds-stack" data-twins="react">
			<Button icon="shopping-bag" chevron block>Add to Cart</Button>
			<Button variant="secondary" chevron block>Shop Now</Button>
			<Button variant="outline" icon="bookmark" chevron block>Save Design</Button>
			<div className="ds-states">
				<Button variant="secondary" size="sm" icon="box" pill>3D</Button>
				<Button variant="secondary" size="sm" icon="image" pill>Photos</Button>
			</div>
			<div className="ds-icon-row">
				<IconButton icon="heart" label="Add to wishlist" />
				<IconButton icon="shopping-bag" label="Add to bag" variant="solid" />
			</div>
			<div className="ds-badges">
				<Badge tone="new">New release</Badge>
				<Badge tone="info">Bestseller</Badge>
			</div>
			<QuantityStepper />
			<ColorSelector name="twin-color" option={colorOption} value={color} onChange={setColor} />
			<SizeSelector name="twin-size" option={sizeOption} value={size} onChange={setSize} />
			<p className="text-small text-muted-foreground">
				Selected: {color}, size {size}
			</p>
			<ColorSelector
				name="twin-color-custom"
				option={colorOption}
				value={picked ? '' : customColor}
				onChange={(id) => {
					setPicked(null);
					setCustomColor(id);
				}}
				custom={{ label: 'Custom design', background: designPieSample }}
				anyColor={{ label: 'More colors', value: picked ?? anyColorSample, checked: picked !== null, onCommit: setPicked }}
			/>
			<ChoiceChips name="twin-part" label="Part" items={partChipsSample} value={part} onChange={setPart} />
			<DesignSwatch background={designPieSample} label="Saved design" />
			<p className="text-small text-muted-foreground" data-twins-customizer>
				Part: {part}; color: {picked ?? customColor}
			</p>
			<SideNav label="Sample categories" items={sideNavSample} current="#lifestyle" />
			<RangeSlider label="Price" min={69} max={229} value={price} prefix="$" onCommit={setPrice} />
			<SwatchFilter
				label="Color"
				choices={colorFamilySample}
				selected={colors}
				onToggle={(id) => setColors((c) => (c.includes(id) ? c.filter((x) => x !== id) : [...c, id]))}
			/>
			<SearchField label="Search sneakers" value={search} onSearch={setSearch} />
			<Alert variant="error" message="We couldn't load the sneakers. Try again." />
			<ProductCard product={products[0]} size="lg" tile="mint" />
			<ThumbnailStrip name="twin-rail" label="Product photos" items={galleryRail} orientation="vertical" value={view} onChange={setView} />
			<p className="text-small text-muted-foreground" data-twins-commits>
				Committed: ${price[0]}–${price[1]} · {colors.join(', ') || 'no colors'} · search “{search}” · view {view}
			</p>
		</div>
	);
}
