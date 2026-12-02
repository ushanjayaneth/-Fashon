import {useMemo} from 'react';
import {Ruler, SwatchBook} from 'lucide-react';
import {productVariantChoices, type ApparelVariant} from '../../shared/fashion';
import {useTranslation} from '../lib/language';

export default function VariantFilters({
  products, size, color, onSize, onColor, register = false,
}: {
  products: readonly ApparelVariant[];
  size: string;
  color: string;
  onSize: (value: string) => void;
  onColor: (value: string) => void;
  register?: boolean;
}) {
  const tr = useTranslation();
  const sizes = useMemo(() => productVariantChoices(products, 'size'), [products]);
  const colors = useMemo(() => productVariantChoices(products, 'color'), [products]);
  return <>
    {(sizes.length > 0 || size) && <label className={register ? 'sort-select' : undefined}>
      <Ruler size={14} aria-hidden="true"/>
      <select aria-label={tr('Filter by size')} value={size} onChange={event => onSize(event.target.value)}>
        <option value="">{tr('All sizes')}</option>
        {sizes.map(value => <option key={value} value={value}>{value}</option>)}
      </select>
    </label>}
    {(colors.length > 0 || color) && <label className={register ? 'sort-select' : undefined}>
      <SwatchBook size={14} aria-hidden="true"/>
      <select aria-label={tr('Filter by color')} value={color} onChange={event => onColor(event.target.value)}>
        <option value="">{tr('All colors')}</option>
        {colors.map(value => <option key={value} value={value}>{value}</option>)}
      </select>
    </label>}
  </>;
}
