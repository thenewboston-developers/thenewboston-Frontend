import {act} from 'react';
import {createRoot, Root} from 'react-dom/client';

import {TribesAttackForecast, TribesState} from 'types/tribes';

import {SEA_ITEMS, VEIN_TERRAINS} from '../IsoMap/placement';
import Defenses from '../Military/Defenses';
import {homeReach} from '../Military/model';
import {stateSounds} from '../sounds';
import {testState} from '../testState';
import {facilityReady, gatheringDescription, gatherRate} from '../Workers/model';

import {categoryText} from './Category';
import Forecast from './Forecast';

(globalThis as {IS_REACT_ACT_ENVIRONMENT?: boolean}).IS_REACT_ACT_ENVIRONMENT = true;

let container: HTMLDivElement;
let root: Root;
let state: TribesState;
beforeEach(() => {
  container = document.createElement('div');
  document.body.appendChild(container);
  root = createRoot(container);
  state = testState();
  state.catalog.units.catapult.category = 'artillery';
  state.catalog.units.nuclear_missile = {
    damage: 10000,
    range: 0,
    sea: false,
    size: 2,
    category: 'missile',
    nuclear: true,
    unlimited_range: true,
  };
  state.catalog.defense_categories = {stone_wall: ['ground']};
  state.catalog.burns = ['stake_fence'];
  state.catalog.defense_categories.stake_fence = ['ground'];
});
afterEach(() => {
  act(() => root.unmount());
  container.remove();
});

test('category labels say which defenses stop an attack and identify fire and nuclear exceptions', () => {
  expect(categoryText(state.catalog, 'stone_wall')).toBe('Stops: Ground');
  expect(categoryText(state.catalog, 'stake_fence')).toBe('Stops: Ground · Burns');
  expect(categoryText(state.catalog, 'nuclear_missile')).toContain(
    'Nuclear: hits every weapon, production building and capital',
  );
  state.catalog.units.catapult.fire = true;
  expect(categoryText(state.catalog, 'catapult')).toContain('Fire: bypasses wooden defenses');
});

test('military compares threats with category-specific defenses and counts unlimited range', async () => {
  state.plots.push({id: 3, x: 90, y: 90, tribe_id: 2, terrain: 'land', price: 0, buildings: []});
  state.units = [
    {
      id: 1,
      item: 'stone_wall',
      tribe_id: 1,
      controller_id: null,
      plot_id: 1,
      quantity: 1,
      x: 0,
      y: 0,
      size: 1,
      health: 100,
    },
    {
      id: 2,
      item: 'nuclear_missile',
      tribe_id: 2,
      controller_id: null,
      plot_id: 3,
      quantity: 1,
      x: 0,
      y: 0,
      size: 2,
      health: 10000,
      armed: true,
    },
  ];
  await act(async () =>
    root.render(
      <Defenses canPlay now={Date.parse(state.server_time)} sites={[]} state={state} tribe={state.tribes[0]} />,
    ),
  );
  const rows = Array.from(container.querySelectorAll('tbody tr'));
  expect(rows.find((row) => row.textContent?.startsWith('Ground'))).toHaveTextContent('Stone wall (100)');
  expect(rows.find((row) => row.textContent?.startsWith('Missile'))).toHaveTextContent('10,000None');
});

test('nuclear forecast shows damage to every target and the shelter', async () => {
  const forecast: TribesAttackForecast = {
    nuclear: true,
    target_id: 1,
    target_item: 'catapult',
    target_tribe_id: 2,
    target_plot_id: 3,
    target_health: 80,
    target_remaining: 0,
    distance: 2,
    lands_at: state.server_time,
    sent: 10000,
    stopped: 3000,
    landed: 130,
    wasted: 6870,
    score: 130,
    ammunition: {},
    defenses: [{id: 8, item: 'fallout_shelter', health: 3000, damage: 3000, remaining: 0}],
    targets: [
      {id: 1, item: 'catapult', health: 80, damage: 80, remaining: 0},
      {id: 2, item: 'farm', health: 50, damage: 50, remaining: 0},
    ],
  };
  await act(async () => root.render(<Forecast forecast={forecast} />));
  expect(container).toHaveTextContent('Total damage on plot130');
  expect(container).toHaveTextContent('Farm #2: 50 damage');
  expect(container).toHaveTextContent('Fallout shelter: 3,000 stopped');
  expect(container).toHaveTextContent('Neighboring plots are unaffected');
});

test('uranium discoveries play once per new counter and report odds instead of guaranteed yield', () => {
  const next = testState();
  state.tribes[0].uranium_finds = 1;
  next.tribes[0].uranium_finds = 2;
  expect(stateSounds(state, next)).toEqual(['promote']);
  expect(stateSounds(next, next)).toEqual([]);
  expect(stateSounds(null, next)).toEqual([]);
  expect(gatherRate(state, state.tribes[0], 'uranium_ore')).toMatchObject({
    boosted: false,
    halved: false,
    perHour: 0.05,
  });
  state.plots[0].gathering = {
    uranium_ore: {
      chance_based: true,
      chance_per_hour: 0.07,
      remaining: 10,
      renewable: false,
      workers: 0,
      buildings: 0,
      estimated_hour_yield: 0.07,
    },
  };
  expect(gatheringDescription(state.plots[0], 'uranium_ore')).toContain('7% chance each hour');
});

test('a completed factory continues to satisfy workshop recipes', () => {
  state.tribes[0].sites = {factory: {id: 10, level: 1, plot_id: 1, x: 0, y: 0, status: 'ready'}};
  expect(facilityReady(state.tribes[0], 'workshop')).toBe(true);
});

test('unlimited-range catalog never includes its own country and new placement names match deposits', () => {
  state.plots.push({id: 3, x: 90, y: 90, tribe_id: 2, terrain: 'land', price: 0, buildings: []});
  expect(homeReach(state, state.tribes[0]).nuclear_missile.map((tribe) => tribe.id)).toEqual([2]);
  expect(VEIN_TERRAINS).toEqual(expect.arrayContaining(['flint_deposit', 'clay_deposit', 'uranium_ore_deposit']));
  expect(SEA_ITEMS).toEqual(expect.arrayContaining(['sea_mines', 'war_canoe', 'destroyer', 'submarine']));
});
