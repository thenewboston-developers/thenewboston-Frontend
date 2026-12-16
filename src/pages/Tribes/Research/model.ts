import {Tribe, TribesState} from 'types/tribes';

export const RESEARCH_LEVELS = [
  'Start',
  'School 1',
  'School 2',
  'School 3',
  'University 1',
  'University 2',
  'University 3',
];

export const researchLevel = (level: number, catalog?: TribesState['catalog']) =>
  catalog?.research_levels?.[level] ?? RESEARCH_LEVELS[level] ?? `Level ${level}`;

export const researchSeconds = (level: number, catalog?: TribesState['catalog']) =>
  catalog?.balance?.research_seconds?.[level - 1] ?? [1, 2, 4, 6, 8, 12][level - 1] * 3600;

export const knowsRecipe = (catalog: TribesState['catalog'], tribe: Tribe | undefined, item: string) =>
  !catalog.recipes[item]?.research_level || !!tribe?.known_recipes?.includes(item);

export const researchLabel = (catalog: TribesState['catalog'], tribe: Tribe | undefined, item: string) => {
  const level = catalog.recipes[item]?.research_level;
  if (!level) return 'Known at the start';
  return knowsRecipe(catalog, tribe, item) ? 'Researched' : `Research at ${researchLevel(level, catalog)}`;
};
