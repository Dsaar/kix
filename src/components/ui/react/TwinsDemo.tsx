// Island for /design-system/twins: every React twin, interactive, for comparison with the Astro originals.
import { useState } from 'react';
import { colorOption, sizeOption } from '../../../data/mock';
import { Badge } from './Badge';
import { Button } from './Button';
import { ColorSelector } from './ColorSelector';
import { IconButton } from './IconButton';
import { QuantityStepper } from './QuantityStepper';
import { SizeSelector } from './SizeSelector';

export default function TwinsDemo() {
	const [color, setColor] = useState('red');
	const [size, setSize] = useState('8');
	return (
		<div className="ds-stack" data-twins="react">
			<Button icon="shopping-bag" chevron block>Add to Cart</Button>
			<Button variant="secondary" chevron block>Shop Now</Button>
			<Button variant="outline" icon="bookmark" chevron block>Save Design</Button>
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
		</div>
	);
}
