import {TribesInventory, TribesState} from 'types/tribes';

import {isPlaced, isTown, label} from '../common';

export type Catalog = TribesState['catalog'];
export type CraftingNode = {
  item: string;
  quantity: number;
  children: CraftingNode[];
  cycle: boolean;
};

export const madeWhere = (catalog: Catalog, item: string) => {
  const upgrade = catalog.buildings[item]?.upgrades_from;
  if (upgrade) return `Upgrade the ${label(upgrade).toLowerCase()}`;
  if (catalog.buildings[item]?.coast_only) return 'On coastal land';
  const {facility} = catalog.recipes[item];
  const building = facility ? label(facility).toLowerCase() : '';
  if (!isPlaced(catalog, item)) return facility ? `At the ${building}` : 'By hand';
  return facility ? `On its own tiles, needs a finished ${building}` : 'On its own tiles';
};

export const recipeInputs = (catalog: Catalog, item: string): TribesInventory => {
  const recipe = catalog.recipes[item];
  if (!recipe || isTown(catalog, item)) return {};
  return item === 'school' ? (catalog.balance?.school_costs?.['1'] ?? recipe.inputs) : recipe.inputs;
};

export const craftingTree = (catalog: Catalog, item: string) => {
  const facilities = new Set<string>();
  const totals = new Map<string, number>();

  const visit = (name: string, quantity: number, path: string[]): CraftingNode => {
    // The same ingredient can contribute to several branches. Only a repeat on this path is a cycle.
    if (path.includes(name)) return {item: name, quantity, children: [], cycle: true};

    const facility = catalog.recipes[name]?.facility;
    const upgrade = catalog.buildings[name]?.upgrades_from;
    if (facility) facilities.add(facility);
    if (upgrade) facilities.add(upgrade);

    const inputs = Object.entries(recipeInputs(catalog, name));
    if (!inputs.length) totals.set(name, (totals.get(name) ?? 0) + quantity);
    const children = inputs.map(([input, amount]) => visit(input, quantity * amount, [...path, name]));
    return {item: name, quantity, children, cycle: false};
  };

  const root = visit(item, 1, []);
  return {root, totals, facilities: [...facilities]};
};

export const guideItems = (catalog: Catalog) => {
  const items = new Set([
    ...(catalog.items ?? []),
    ...Object.keys(catalog.buildings),
    ...Object.keys(catalog.units),
    ...Object.keys(catalog.defenses),
    ...Object.values(catalog.land ?? {}).map((terrain) => terrain.resource),
  ]);
  for (const item of Object.keys(catalog.recipes)) {
    items.add(item);
    for (const input of Object.keys(recipeInputs(catalog, item))) items.add(input);
  }
  return [...items].filter((item) => !isTown(catalog, item)).sort((a, b) => label(a).localeCompare(label(b)));
};
