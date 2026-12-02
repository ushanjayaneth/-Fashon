import type {Locale, MenuItem} from './types';

export const apparelFieldLengths = {styleCode: 48, size: 24, color: 48, brand: 80} as const;

export type ApparelVariant = Pick<MenuItem, 'styleCode' | 'size' | 'color' | 'brand'>;
export type VariantFilterField = 'size' | 'color';

export function productVariantLabel(item: ApparelVariant): string {
  return [item.size, item.color].filter(Boolean).join(' · ');
}

export function saleProductName(
  item: ApparelVariant & {name: string; nameSi?: string},
  locale: Locale = 'en',
  limit = Infinity,
): string {
  const name = locale === 'si' && item.nameSi ? item.nameSi : item.name;
  const variant = productVariantLabel(item);
  if (!variant) return name.slice(0, limit);
  const suffix = ' · ' + variant;
  return name.slice(0, Math.max(1, limit - suffix.length)).trimEnd() + suffix;
}

export function matchesProductSearch(item: MenuItem, query: string): boolean {
  const tokens = query.trim().toLowerCase().split(/\s+/).filter(Boolean);
  if (!tokens.length) return true;
  const searchable = [item.name, item.nameSi, item.description, item.sku, item.barcode,
    item.styleCode, item.size, item.color, item.brand].join(' ').toLowerCase();
  // In a multiword search, a one-character size must match a whole term.
  const words = tokens.length > 1 && tokens.some(token => token.length === 1)
    ? searchable.split(/[^\p{L}\p{N}]+/u) : null;
  return tokens.every(token => words && token.length === 1 ? words.includes(token) : searchable.includes(token));
}

export function productVariantChoices(items: readonly ApparelVariant[], field: VariantFilterField): string[] {
  const values = new Map<string, string>();
  for (const item of items) {
    const value = item[field]?.trim();
    if (value && !values.has(value.toLowerCase())) values.set(value.toLowerCase(), value);
  }
  const apparelSizes = ['XXS', 'XS', 'S', 'M', 'L', 'XL', 'XXL', '2XL', 'XXXL', '3XL', '4XL', '5XL'];
  return [...values.values()].sort((a, b) => {
    if (field === 'size') {
      const aRank = apparelSizes.indexOf(a.toUpperCase());
      const bRank = apparelSizes.indexOf(b.toUpperCase());
      if (aRank !== bRank && (aRank >= 0 || bRank >= 0)) {
        return (aRank < 0 ? Infinity : aRank) - (bRank < 0 ? Infinity : bRank);
      }
    }
    return a.localeCompare(b, undefined, {numeric: true, sensitivity: 'base'});
  });
}

export function matchesProductVariant(item: ApparelVariant, size: string, color: string): boolean {
  return (!size || item.size?.toLowerCase() === size.toLowerCase()) &&
    (!color || item.color?.toLowerCase() === color.toLowerCase());
}
