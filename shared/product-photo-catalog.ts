export const photoCatalogs = {
  food: {name: 'Open Food Facts', site: 'https://world.openfoodfacts.org', images: 'images.openfoodfacts.org'},
  products: {name: 'Open Products Facts', site: 'https://world.openproductsfacts.org', images: 'images.openproductsfacts.org'},
} as const;

export const photoRetailers = {
  'hemasestore.com': 'Hemas Estore',
  'onlinekade.lk': 'OnlineKade',
} as const;

export type PhotoRetailer = keyof typeof photoRetailers;

export const photoSearchTimeoutMs = 15_000;

export interface CatalogPhotoCredit {
  catalog: keyof typeof photoCatalogs;
  barcode: string;
}

export interface CatalogPhoto {
  name: string;
  brand?: string;
  size?: string;
  barcode?: string;
  keywords?: string;
  image: string;
  localMarket?: boolean;
  credit?: CatalogPhotoCredit;
  retailer?: {productUrl: string};
  related?: boolean;
  commonsPageId?: number;
}

export const photoBarcode = (value: string) => /^\d{8,14}$/.test(value.trim()) ? value.trim() : '';

const clothingWords: Record<string, string> = {
  tshirt: 'tee', tshirts: 'tee', tees: 'tee', shirts: 'shirt', polos: 'polo',
  dresses: 'dress', sarees: 'saree', sari: 'saree', saris: 'saree',
  jeans: 'denim', trousers: 'trouser', pants: 'trouser', kurtas: 'kurta',
  scarves: 'scarf', belts: 'belt', bags: 'bag', skirts: 'skirt', jackets: 'jacket',
};

const sinhalaPhotoTerms: Record<string, string> = {
  'ලිනන්': 'linen', 'කමිසය': 'shirt', 'කමිස': 'shirt', 'ෂර්ට්': 'shirt',
  'ටී ෂර්ට්': 'tee', 'ටීෂර්ට්': 'tee', 'පෝලෝ': 'polo',
  'ගවුම': 'dress', 'ගවුම්': 'dress', 'සාරිය': 'saree', 'සාරි': 'saree',
  'කලිසම': 'trouser', 'කලිසම්': 'trouser', 'ඩෙනිම්': 'denim',
  'කුර්තා': 'kurta', 'බෑග්': 'bag', 'බෑගය': 'bag', 'ස්කාෆ්': 'scarf', 'බෙල්ට්': 'belt',
};
const sinhalaPhotoPattern = new RegExp(
  '(?<!\\S)(' + Object.keys(sinhalaPhotoTerms).sort((a, b) => b.length - a.length).join('|') + ')(?!\\S)', 'gu',
);

export function photoQuery(value: string) {
  return value.normalize('NFKC').toLowerCase().replace(/[\u200c\u200d]/gu, '')
    .replace(/\bt[\s-]+shirts?\b/gi, 'tee')
    .replace(/[^\p{L}\p{N}\p{M}]+/gu, ' ')
    .trim().replace(/\s+/g, ' ')
    .replace(sinhalaPhotoPattern, word => sinhalaPhotoTerms[word])
    .split(' ').map(word => Object.hasOwn(clothingWords, word) ? clothingWords[word] : word).join(' ');
}

const apparelWords = /\b(?:shirt|tee|polo|dress|skirt|gown|blouse|denim|jacket|coat|trouser|saree|kurta|scarf|shawl|belt|tote|handbag|backpack|clothing|apparel|cardigan|sweater|hoodie|leggings|shorts|jumpsuit|waistcoat|kimono|sarong|socks|shoe|shoes|sandals|sneakers)\b/i;

export function isApparelPhotoDescription(value: string) {
  return apparelWords.test(photoQuery(value));
}

export function googlePhotoSearchUrl(name: string) {
  const query = photoQuery(name);
  return 'https://www.google.com/search?' + new URLSearchParams({tbm: 'isch', q: query + ' Sri Lanka', safe: 'active'});
}

export const bundledCatalogPhotos: CatalogPhoto[] = [
  {name: 'Linen Resort Shirt', keywords: 'linen mens button shirt', image: '/images/fashion/linen-shirt.jpg'},
  {name: 'Cotton Everyday Tee', keywords: 'cotton t-shirt unisex basic', image: '/images/fashion/tee.jpg'},
  {name: 'Textured Polo', keywords: 'polo shirt', image: '/images/fashion/polo.jpg'},
  {name: 'Studio Midi Dress', keywords: 'womens casual occasion dress', image: '/images/fashion/dress.jpg'},
  {name: 'Classic Straight Denim', keywords: 'denim jeans straight leg', image: '/images/fashion/denim.jpg'},
  {name: 'Tailored Wide-Leg Trouser', keywords: 'wide leg trouser pants', image: '/images/fashion/trousers.jpg'},
  {name: 'Woven Occasion Saree', keywords: 'saree sari occasion wear', image: '/images/fashion/saree.jpg'},
  {name: 'Classic Cotton Kurta', keywords: 'kurta cotton ethnic wear', image: '/images/fashion/kurta.jpg'},
  {name: 'Kids Cotton Set', keywords: 'kids children garment cotton outfit set', image: '/images/fashion/kids-set.jpg'},
  {name: 'Structured Everyday Tote', keywords: 'tote bag handbag', image: '/images/fashion/bag.jpg'},
  {name: 'Soft Woven Scarf', keywords: 'scarf shawl wrap', image: '/images/fashion/scarf.jpg'},
  {name: 'Classic Buckle Belt', keywords: 'belt buckle', image: '/images/fashion/belt.jpg'},
];

function photoWords(text: string) {
  return photoQuery(text).split(' ').filter(Boolean);
}

function closeSpelling(a: string, b: string) {
  if (!/^[a-z]{4,}$/.test(a) || !/^[a-z]{4,}$/.test(b) || a[0] !== b[0]) return false;
  if (a.length > b.length) [a, b] = [b, a];
  if (b.length - a.length > 1) return false;
  let offset = 0;
  while (offset < a.length && a[offset] === b[offset]) offset++;
  if (a.length !== b.length) return a.slice(offset) === b.slice(offset + 1);
  return a.slice(offset + 1) === b.slice(offset + 1) ||
    (a[offset] === b[offset + 1] && a[offset + 1] === b[offset] && a.slice(offset + 2) === b.slice(offset + 2));
}

export function matchingCatalogPhotos(photos: CatalogPhoto[], query: string, barcode: string, allowCloseSpelling = false) {
  const expected = photoBarcode(barcode);
  const terms = photoWords(query);
  return photos.flatMap(photo => {
    const exact = Boolean(expected && photoBarcode(photo.barcode ?? '') === expected);
    const haystack = photoWords([photo.name, photo.brand, photo.size, photo.keywords].filter(Boolean).join(' '));
    const words = new Set(haystack);
    const unmatched = terms.filter(term => !words.has(term));
    if (!exact && (!terms.length || unmatched.some(term =>
      !allowCloseSpelling || !haystack.some(word => closeSpelling(term, word))))) return [];
    const name = photoWords(photo.name);
    const topicMatch = name.join(' ') === terms.join(' ') ? 32
      : name.slice(0, terms.length).join(' ') === terms.join(' ') ? 6 : 0;
    const preferred = topicMatch + (photo.localMarket ? 12 : 0) + (photo.retailer ? 7 : 0) + (photo.credit ? 0 : 2);
    return [{photo, score: (exact ? 100 : 0) + preferred - 15 * unmatched.length}];
  }).sort((a, b) => b.score - a.score).map(item => item.photo);
}

export function catalogImageUrl(image: string, catalog: CatalogPhotoCredit['catalog']) {
  try {
    const url = new URL(image);
    return url.protocol === 'https:' && url.hostname === photoCatalogs[catalog]?.images && !url.port && !url.username && !url.password && !url.search && !url.hash &&
      /^\/images\/products\/(?:\d+\/)+front_[a-z-]+\.\d+\.(?:400|full)\.jpg$/i.test(url.pathname) ? url.href : null;
  } catch { return null; }
}

export function retailerProductUrl(value: string) {
  try {
    const url = new URL(value);
    if (url.protocol !== 'https:' || url.port || url.username || url.password || !Object.hasOwn(photoRetailers, url.hostname) ||
        !/^\/product\/[\w%-]+\/?$/i.test(url.pathname)) return null;
    return {name: photoRetailers[url.hostname as PhotoRetailer], href: url.origin + url.pathname};
  } catch { return null; }
}

export function retailerPhotoUrl(value: string) {
  try {
    const url = new URL(value);
    if (url.protocol !== 'https:' || url.port || url.username || url.password) return null;
    // Some OnlineKade photos are resized by WordPress. Use the fixed retailer origin.
    const onlineKadePath = url.hostname === 'i0.wp.com' && url.pathname.startsWith('/onlinekade.lk/');
    const host = onlineKadePath ? 'onlinekade.lk' : url.hostname;
    const path = onlineKadePath ? url.pathname.slice('/onlinekade.lk'.length) : url.pathname;
    if (!Object.hasOwn(photoRetailers, host) || /%(?:2e|2f|5c|00)/i.test(path) ||
        !/^\/wp-content\/uploads\/(?:\d{4}\/\d{2}\/)?[\w.%()-]+\.(?:jpe?g|png|webp)$/i.test(path)) return null;
    return 'https://' + host + path;
  } catch { return null; }
}

export function commonsPhotoUrl(value: string) {
  try {
    const url = new URL(value);
    if (url.protocol !== 'https:' || url.port || url.username || url.password ||
        !['upload.wikimedia.org', 'thumb.wikimedia.org'].includes(url.hostname) ||
        /%(?:2e|2f|5c|00)/i.test(url.pathname) ||
        !/^\/wikipedia\/commons\/(?:thumb\/)?[0-9a-f]\/[0-9a-f]{2}\/[^/]+(?:\/\d+px-[^/]+)?\.(?:jpe?g|png|webp)$/i.test(url.pathname)) return null;
    return url.origin + url.pathname;
  } catch { return null; }
}

export function isOnlineCatalogPhoto(photo: CatalogPhoto) {
  return Boolean((photo.credit && catalogImageUrl(photo.image, photo.credit.catalog)) ||
    (photo.retailer && retailerPhotoUrl(photo.image) && retailerProductUrl(photo.retailer.productUrl)) ||
    (Number.isSafeInteger(photo.commonsPageId) && Number(photo.commonsPageId) > 0 && commonsPhotoUrl(photo.image)));
}
