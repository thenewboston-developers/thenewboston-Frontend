import {TribesState, TribesWeaponCategory} from 'types/tribes';

import {label} from '../common';

export const WEAPON_CATEGORIES: TribesWeaponCategory[] = ['ground', 'artillery', 'sea', 'air', 'missile'];

export const categoryText = (catalog: TribesState['catalog'], item: string) => {
  const weapon = catalog.units[item];
  if (weapon?.category)
    return `${label(weapon.category)}${weapon.fire ? ' · Fire: bypasses wooden defenses' : ''}${weapon.nuclear ? ' · Nuclear: hits every weapon, production building and capital on the plot' : ''}`;
  if (catalog.fallout_shelters?.includes(item)) return 'Stops: Nuclear damage only';
  const stops = catalog.defense_categories?.[item];
  return stops ? `Stops: ${stops.map(label).join(', ')}${catalog.burns?.includes(item) ? ' · Burns' : ''}` : '';
};

const Category = ({catalog, item}: {catalog: TribesState['catalog']; item: string}) => {
  const text = categoryText(catalog, item);
  return text ? <small>{text}</small> : null;
};

export default Category;
