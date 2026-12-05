import {DRESSING_SHARE, isDressed} from './dressing';

const SIZE = 16;
const PLOTS = 200;

// How many of a plot's tiles would be dressed if the whole plot were this terrain
const dressedTiles = (plotId: number, terrain: string) => {
  let dressed = 0;
  for (let y = 0; y < SIZE; y += 1) {
    for (let x = 0; x < SIZE; x += 1) if (isDressed(plotId, terrain, x, y)) dressed += 1;
  }
  return dressed;
};

const counts = (terrain: string) => Array.from({length: PLOTS}, (_, index) => dressedTiles(index + 1, terrain));

// The plot's dressing as one string, a mark per tile
const pattern = (plotId: number, terrain: string) => {
  let marks = '';
  for (let y = 0; y < SIZE; y += 1) {
    for (let x = 0; x < SIZE; x += 1) marks += isDressed(plotId, terrain, x, y) ? '#' : '.';
  }
  return marks;
};

test('a forest keeps its trees on every tile', () => {
  counts('forest').forEach((dressed) => expect(dressed).toBe(SIZE * SIZE));
});

test.each(Object.entries(DRESSING_SHARE))('%s is dressed on about its share of tiles', (terrain, share) => {
  const dressed = counts(terrain).reduce((sum, count) => sum + count, 0);
  expect(dressed / (PLOTS * SIZE * SIZE)).toBeCloseTo(share, 1);
});

test.each(['grass', 'rock', 'iron_deposit', 'coal_deposit', 'oil_field'])(
  'most %s tiles stay bare, and no plot is left empty or full',
  (terrain) => {
    expect(DRESSING_SHARE[terrain]).toBeLessThan(0.5);
    counts(terrain).forEach((dressed) => {
      expect(dressed).toBeGreaterThan(SIZE * SIZE * 0.1);
      expect(dressed).toBeLessThan(SIZE * SIZE * 0.6);
    });
  },
);

test('a plot is dressed the same way every time and differently from other plots', () => {
  expect(pattern(7, 'grass')).toBe(pattern(7, 'grass'));
  const patterns = new Set(Array.from({length: PLOTS}, (_, index) => pattern(index + 1, 'grass')));
  expect(patterns.size).toBe(PLOTS);
});
