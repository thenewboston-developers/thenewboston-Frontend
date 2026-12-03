import {TribesJob} from 'types/tribes';

import {anchorAt} from '../IsoMap/placement';

import {cursorFor, workOn} from './model';

const job = (overrides: Partial<TribesJob>): TribesJob => ({
  completed: 0,
  destination: null,
  end_at: '2026-12-02T00:30:00Z',
  id: 1,
  item: 'house',
  kind: 'build',
  plot_id: 1,
  quantity: 1,
  source: 'tribe',
  start_at: '2026-12-02T00:00:00Z',
  status: 'working',
  tribe_id: 1,
  user_id: 1,
  ...overrides,
});

test('finds the work under way on a building whatever its kind, including a defense crafted on its site', () => {
  const wall = job({building_id: 41, id: 2, item: 'stone_wall', kind: 'craft'});
  const upgrade = job({building_id: 7, id: 3, kind: 'upgrade', status: 'queued'});
  const construction = job({building_id: 8, id: 4});
  expect(workOn([wall, upgrade, construction], 41)).toBe(wall);
  expect(workOn([wall, upgrade, construction], 7)).toBe(upgrade);
  expect(workOn([wall, upgrade, construction], 8)).toBe(construction);
  // Finished or cancelled work, work on another building and crafting for the stores are not
  expect(workOn([job({building_id: 41, status: 'completed'}), job({building_id: 41, status: 'cancelled'})], 41)).toBe(
    undefined,
  );
  expect(workOn([wall], 42)).toBeUndefined();
  expect(workOn([job({item: 'bread', kind: 'craft'})], 41)).toBeUndefined();
});

test('keeps the keyboard cursor on the tile Enter was pressed on where the footprint was pushed inside the plot', () => {
  // Enter on the last column or the first one chooses a three by three footprint that starts further in
  [
    {keyed: {x: 15, y: 8}, size: 3},
    {keyed: {x: 0, y: 8}, size: 3},
    {keyed: {x: 15, y: 15}, size: 2},
  ].forEach(({keyed, size}) => {
    const anchor = anchorAt({x: keyed.x + 0.5, y: keyed.y + 0.5}, size);
    expect(anchor).not.toEqual(keyed);
    expect(cursorFor({anchor, keyed, selected: null, size})).toEqual(keyed);
  });
  // A spot chosen some other way puts the cursor where Enter chooses that spot again
  expect(cursorFor({anchor: {x: 13, y: 7}, keyed: null, selected: null, size: 3})).toEqual({x: 14, y: 8});
  const from = cursorFor({anchor: {x: 4, y: 4}, keyed: {x: 5, y: 5}, selected: null, size: 2})!;
  expect(from).toEqual({x: 4, y: 4});
  expect(anchorAt({x: from.x + 0.5, y: from.y + 0.5}, 2)).toEqual({x: 4, y: 4});
});

test('keeps the keyboard cursor inside the selection it chose, and otherwise puts it on the selection’s corner', () => {
  const farm = {d: 3, w: 3, x: 4, y: 4};
  expect(cursorFor({anchor: null, keyed: {x: 5, y: 6}, selected: farm, size: 1})).toEqual({x: 5, y: 6});
  expect(cursorFor({anchor: null, keyed: {x: 9, y: 9}, selected: farm, size: 1})).toEqual({x: 4, y: 4});
  expect(cursorFor({anchor: null, keyed: null, selected: farm, size: 1})).toEqual({x: 4, y: 4});
  expect(cursorFor({anchor: null, keyed: {x: 5, y: 6}, selected: null, size: 1})).toBeNull();
});
