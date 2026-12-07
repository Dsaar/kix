// Product page island (step 3 stub; the full view comes in step 4).
import type { ProductPageView } from '../../server/product-data';
import type { ProductDetail } from '../../wix/storefront/types';

interface Props {
	product: ProductDetail;
	view: ProductPageView;
}

export default function ProductView({ product, view }: Props) {
	return (
		<section>
			{view.genderLabel && <p>{view.genderLabel}</p>}
			<h1>{product.name}</h1>
			<p>{product.price}</p>
		</section>
	);
}
