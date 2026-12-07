// Product page click tracking: recommendation cards ("You Might Also Like", list `recommended`)
// through the shared product-tracking helper. Tracking never blocks navigation.
import { trackProductClick } from './product-tracking';

document.querySelector('.product-recommended')?.addEventListener('click', trackProductClick);
