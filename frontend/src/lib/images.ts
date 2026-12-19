import { resolveAssetUrl } from './utils';

const PRODUCT_IMAGE_MAP: Array<{ match: string[]; path: string }> = [
  { match: ['tomato', 'ಟೊಮೇಟೊ'], path: '/images/tomato.jpg' },
  { match: ['onion', 'ಈರುಳ್ಳಿ'], path: '/images/onion.jpg' },
  { match: ['potato', 'ಆಲೂಗಡ್ಡೆ'], path: '/images/potato.jpg' },
  { match: ['banana', 'ಬಾಳೆಹಣ್ಣು'], path: '/images/banana.jpg' },
  { match: ['apple', 'ಸೇಬು'], path: '/images/apple.jpg' },
  { match: ['milk', 'curd', 'paneer', 'dairy', 'ಹಾಲು', 'ಮೊಸರು', 'ಪನೀರ್'], path: '/images/dairy.jpg' },
  { match: ['rice', 'ragi', 'flour', 'grain', 'pulse', 'dal', 'ಅಕ್ಕಿ', 'ರಾಗಿ', 'ಧಾನ್ಯ'], path: '/images/grains.jpg' },
  { match: ['bread', 'bakery', 'bun', 'snack', 'ಬ್ರೆಡ್', 'ಬೇಕರಿ'], path: '/images/bread.jpg' },
  { match: ['turmeric', 'spice', 'oil', 'chilli powder', 'masala', 'ಅರಿಶಿನ', 'ಮಸಾಲೆ'], path: '/images/spices.jpg' },
  { match: ['coriander', 'carrot', 'chilli', 'bean', 'vegetable', 'leaf', 'ಸೊಪ್ಪು', 'ಕ್ಯಾರೆಟ್', 'ಮೆಣಸಿನಕಾಯಿ', 'ತರಕಾರಿ'], path: '/images/vegetables.jpg' },
];

export function getProductImageUrl(product: {
  image?: string | null;
  name?: string;
  nameKn?: string | null;
  category?: { name?: string };
}): string {
  const uploaded = resolveAssetUrl(product.image);
  if (uploaded) return uploaded;

  const haystack = `${product.name || ''} ${product.nameKn || ''} ${product.category?.name || ''}`.toLowerCase();
  for (const entry of PRODUCT_IMAGE_MAP) {
    if (entry.match.some((key) => haystack.includes(key.toLowerCase()))) {
      return entry.path;
    }
  }
  return '/images/vegetables.jpg';
}

export function getCategoryImageUrl(categoryName?: string): string {
  const lower = (categoryName || '').toLowerCase();
  if (lower.includes('vegetable')) return '/images/vegetables.jpg';
  if (lower.includes('fruit')) return '/images/apple.jpg';
  if (lower.includes('dairy')) return '/images/dairy.jpg';
  if (lower.includes('grain') || lower.includes('pulse')) return '/images/grains.jpg';
  if (lower.includes('bakery') || lower.includes('snack')) return '/images/bread.jpg';
  if (lower.includes('spice') || lower.includes('oil')) return '/images/spices.jpg';
  return '/images/hero-market.jpg';
}

export function getVendorImageUrl(vendor: {
  shopImage?: string | null;
  shopLogo?: string | null;
  businessCategory?: string;
}): string {
  const uploaded = resolveAssetUrl(vendor.shopImage || vendor.shopLogo);
  if (uploaded) return uploaded;

  const lower = (vendor.businessCategory || '').toLowerCase();
  if (lower.includes('fruit')) return '/images/apple.jpg';
  if (lower.includes('dairy')) return '/images/dairy.jpg';
  if (lower.includes('grain') || lower.includes('bakery')) return '/images/grains.jpg';
  if (lower.includes('spice')) return '/images/spices.jpg';
  return '/images/shop-produce.jpg';
}
